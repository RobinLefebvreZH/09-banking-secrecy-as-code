// Local state of the pilot, outside the repository, owner-only permissions (folders 0700,
// files 0600). In a real deployment each custodian keeps its key on its own premises, ideally in
// a hardware security module; here the five synthetic custodians share one computer.
//
//   keys/<id>.json             private keys (custodians c1..c5, authorities)
//   records/<recordId>.json    encrypted record, its sealed shares and commitment
//   index.json                 token address -> recordId (the institution's operational layer)
//   requests/<requestId>.json  request, custodian decisions, outcome (no decrypted data)
//   log.json                   hash-chained disclosure log
// Back-ups of this folder would keep the keys: keep it out of them.

import { mkdirSync, readFileSync, writeFileSync, existsSync, chmodSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

export function defaultStateDir(env = process.env) {
  return env.STATE_DIR || join(homedir(), '.local', 'share', 'banking-secrecy-as-code');
}

const SAFE = /^[A-Za-z0-9_-]{1,64}$/;

export class Store {
  #dir;

  constructor(dir) {
    this.#dir = dir;
    for (const d of ['', 'keys', 'records', 'requests']) {
      mkdirSync(join(dir, d), { recursive: true, mode: 0o700 });
      chmodSync(join(dir, d), 0o700);
    }
  }

  #path(folder, id) {
    if (!SAFE.test(id)) throw new Error('Invalid identifier');
    return join(this.#dir, folder, `${id}.json`);
  }

  #read(file, fallback) {
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback;
  }

  #write(file, value) {
    writeFileSync(file, JSON.stringify(value, null, 2), { mode: 0o600 });
    chmodSync(file, 0o600);
  }

  // Creates the key pair on first use with `generate()`, then always returns the stored one.
  keys(id, generate) {
    const file = this.#path('keys', id);
    if (!existsSync(file)) this.#write(file, generate());
    return this.#read(file);
  }

  saveRecord(entry) { this.#write(this.#path('records', entry.record.recordId), entry); }
  record(recordId) { return this.#read(this.#path('records', recordId), null); }
  records() {
    return readdirSync(join(this.#dir, 'records')).filter((f) => f.endsWith('.json'))
      .map((f) => this.#read(join(this.#dir, 'records', f))).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  index() { return this.#read(join(this.#dir, 'index.json'), {}); }
  saveIndex(index) { this.#write(join(this.#dir, 'index.json'), index); }

  saveRequest(entry) { this.#write(this.#path('requests', entry.request.requestId), entry); }
  request(requestId) { return this.#read(this.#path('requests', requestId), null); }
  requests() {
    return readdirSync(join(this.#dir, 'requests')).filter((f) => f.endsWith('.json'))
      .map((f) => this.#read(join(this.#dir, 'requests', f))).sort((a, b) => a.request.requestId.localeCompare(b.request.requestId));
  }

  log() { return this.#read(join(this.#dir, 'log.json'), []); }
  saveLog(entries) { this.#write(join(this.#dir, 'log.json'), entries); }
}
