// Threshold rule: a record opens only when at least `t` of `n` independent custodians
// have released a partial decryption for the same validated request.
//
// The cryptography itself (threshold key generation, partial decryption, re-sharing) is
// NOT implemented here on purpose. It must come from an audited library; candidates are
// listed in docs/SOURCES.md. This module only enforces the counting and the policy.

export function assertConfig({ n, t }) {
  if (!Number.isInteger(n) || !Number.isInteger(t) || t < 2 || t > n) throw new RangeError('Require 2 <= t <= n');
}

export function quorumReached({ n, t }, releases) {
  assertConfig({ n, t });
  const distinct = new Set(releases.map((r) => r.custodianId));
  return distinct.size >= t;
}
