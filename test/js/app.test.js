// Workflow and interface with a simulated HashAnchor contract: record creation, requests,
// custodian decisions, opening, log, verification, request protection. Synthetic data only, no
// network. Needs Node.js 24.7 or later (ML-KEM-768).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import { Store } from '../../app/store.js';
import { DisclosureService } from '../../app/service.js';
import { createApp } from '../../app/server.js';

const ADDR = '0xD629Fe69B0a3B8Fce5f190f690B3E8E81179cBf9';
const ANCHOR = `0x${'a'.repeat(40)}`;
const CUSTODIANS = ['c1', 'c2', 'c3', 'c4', 'c5'].map((id) => ({ id, name: `Custodian ${id} (synthetic)` }));

class FakeAnchor {
  anchored = {}; sent = []; fail = false; t = 1764590400;
  async send(account, to, sig, [hash, kind]) {
    if (this.fail) throw new Error('Error: insufficient funds');
    if (this.anchored[hash]) throw new Error('AlreadyAnchored');
    this.anchored[hash] = this.t++;
    this.sent.push({ account, to, sig, hash, kind });
    return `0x${String(this.sent.length).padStart(64, '0')}`;
  }
  async call(to, sig, [hash]) { return `${this.anchored[hash] ?? 0}`; }
}

async function start({ anchored = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'bsac-test-'));
  const cast = new FakeAnchor();
  const service = new DisclosureService({ store: new Store(dir), custodians: CUSTODIANS, threshold: 3, anchor: anchored ? { cast, account: 'pilot-admin', address: ANCHOR } : null });
  const app = createApp({ service });
  const port = await app.listen(0);
  const call = async (path, body, headers = {}) => {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'X-Session-Token': app.token, 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };
  return { app, call, cast, dir, port };
}

const person = { tokenAddress: ADDR, name: 'Test Person A (synthetic)', birthDate: '1980-01-01', domicile: 'Zurich' };

// Every file the pilot writes, as one string: used to check that no identity is ever stored in clear.
function everythingOnDisk(dir) {
  const out = [];
  const walk = (d) => readdirSync(d, { withFileTypes: true }).forEach((f) => (f.isDirectory() ? walk(join(d, f.name)) : out.push(readFileSync(join(d, f.name), 'utf8'))));
  walk(dir);
  return out.join('\n');
}

test('record, request, three releases, one opening, logged and anchored', async () => {
  const { app, call, cast, dir } = await start();
  try {
    const rec = (await call('/api/records', person)).body;
    assert.match(rec.recordId, /^rec-[0-9a-f]{16}$/);
    assert.equal(rec.txs.length, 1);
    assert.match((await call('/api/records', person)).body.blocked, /already exists/);

    const { requestId } = (await call('/api/requests', { tokenAddress: ADDR, legalBasis: 'CH-STPO-263-265', decisionReference: 'TEST-2026-001' })).body;
    assert.equal(requestId, 'REQ-0001');
    assert.equal((await call(`/api/requests/${requestId}/open`, {})).status, 400);
    for (const c of ['c2', 'c3']) assert.equal((await call(`/api/requests/${requestId}/custodians/${c}/decide`, {})).body.released, true);
    assert.match((await call(`/api/requests/${requestId}/custodians/c2/decide`, {})).body.blocked, /already decided/);
    assert.equal((await call(`/api/requests/${requestId}/open`, {})).status, 400);
    await call(`/api/requests/${requestId}/custodians/c5/decide`, {});

    const opened = (await call(`/api/requests/${requestId}/open`, {})).body;
    assert.equal(opened.identity.name, person.name);
    assert.deepEqual(opened.custodians.sort(), ['c2', 'c3', 'c5']);
    assert.equal(opened.logEntry.seq, 0);
    assert.equal(opened.txs.length, 1);
    assert.match((await call(`/api/requests/${requestId}/open`, {})).body.blocked, /Already opened/);

    assert.deepEqual(cast.sent.map((s) => s.kind), [1, 2]);
    const v = (await call('/api/verify', {})).body;
    assert.equal(v.logIntact, true);
    assert.ok(v.records.every((r) => r.intact && r.anchoredAt > 0));
    assert.ok(v.logHeadAnchoredAt > 0);

    const disk = everythingOnDisk(dir);
    assert.ok(!disk.includes('Test Person'));
    assert.ok(!disk.includes('1980-01-01'));
    assert.equal(statSync(join(dir, 'keys', 'c1.json')).mode & 0o777, 0o600);
    const pub = JSON.stringify((await call('/api/public')).body);
    assert.ok(!pub.includes(ADDR) && !pub.includes('STPO'));
  } finally { await app.close(); }
});

