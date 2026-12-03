// Append-only, hash-chained disclosure log.
// Every entry commits to the previous one, so that deleting or editing an entry is detectable.
// The log holds no decrypted data: only the request hash, the legal basis category, the
// releasing custodians and the time. Where the law forbids informing the client
// (for example Art. 11a para. 4 GwG), `notifyAfter` delays any client-facing disclosure.

import { createHash } from 'node:crypto';
import { canonicalize } from './canonical.js';

const GENESIS = '0'.repeat(64);

function entryHash(prevHash, body) {
  return createHash('sha256').update(prevHash, 'utf8').update(canonicalize(body), 'utf8').digest('hex');
}

export class DisclosureLog {
  #entries = [];

  append({ requestHash, legalBasis, custodians, releasedAt, notifyAfter = null }) {
    if (!/^[0-9a-f]{64}$/.test(requestHash)) throw new TypeError('requestHash must be a SHA-256 hex digest');
    if (!Array.isArray(custodians) || custodians.length === 0) throw new TypeError('custodians must list who released');
    const prevHash = this.#entries.at(-1)?.hash ?? GENESIS;
    const body = { seq: this.#entries.length, requestHash, legalBasis, custodians: [...custodians].sort(), releasedAt, notifyAfter };
    const entry = Object.freeze({ ...body, prevHash, hash: entryHash(prevHash, body) });
    this.#entries.push(entry);
    return entry;
  }

  // Rebuilds a log from stored entries, refusing a chain that does not verify.
  static from(entries) {
    if (!DisclosureLog.verify(entries)) throw new Error('The stored disclosure log does not verify: it was altered');
    const log = new DisclosureLog();
    log.#entries = entries.map((e) => Object.freeze({ ...e }));
    return log;
  }

  head() {
    return this.#entries.at(-1)?.hash ?? null;
  }

  entries() {
    return [...this.#entries];
  }

  static verify(entries) {
    let prev = GENESIS;
    for (const [i, e] of entries.entries()) {
      const { prevHash, hash, ...body } = e;
      if (body.seq !== i || prevHash !== prev || entryHash(prev, body) !== hash) return false;
      prev = hash;
    }
    return true;
  }
}
