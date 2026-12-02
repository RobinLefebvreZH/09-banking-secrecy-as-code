# Architecture

## Two layers of keys

| Layer | Held by | Covers | Governed by |
|---|---|---|---|
| Operational | The institution | Data needed for daily business | Internal controls, Art. 47 BankG |
| Disclosure | n independent Swiss custodians, threshold t | Encrypted identity record per token address | Written policy, this code, Art. 47 BankG |

Suggested starting point: n = 5, t = 3 (law firm, audit firm, notary, regulated trust company, and one more). Two custodians cannot collude; two can be unavailable without blocking a valid order.

## Disclosure flow

1. A Swiss authority sends a request: identity, legal basis, decision reference, one record.
2. Each custodian validates the form independently (`validateRequest`). Custodians check form, not merits, and must release on a valid request.
3. Each custodian computes a partial decryption with its key share (audited library).
4. When t partial decryptions are combined, the record opens for the authority.
5. The release is appended to the log with the request hash, the legal basis category, the custodians and the time. Client notification can be delayed where the law requires.

## Why foreign requests are rejected

Foreign authorities must go through administrative or mutual legal assistance, decided by a Swiss authority. The code accepts requests from Swiss authorities only, which makes that principle technical.

Full legal texts: [LEGAL_BASIS.md](LEGAL_BASIS.md). Open points: [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md).
