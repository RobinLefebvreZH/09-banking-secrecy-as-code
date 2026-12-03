# Architecture

## Two layers of keys

| Layer | Held by | Covers | Governed by |
|---|---|---|---|
| Operational | The institution | Data needed for daily business | Internal controls, Art. 47 BankG |
| Disclosure | n independent Swiss custodians, threshold t | Encrypted identity record per token address | Written policy, this code, Art. 47 BankG |

Suggested starting point: n = 5, t = 3 (law firm, audit firm, notary, regulated trust company, and one more). Two custodians cannot collude; two can be unavailable without blocking a valid order.

## Creating a record

1. The institution encrypts the identity record (name, birth date, domicile, token address) with a fresh AES-256-GCM key.
2. The key is split into five shares, any three of which rebuild it (Shamir, Privy's audited library).
3. Each share is sealed to one custodian with X25519 and ML-KEM-768 combined (`src/kem.js`), then the key is wiped. The institution keeps only the encrypted record and the five sealed shares.
4. The SHA-256 of the encrypted record is anchored on Sepolia (`HashAnchor`).

## Disclosure flow

1. A Swiss authority sends a request: identity, legal basis, decision reference, one record.
2. Each custodian validates the form independently (`validateRequest`). Custodians check form, not merits, and must release on a valid request.
3. A custodian that releases opens its own share and re-seals it to the authority's key, bound to the hash of this request.
4. With three released shares, the authority rebuilds the key of this one record and decrypts it. A wrong share makes the decryption fail; it never yields wrong data.
5. The opening is appended to the log with the request hash, the legal basis category, the custodians and the time, and the new head of the log is anchored on Sepolia. Client notification can be delayed where the law requires.

## Cryptography

| Purpose | Mechanism | Source |
|---|---|---|
| Record encryption | AES-256-GCM, one key per record | Node.js (OpenSSL) |
| Key splitting, 3 of 5 | Shamir's secret sharing over GF(2^8) | `shamir-secret-sharing` 0.0.4 (Privy), audited by Cure53 and Zellic |
| Sealing shares | X25519 (RFC 9180 DHKEM) and ML-KEM-768 (FIPS 203), secrets combined with HKDF-SHA256 over both ciphertexts and both public keys (SP 800-227, section 4.6) | Node.js 24.7 or later (OpenSSL 3.5) |
| Integrity of the log | SHA-256 hash chain | Node.js |
| Public proof of existence | SHA-256 anchored on Sepolia | `HashAnchor.sol` |

## Why foreign requests are rejected

Foreign authorities must go through administrative or mutual legal assistance, decided by a Swiss authority. The code accepts requests from Swiss authorities only, which makes that principle technical.

Full legal texts: [LEGAL_BASIS.md](LEGAL_BASIS.md). Open points: [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md).
