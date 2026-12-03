// Hybrid encryption, split keys and release, with synthetic data only.
// Needs Node.js 24.7 or later (ML-KEM-768 in node:crypto).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { generateRecipientKeys, seal, open, createRecord, custodianRelease, authorityOpen, commitment } from '../src/index.js';

const custodians = ['c1', 'c2', 'c3', 'c4', 'c5'].map((id) => ({ id, ...generateRecipientKeys() }));
const authority = generateRecipientKeys();
const otherAuthority = generateRecipientKeys();
// Public test-wallet address (Sepolia), kept in a constant so secret scanners do not read it as a token.
const WALLET = '0xD629Fe69B0a3B8Fce5f190f690B3E8E81179cBf9';
const identity = { name: 'Test Person A (synthetic)', birthDate: '1980-01-01', domicile: 'Zurich', tokenAddress: WALLET };
const recordId = 'rec-00112233aabbccdd';
const request = {
  requestId: 'REQ-0001',
  authority: { name: 'Public prosecutor (synthetic)', country: 'CH', type: 'prosecutor-or-court' },
  legalBasis: 'CH-STPO-263-265',
  decisionReference: 'TEST-2026-001',
  recordIds: [recordId],
  receivedAt: '2026-12-03T10:00:00Z',
};

async function made() {
  return createRecord({ recordId, identity, custodians: custodians.map((c) => ({ id: c.id, publicKeys: c.publicKeys })), threshold: 3 });
}

function releaseBy(ids, envelopes, req = request, to = authority) {
  return ids.map((id) => custodianRelease({
    request: req, custodianId: id, privateKeys: custodians.find((c) => c.id === id).privateKeys,
    envelope: envelopes.find((e) => e.custodianId === id), authorityPublicKeys: to.publicKeys,
  }));
}

test('hybrid sealing: only the recipient, with the same purpose, can open', () => {
  const secret = randomBytes(33);
  const sealed = seal(authority.publicKeys, secret, 'purpose-1');
  assert.deepEqual(open(authority.privateKeys, sealed, 'purpose-1'), secret);
  assert.throws(() => open(authority.privateKeys, sealed, 'purpose-2'));
  assert.throws(() => open(otherAuthority.privateKeys, sealed, 'purpose-1'));
  assert.throws(() => open(authority.privateKeys, { ...sealed, ctM: seal(authority.publicKeys, secret, 'x').ctM }, 'purpose-1'));
  assert.equal(Buffer.from(sealed.ctM, 'base64').length, 1088);
});

test('three of five custodians open exactly the requested record; two cannot', async () => {
  const { record, envelopes } = await made();
  assert.ok(!JSON.stringify({ record, envelopes }).includes('Test Person'));
  const two = releaseBy(['c1', 'c4'], envelopes).map((r) => r.release);
  await assert.rejects(authorityOpen({ request, record, releases: two, authorityPrivateKeys: authority.privateKeys, n: 5, t: 3 }), /3 of 5/);
  const three = releaseBy(['c1', 'c4', 'c5'], envelopes).map((r) => r.release);
  const out = await authorityOpen({ request, record, releases: three, authorityPrivateKeys: authority.privateKeys, n: 5, t: 3 });
  assert.deepEqual(out.identity, identity);
  assert.deepEqual(out.custodians.sort(), ['c1', 'c4', 'c5']);
});

test('custodians refuse foreign, unknown or bulk requests and release nothing', async () => {
  const { envelopes } = await made();
  for (const bad of [
    { ...request, authority: { ...request.authority, country: 'US' } },
    { ...request, legalBasis: 'CLIENT-CONSENT' },
    { ...request, recordIds: [recordId, 'rec-ffffffffffffffff'] },
    { ...request, decisionReference: '' },
  ]) {
    const [r] = releaseBy(['c2'], envelopes, bad);
    assert.equal(r.released, false);
    assert.ok(r.errors.length > 0);
    assert.equal(r.release, undefined);
  }
});

test('releases are bound to one request and one authority', async () => {
  const { record, envelopes } = await made();
  const releases = releaseBy(['c1', 'c2', 'c3'], envelopes).map((r) => r.release);
  const otherRequest = { ...request, requestId: 'REQ-0002' };
  await assert.rejects(authorityOpen({ request: otherRequest, record, releases, authorityPrivateKeys: authority.privateKeys, n: 5, t: 3 }), /Not enough/);
  await assert.rejects(authorityOpen({ request, record, releases, authorityPrivateKeys: otherAuthority.privateKeys, n: 5, t: 3 }));
  const wrongRecord = await createRecord({ recordId: 'rec-ffffffffffffffff', identity, custodians: custodians.map((c) => ({ id: c.id, publicKeys: c.publicKeys })), threshold: 3 });
  await assert.rejects(authorityOpen({ request, record: wrongRecord.record, releases, authorityPrivateKeys: authority.privateKeys, n: 5, t: 3 }), /not the one requested/);
});

test('a tampered record or a wrong share is detected, never silently decrypted', async () => {
  const { record, envelopes } = await made();
  const releases = releaseBy(['c1', 'c2', 'c3'], envelopes).map((r) => r.release);
  const ct = Buffer.from(record.ct, 'base64'); ct[0] ^= 1;
  await assert.rejects(authorityOpen({ request, record: { ...record, ct: ct.toString('base64') }, releases, authorityPrivateKeys: authority.privateKeys, n: 5, t: 3 }));
  const [r] = releaseBy(['c2'], [{ ...envelopes[0], custodianId: 'c2' }]);
  assert.equal(r.released, false);
});

test('the commitment changes with any change of the encrypted record', async () => {
  const { record, commitment: c } = await made();
  assert.match(c, /^[0-9a-f]{64}$/);
  assert.equal(commitment(record), c);
  assert.notEqual(commitment({ ...record, iv: Buffer.alloc(12).toString('base64') }), c);
});
