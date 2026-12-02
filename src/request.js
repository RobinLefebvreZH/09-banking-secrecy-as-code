// Formal validation of a disclosure request before any custodian computes a partial decryption.
// Custodians check form, not merits (see docs/ARCHITECTURE.md, section 5.3 of the paper).

import { createHash } from 'node:crypto';
import { canonicalize } from './canonical.js';
import { LEGAL_BASES, isKnownBasis } from './legal-bases.js';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;

export function validateRequest(req) {
  const errors = [];
  if (!req || typeof req !== 'object') return { ok: false, errors: ['request must be an object'] };
  if (!req.requestId) errors.push('requestId is required');
  if (!req.authority?.name) errors.push('authority.name is required');
  if (req.authority?.country !== 'CH') errors.push('only Swiss authorities may request a release; foreign requests go through assistance proceedings');
  if (!isKnownBasis(req.legalBasis)) errors.push(`legalBasis must be one of: ${Object.keys(LEGAL_BASES).join(', ')}`);
  else if (req.authority?.type !== LEGAL_BASES[req.legalBasis].requester) errors.push('authority.type does not match the legal basis');
  if (!req.decisionReference) errors.push('decisionReference (number of the order or request) is required');
  if (!Array.isArray(req.recordIds) || req.recordIds.length !== 1) errors.push('exactly one recordId per request: each release opens one record');
  if (!ISO_DATE.test(req.receivedAt ?? '')) errors.push('receivedAt must be an ISO 8601 UTC timestamp');
  return { ok: errors.length === 0, errors };
}

// Hash of the request that goes into the log. The log never stores the request itself.
export function requestHash(req) {
  return createHash('sha256').update(canonicalize(req), 'utf8').digest('hex');
}