test('custodians refuse a foreign request; nothing can be opened', async () => {
  const { app, call } = await start();
  try {
    await call('/api/records', person);
    const { requestId } = (await call('/api/requests', { tokenAddress: ADDR, legalBasis: 'CH-GWG-11A', decisionReference: 'X-1', foreign: true })).body;
    for (const c of ['c1', 'c2', 'c3', 'c4', 'c5']) {
      const r = (await call(`/api/requests/${requestId}/custodians/${c}/decide`, {})).body;
      assert.equal(r.released, false);
      assert.match(r.errors.join(), /foreign requests go through assistance/);
    }
    assert.match((await call(`/api/requests/${requestId}/open`, {})).body.error, /Not enough releases/);
    assert.equal((await call('/api/status')).body.log.length, 0);
  } finally { await app.close(); }
});

test('a failed anchoring does not block the workflow and can be repeated', async () => {
  const { app, call, cast } = await start();
  try {
    cast.fail = true;
    const rec = (await call('/api/records', person)).body;
    assert.match(rec.warning, /Not anchored on Sepolia: Error: insufficient funds/);
    assert.equal((await call('/api/verify', {})).body.records[0].anchoredAt, 0);
    cast.fail = false;
    assert.equal((await call('/api/anchor-missing', {})).body.txs.length, 1);
    assert.deepEqual((await call('/api/anchor-missing', {})).body.txs, []);
  } finally { await app.close(); }
});

test('without Sepolia settings the pilot runs locally', async () => {
  const { app, call } = await start({ anchored: false });
  try {
    assert.deepEqual((await call('/api/records', person)).body.txs, []);
    assert.match((await call('/api/anchor-missing', {})).body.blocked, /Anchoring is off/);
    assert.equal((await call('/api/verify', {})).body.records[0].anchoredAt, null);
  } finally { await app.close(); }
});

test('invalid input is refused before anything is stored', async () => {
  const { app, call } = await start();
  try {
    for (const bad of [{ ...person, tokenAddress: '0x12' }, { ...person, birthDate: '01.01.1980' }, { ...person, name: '<script>' }, { ...person, domicile: '' }]) {
      assert.equal((await call('/api/records', bad)).status, 400);
    }
    assert.equal((await call('/api/requests', { tokenAddress: ADDR, legalBasis: 'CH-STPO-263-265', decisionReference: 'A' })).status, 400);
    await call('/api/records', person);
    for (const bad of [{ legalBasis: 'CLIENT-CONSENT', decisionReference: 'A' }, { legalBasis: 'CH-STPO-263-265', decisionReference: '' }, { legalBasis: 'CH-STPO-263-265', decisionReference: 'A', notifyAfter: 'soon' }]) {
      assert.equal((await call('/api/requests', { tokenAddress: ADDR, ...bad })).status, 400);
    }
    assert.equal((await call('/api/requests/REQ-0001/custodians/c9/decide', {})).status, 400);
    assert.equal((await call('/api/requests/..%2F..%2Fkeys/open', {})).status, 404);
  } finally { await app.close(); }
});

test('the stored log refuses to load once altered', async () => {
  const { app, call, dir } = await start();
  try {
    await call('/api/records', person);
    for (const n of [1, 2]) {
      const { requestId } = (await call('/api/requests', { tokenAddress: ADDR, legalBasis: 'CH-FINMAG-29', decisionReference: `F-${n}` })).body;
      for (const c of ['c1', 'c2', 'c3']) await call(`/api/requests/${requestId}/custodians/${c}/decide`, {});
      assert.equal((await call(`/api/requests/${requestId}/open`, {})).status, 200);
    }
    const file = join(dir, 'log.json');
    const log = JSON.parse(readFileSync(file, 'utf8'));
    log[0].legalBasis = 'CH-GWG-11A';
    (await import('node:fs')).writeFileSync(file, JSON.stringify(log));
    assert.equal((await call('/api/verify', {})).body.logIntact, false);
    const { requestId } = (await call('/api/requests', { tokenAddress: ADDR, legalBasis: 'CH-FINMAG-29', decisionReference: 'F-3' })).body;
    for (const c of ['c1', 'c2', 'c3']) await call(`/api/requests/${requestId}/custodians/${c}/decide`, {});
    assert.match((await call(`/api/requests/${requestId}/open`, {})).body.error, /was altered/);
  } finally { await app.close(); }
});

test('requests without the session token, or for another host, are refused', async () => {
  const { app, call, port } = await start();
  try {
    assert.equal((await call('/api/status', undefined, { 'X-Session-Token': 'x' })).status, 403);
    const status = await new Promise((resolve, reject) => {
      request({ host: '127.0.0.1', port, path: '/api/status', headers: { Host: 'evil.example', 'X-Session-Token': app.token } }, (r) => { r.resume(); resolve(r.statusCode); }).on('error', reject).end();
    });
    assert.equal(status, 421);
  } finally { await app.close(); }
});
