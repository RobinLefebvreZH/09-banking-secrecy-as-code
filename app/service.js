// The pilot's workflow, independent of the web layer.
//
// Institution: create an encrypted identity record for a token address; the key is split 3 of 5
// and sealed to the custodians; the record's hash is anchored on Sepolia.
// Authority: send a request for one token address, on one legal basis.
// Custodians: each checks the request's form and releases its share to the authority, or refuses.
// Authority: with three releases, opens that one record; the opening is logged and the log's new
// head is anchored on Sepolia. Decrypted data is shown once and never stored.

import { randomBytes } from 'node:crypto';
import { LEGAL_BASES } from '../src/legal-bases.js';
import { requestHash } from '../src/request.js';
import { DisclosureLog } from '../src/log.js';
import { generateRecipientKeys } from '../src/kem.js';
import { createRecord, custodianRelease, authorityOpen, commitment } from '../src/records.js';

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TEXT = /^[\p{L}\p{N} .,'()/-]{1,80}$/u;
const REFERENCE = /^[A-Za-z0-9 ./_-]{1,64}$/;
const RECORD = 1;
const LOG_HEAD = 2;

// Synthetic authorities, one per kind of requester in src/legal-bases.js.
export const AUTHORITIES = Object.freeze({
  'prosecutor-or-court': 'Public prosecutor (synthetic)',
  mros: 'MROS, Money Laundering Reporting Office (synthetic)',
  finma: 'FINMA (synthetic)',
});

function text(value, name, pattern = TEXT) {
  const v = String(value ?? '').trim();
  if (!pattern.test(v)) throw new Error(`${name}: letters, digits and simple punctuation, at most ${pattern === REFERENCE ? 64 : 80} characters`);
  return v;
}

export class DisclosureService {
  #store; #custodians; #t; #anchor; #now;

  // custodians: [{ id, name }]; anchor: null, or { cast, account, address } of HashAnchor on Sepolia
  constructor({ store, custodians, threshold, anchor = null, now = () => new Date() }) {
    this.#store = store;
    this.#custodians = custodians;
    this.#t = threshold;
    this.#anchor = anchor;
    this.#now = now;
  }

  #keys(id) {
    return this.#store.keys(id, generateRecipientKeys);
  }

  // Anchoring never blocks the workflow: if Sepolia fails, the local data stays valid and the
  // hash can be anchored later with "anchor missing hashes".
  async #anchorHash(hex, kind) {
    if (!this.#anchor) return { tx: null, error: null };
    const { cast, account, address } = this.#anchor;
    try {
      return { tx: await cast.send(account, address, 'anchor(bytes32,uint8)', [`0x${hex}`, kind]), error: null };
    } catch (err) {
      return { tx: null, error: `Not anchored on Sepolia: ${err.message}` };
    }
  }

  // Anchors every record commitment and log head that has no anchoring transaction yet.
  async anchorMissing() {
    if (!this.#anchor) return { blocked: 'Anchoring is off: set ANCHOR_ADDRESS in .env (README).' };
    const txs = [];
    for (const r of this.#store.records().filter((x) => !x.anchorTx)) {
      const a = await this.#anchorHash(r.commitment, RECORD);
      if (a.error) return { blocked: a.error, txs };
      r.anchorTx = a.tx;
      this.#store.saveRecord(r);
      txs.push(a.tx);
    }
    const entries = this.#store.log();
    const head = entries.at(-1);
    if (head && !head.anchorTx) {
      const a = await this.#anchorHash(head.hash, LOG_HEAD);
      if (a.error) return { blocked: a.error, txs };
      head.anchorTx = a.tx;
      this.#store.saveLog(entries);
      txs.push(a.tx);
    }
    return { txs };
  }

  async #anchoredAt(hex) {
    if (!this.#anchor) return null;
    const out = await this.#anchor.cast.call(this.#anchor.address, 'anchoredAt(bytes32)(uint64)', [`0x${hex}`]);
    return Number(String(out).trim().split(' ')[0]);
  }

  // What the public could know: hashes and counts. No name, no address, no legal basis.
  publicView() {
    return {
      records: this.#store.records().map((r) => ({ commitment: r.commitment, anchorTx: r.anchorTx })),
      logHeads: this.#store.log().map((e) => ({ hash: e.hash, anchorTx: e.anchorTx ?? null })),
      anchor: this.#anchor?.address ?? null,
    };
  }

  // The institution's and custodians' working view. Never any decrypted identity.
  status() {
    const index = this.#store.index();
    const addressOf = Object.fromEntries(Object.entries(index).map(([a, id]) => [id, a]));
    return {
      threshold: this.#t,
      custodians: this.#custodians,
      records: this.#store.records().map((r) => ({ recordId: r.record.recordId, tokenAddress: addressOf[r.record.recordId], commitment: r.commitment, createdAt: r.createdAt, anchorTx: r.anchorTx })),
      requests: this.#store.requests().map((e) => ({
        requestId: e.request.requestId,
        tokenAddress: addressOf[e.request.recordIds[0]],
        legalBasis: e.request.legalBasis,
        basisLabel: LEGAL_BASES[e.request.legalBasis]?.label ?? 'unknown',
        authority: e.request.authority,
        decisionReference: e.request.decisionReference,
        decisions: e.decisions,
        released: e.releases.length,
        opened: e.opened,
      })),
      log: this.#store.log(),
      bases: Object.entries(LEGAL_BASES).map(([code, b]) => ({ code, label: b.label })),
    };
  }

  async createRecord({ tokenAddress, name, birthDate, domicile }) {
    if (!ADDRESS.test(tokenAddress ?? '')) throw new Error('Token address: 0x followed by 40 hexadecimal characters');
    if (!DATE.test(birthDate ?? '')) throw new Error('Birth date: YYYY-MM-DD');
    const identity = { name: text(name, 'Name'), birthDate, domicile: text(domicile, 'Domicile'), tokenAddress };
    const index = this.#store.index();
    if (index[tokenAddress.toLowerCase()]) return { blocked: 'A record already exists for this token address.' };
    const recordId = `rec-${randomBytes(8).toString('hex')}`;
    const custodians = this.#custodians.map((c) => ({ id: c.id, publicKeys: this.#keys(c.id).publicKeys }));
    const made = await createRecord({ recordId, identity, custodians, threshold: this.#t });
    const entry = { ...made, createdAt: this.#now().toISOString(), anchorTx: null };
    this.#store.saveRecord(entry);
    index[tokenAddress.toLowerCase()] = recordId;
    this.#store.saveIndex(index);
    const a = await this.#anchorHash(made.commitment, RECORD);
    entry.anchorTx = a.tx;
    this.#store.saveRecord(entry);
    return { recordId, commitment: made.commitment, txs: a.tx ? [a.tx] : [], warning: a.error };
  }

  // The authority's request. It is stored as received, even if invalid: the custodians decide.
  submitRequest({ tokenAddress, legalBasis, decisionReference, foreign = false, notifyAfter = '' }) {
    const recordId = this.#store.index()[String(tokenAddress ?? '').toLowerCase()];
    if (!recordId) throw new Error('No record for this token address');
    const basis = LEGAL_BASES[legalBasis];
    if (!basis) throw new Error('Unknown legal basis');
    if (notifyAfter && !DATE.test(notifyAfter)) throw new Error('Notify the client after: YYYY-MM-DD, or empty');
    const n = this.#store.requests().length + 1;
    const request = {
      requestId: `REQ-${String(n).padStart(4, '0')}`,
      authority: { name: foreign ? 'Foreign authority (synthetic)' : AUTHORITIES[basis.requester], country: foreign ? 'XX' : 'CH', type: basis.requester },
      legalBasis,
      decisionReference: text(decisionReference, 'Decision reference', REFERENCE),
      recordIds: [recordId],
      receivedAt: this.#now().toISOString(),
    };
    this.#store.saveRequest({ request, requestHash: requestHash(request), notifyAfter: notifyAfter || null, decisions: {}, releases: [], opened: null });
    return { requestId: request.requestId };
  }

  // One custodian's decision. Uses only that custodian's own key.
  decide(requestId, custodianId) {
    const entry = this.#store.request(requestId);
    if (!entry) throw new Error('Unknown request');
    const custodian = this.#custodians.find((c) => c.id === custodianId);
    if (!custodian) throw new Error('Unknown custodian');
    if (entry.decisions[custodianId]) return { blocked: `${custodian.name} has already decided on ${requestId}.` };
    if (entry.opened) return { blocked: 'This record was already opened for this request.' };
    const stored = this.#store.record(entry.request.recordIds[0]);
    const r = custodianRelease({
      request: entry.request,
      custodianId,
      privateKeys: this.#keys(custodianId).privateKeys,
      envelope: stored.envelopes.find((e) => e.custodianId === custodianId),
      authorityPublicKeys: this.#keys(`authority-${entry.request.authority.type}`).publicKeys,
    });
    const at = this.#now().toISOString();
    entry.decisions[custodianId] = r.released ? { released: true, at } : { released: false, errors: r.errors, at };
    if (r.released) entry.releases.push(r.release);
    this.#store.saveRequest(entry);
    return { released: r.released, errors: r.errors ?? [] };
  }

  // The authority opens the record. The identity is returned once and never stored.
  async open(requestId) {
    const entry = this.#store.request(requestId);
    if (!entry) throw new Error('Unknown request');
    if (entry.opened) return { blocked: 'Already opened for this request. A new opening needs a new request.' };
    const stored = this.#store.record(entry.request.recordIds[0]);
    const result = await authorityOpen({
      request: entry.request,
      record: stored.record,
      releases: entry.releases,
      authorityPrivateKeys: this.#keys(`authority-${entry.request.authority.type}`).privateKeys,
      n: this.#custodians.length,
      t: this.#t,
    });
    const log = DisclosureLog.from(this.#store.log().map(({ anchorTx, ...e }) => e));
    const e = log.append({ requestHash: entry.requestHash, legalBasis: entry.request.legalBasis, custodians: result.custodians, releasedAt: this.#now().toISOString(), notifyAfter: entry.notifyAfter });
    const anchored = Object.fromEntries(this.#store.log().map((x) => [x.hash, x.anchorTx ?? null]));
    const entries = log.entries().map((x) => ({ ...x, anchorTx: anchored[x.hash] ?? null }));
    this.#store.saveLog(entries);
    entry.opened = { at: e.releasedAt, logSeq: e.seq, custodians: result.custodians };
    this.#store.saveRequest(entry);
    const a = await this.#anchorHash(e.hash, LOG_HEAD);
    entries.at(-1).anchorTx = a.tx;
    this.#store.saveLog(entries);
    return { identity: result.identity, custodians: result.custodians, logEntry: e, txs: a.tx ? [a.tx] : [], warning: a.error };
  }

  // Anyone with the stored files can check them against the chain: commitments and log.
  async verify() {
    const records = [];
    for (const r of this.#store.records()) {
      records.push({ recordId: r.record.recordId, intact: commitment(r.record) === r.commitment, anchoredAt: await this.#anchoredAt(r.commitment) });
    }
    const entries = this.#store.log().map(({ anchorTx, ...e }) => e);
    const head = entries.at(-1)?.hash ?? null;
    return { records, logIntact: DisclosureLog.verify(entries), logEntries: entries.length, logHead: head, logHeadAnchoredAt: head ? await this.#anchoredAt(head) : null };
  }
}
