// Legal grounds on which a custodian may release a partial decryption.
// Each entry points to provisions reproduced in full in docs/LEGAL_BASIS.md.
// Client consent is deliberately absent: a disclosure the client initiates runs through
// the institution's operational layer and never involves the custodians.
// Mutual or administrative assistance is accepted only once a Swiss authority has decided;
// the request must then come from that Swiss authority.

export const LEGAL_BASES = Object.freeze({
  'CH-STPO-263-265': { label: 'Seizure or production order of a Swiss criminal authority', provisions: ['Art. 263 StPO', 'Art. 265 StPO'], requester: 'prosecutor-or-court' },
  'CH-GWG-11A': { label: 'Request for information from MROS', provisions: ['Art. 11a GwG'], requester: 'mros' },
  'CH-FINMAG-29': { label: 'Supervisory request for information from FINMA', provisions: ['Art. 29 FINMAG'], requester: 'finma' },
});

export function isKnownBasis(code) {
  return Object.hasOwn(LEGAL_BASES, code);
}
