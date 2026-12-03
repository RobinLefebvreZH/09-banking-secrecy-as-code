// Encrypted identity records and their release.
//
// Each record (the link between a token address and a client) is encrypted with its own random
// AES-256-GCM key. That key is split into n shares with Shamir's secret sharing, threshold t,
// using Privy's audited library (shamir-secret-sharing, Apache-2.0). Each share is sealed to one
// custodian (src/kem.js). Nobody keeps the whole key: the institution forgets it once the shares
// are sealed.
//
// Release: each custodian checks the request's form (src/request.js), opens its own share and
// re-seals it to the requesting authority, bound to the request. With t released shares, the
// authority rebuilds the key of that one record and nothing else.

import { createHash, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { split, combine } from 'shamir-secret-sharing';
import { canonicalize } from './canonical.js';
import { seal, open } from './kem.js';
import { validateRequest, requestHash } from './request.js';
import { assertConfig, quorumReached } from './threshold.js';

const b64 = (buf) => Buffer.from(buf).toString('base64');
const unb64 = (s) => Buffer.from(String(s), 'base64');

export const shareAad = (recordId, custodianId) => `share:${recordId}:${custodianId}`;
export const releaseAad = (reqHash, custodianId) => `release:${reqHash}:${custodianId}`;

// SHA-256 of the encrypted record: the only value that may go on-chain.
export function commitment(record) {
  return createHash('sha256').update(canonicalize(record), 'utf8').digest('hex');
}

// custodians: [{ id, publicKeys }]; identity: plain JSON object (synthetic data only).
export async function createRecord({ recordId, identity, custodians, threshold }) {
  if (!/^rec-[0-9a-f]{16}$/.test(recordId ?? '')) throw new TypeError('recordId must look like rec-<16 hex>');
  assertConfig({ n: custodians.length, t: threshold });
  if (new Set(custodians.map((c) => c.id)).size !== custodians.length) throw new TypeError('custodian ids must be distinct');
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(`record:${recordId}`, 'utf8'));
  const ct = Buffer.concat([cipher.update(canonicalize(identity), 'utf8'), cipher.final()]);
  const record = { v: 1, recordId, alg: 'AES-256-GCM', iv: b64(iv), ct: b64(ct), tag: b64(cipher.getAuthTag()) };
  const shares = await split(new Uint8Array(key), custodians.length, threshold);
  key.fill(0);
  const envelopes = custodians.map((c, i) => {
    const sealed = seal(c.publicKeys, shares[i], shareAad(recordId, c.id));
    shares[i].fill(0);
    return { recordId, custodianId: c.id, sealed };
  });
  return { record, envelopes, commitment: commitment(record) };
}

// One custodian's decision on one request. The custodian checks form, not merits, and must
// release on a valid request. Returns { released: true, release } or { released: false, errors }.
export function custodianRelease({ request, custodianId, privateKeys, envelope, authorityPublicKeys }) {
  const { ok, errors } = validateRequest(request);
  if (!ok) return { released: false, errors };
  if (envelope.custodianId !== custodianId || envelope.recordId !== request.recordIds[0]) {
    return { released: false, errors: ['the envelope does not belong to this custodian and record'] };
  }
  const reqHash = requestHash(request);
  let share;
  try {
    share = open(privateKeys, envelope.sealed, shareAad(envelope.recordId, custodianId));
  } catch {
    return { released: false, errors: ['this custodian cannot open the share: wrong key or altered envelope'] };
  }
  try {
    return { released: true, release: { custodianId, requestHash: reqHash, sealed: seal(authorityPublicKeys, share, releaseAad(reqHash, custodianId)) } };
  } finally {
    share.fill(0);
  }
}

// The authority opens the record once t custodians have released their share for this request.
export async function authorityOpen({ request, record, releases, authorityPrivateKeys, n, t }) {
  const reqHash = requestHash(request);
  if (record.recordId !== request.recordIds[0]) throw new Error('This record is not the one requested');
  const valid = releases.filter((r) => r.requestHash === reqHash);
  if (!quorumReached({ n, t }, valid)) throw new Error(`Not enough releases: ${t} of ${n} custodians needed`);
  const shares = [];
  const seen = new Set();
  for (const r of valid) {
    if (seen.has(r.custodianId)) continue;
    seen.add(r.custodianId);
    shares.push(new Uint8Array(open(authorityPrivateKeys, r.sealed, releaseAad(reqHash, r.custodianId))));
    if (shares.length === t) break;
  }
  const key = Buffer.from(await combine(shares));
  shares.forEach((s) => s.fill(0));
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, unb64(record.iv));
    decipher.setAAD(Buffer.from(`record:${record.recordId}`, 'utf8'));
    decipher.setAuthTag(unb64(record.tag));
    const plain = Buffer.concat([decipher.update(unb64(record.ct)), decipher.final()]);
    return { identity: JSON.parse(plain.toString('utf8')), custodians: [...seen].slice(0, t) };
  } finally {
    key.fill(0);
  }
}
