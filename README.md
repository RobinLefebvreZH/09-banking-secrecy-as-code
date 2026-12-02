# Banking Secrecy as Code

Threshold-governed lawful disclosure of client data linked to tokenised securities (Art. 47 BankG).

> **Status:** research prototype. Not audited. Synthetic data and test networks only. Nothing in this repository is legal, tax or investment advice.

## Why this exists

Swiss banking secrecy binds people, not data. When client data linked to tokens sits on infrastructure no bank controls, the question becomes who holds the keys. This project encrypts the link between token addresses and client identities under a key that no single party holds. A record opens only when a threshold of independent Swiss custodians each confirm a documented legal ground, and every opening is logged.

The design follows the working paper *Banking Secrecy as Code: Threshold decryption and due-process disclosure for tokenised securities* by Robin Gregory Lefebvre (November 2026), included in [docs/paper/](docs/paper/) as PDF and Word files.

## Goal

A working proof of concept on Ethereum Sepolia, then a limited mainnet proof of concept once the audit and legal gates are passed. See [docs/PILOT.md](docs/PILOT.md).

## What is in this repository

- `src/legal-bases.js`: the accepted legal grounds, each linked to provisions reproduced in full.
- `src/request.js`: formal validation of a disclosure request (Swiss authority, known legal basis, decision reference, one record per request).
- `src/log.js`: append-only, hash-chained disclosure log with no decrypted data in it.
- `src/threshold.js`: the t-of-n counting rule. The cryptography itself comes from an audited library and is not re-implemented.

## What is deliberately not here (yet)

- Threshold key generation, partial decryption and re-sharing. They must come from an audited library (candidate: Zama's open-source threshold library).
- The custodians' policy documents and contracts.
- Daily business access, which stays in the institution's operational layer.

## Layout

```
src/                  validation, log and threshold policy (own code, Apache-2.0)
test/                 tests with synthetic requests
docs/                 architecture, legal basis, sources, open questions
```

## Quick start

Requires Node.js 22 or later. No dependency to install.

```bash
git clone https://github.com/RobinLefebvreZH/09-banking-secrecy-as-code.git
cd 09-banking-secrecy-as-code
npm test
```

## Configuration

Copy `.env.example` to `.env` if you need local settings. `.env` is ignored by git and must never contain a private key or any other secret value. See [SECURITY.md](SECURITY.md).

## Legal basis

Every provision below is reproduced **in full, in French and German**, with links to the official source, in [docs/LEGAL_BASIS.md](docs/LEGAL_BASIS.md).

| Provision | Why it matters here |
|---|---|
| Art. 47 BankG | The duty of secrecy. Para. 5 reserves federal and cantonal duties to testify and to inform authorities, which is exactly what the custodians check. |
| Art. 263 and 265 StPO | Seizure and production orders of Swiss criminal authorities. |
| Art. 9 and 11a GwG | Reports to MROS and MROS requests for further information; Art. 11a para. 4 forbids informing the client, hence the delayed notification in the log. |
| Art. 29 FINMAG | FINMA's supervisory requests for information. |
| Art. 6 and 8 FADP | Proportionality and data security; one record per release mirrors the scope of the legal basis. |

## Documentation

- [Paper](docs/paper/): the working paper behind this project
- [Pilot plan](docs/PILOT.md): Sepolia, then mainnet, with gates
- [Architecture](docs/ARCHITECTURE.md): components, flows, trade-offs
- [Legal basis](docs/LEGAL_BASIS.md): full legal texts (FR/DE) with sources
- [Sources](docs/SOURCES.md): every reused component and reference, with links, versions and licences
- [Open questions](docs/OPEN_QUESTIONS.md): legal uncertainties and technical bottlenecks

## Licence and attribution

Code and documentation are licensed under the [Apache License 2.0](LICENSE). The working paper in `docs/paper/` is licensed under [CC BY-ND 4.0](docs/paper/LICENSE.md): it may be shared with attribution, but not altered. Keep the [NOTICE](NOTICE) file and credit the author in any copy or derivative work. [TERMS.md](TERMS.md) sets out the attribution rules, Swiss law and the jurisdiction of the courts of Zurich. Contact: robin.lefebvre.zh@gmail.com. Third-party components keep their own licences ([docs/SOURCES.md](docs/SOURCES.md)).

## Author

Robin Gregory Lefebvre, Zurich. [github.com/RobinLefebvreZH](https://github.com/RobinLefebvreZH)
