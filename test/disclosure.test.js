import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateRequest, requestHash, DisclosureLog, quorumReached } from '../src/index.js';

// Synthetic request. No real authority reference.
const valid = {
  requestId: 'REQ-0001',
  authority: { name: 'Ministère public (test)', country: 'CH', type: 'prosecutor-or-court' },
  legalBasis: 'CH-STPO-263-265',
  decisionReference: 'TEST-2026-001',
  recordIds: ['rec-42'],
  receivedAt: '2026-12-02T10:00:00Z',
};

test('a complete Swiss production order passes formal validation', () => {
  assert.deepEqual(validateRequest(valid), { ok: true, errors: [] });
});

test('foreign authorities, unknown bases and bulk requests are rejected', () => {
  assert.equal(validateRequest({ ...valid, authority: { ...valid.authority, country: 'US' } }).ok, false);
  assert.equal(validateRequest({ ...valid, legalBasis: 'CLIENT-CONSENT' }).ok, false);
  assert.equal(validateRequest({ ...valid, recordIds: ['a', 'b'] }).ok, false);
  assert.equal(validateRequest({ ...valid, authority: { ...valid.authority, type: 'finma' } }).ok, false);
});

test('the log detects any edited or removed entry', () => {
  const log = new DisclosureLog();
  log.append({ requestHash: requestHash(valid), legalBasis: valid.legalBasis, custodians: ['c1', 'c3', 'c4'], releasedAt: '2026-12-02T12:00:00Z' });
  log.append({ requestHash: requestHash({ ...valid, requestId: 'REQ-0002' }), legalBasis: valid.legalBasis, custodians: ['c2', 'c4', 'c5'], releasedAt: '2026-12-03T12:00:00Z' });
  const entries = log.entries();
  assert.equal(DisclosureLog.verify(entries), true);
  assert.equal(DisclosureLog.verify([entries[1]]), false);
  assert.equal(DisclosureLog.verify([entries[0], { ...entries[1], legalBasis: 'CH-FINMAG-29' }]), false);
});

test('3 of 5: two custodians cannot open a record, three can', () => {
  const cfg = { n: 5, t: 3 };
  assert.equal(quorumReached(cfg, [{ custodianId: 'c1' }, { custodianId: 'c2' }, { custodianId: 'c2' }]), false);
  assert.equal(quorumReached(cfg, [{ custodianId: 'c1' }, { custodianId: 'c2' }, { custodianId: 'c3' }]), true);
});
