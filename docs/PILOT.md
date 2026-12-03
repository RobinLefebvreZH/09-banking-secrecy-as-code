# Pilot plan: Sepolia, then mainnet

The goal is a working proof of concept that shows the direction has real potential, while staying within the law at every step. Each phase ends at a gate. No gate is skipped.

## Phase 0: setup (this commit)

- Repository, licence, terms, security policy, CI with secret scanning.
- Minimal tested code skeleton and full legal basis.

## Phase 1: Sepolia pilot (testnet, synthetic data only)

- Done: library chosen (Privy's Shamir library, audited), hybrid sealing with ML-KEM-768, release bound to one request and one authority.
- Done: five test custodians (3 of 5) in one local interface, each with its own key file.
- Done: encrypted records off-chain, hashes of records and of the log anchored on Sepolia (`HashAnchor`).
- Done: dry run in the tests and the interface: a valid Swiss request opens exactly one record, a foreign one is refused, and every opening appears in the hash-chained log.
- To do: a short pilot report in `docs/`, then custodians in separate processes or machines.

**Gate 1:** all tests green in CI, no personal data anywhere, a short pilot report added to `docs/`.

## Phase 2: hardening

- External security audit of the own code by a recognised firm. Third-party libraries are used only in audited versions.
- Written legal opinion from a Swiss law firm on the questions in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md).
- Data protection impact assessment (Art. 22 FADP) where personal data will be processed.
- Where relevant, an informal exchange with the competent authority (see "Authorities" in OPEN_QUESTIONS.md).

**Gate 2:** audit findings closed, legal opinion positive or its conditions implemented.

## Budget for Phase 2 (estimated with Claude.ai)

Orders of magnitude in CHF, excluding VAT. They are not quotes: they assume a small, well-documented code base and Swiss or European providers, and they must be replaced by at least two written offers before Phase 2 starts.

| Item | Range in CHF (estimated with Claude.ai) |
|---|---|
| Security audit: threshold integration and custodian services | 30,000 to 80,000 |
| Legal opinion: Art. 47 BankG, outsourcing, custodian contracts | 15,000 to 40,000 |
| DPIA (Art. 22 DSG) | 3,000 to 8,000 |

Not included: mainnet transaction fees, fees of the Zama Relayer for FHE projects, hosting, and any FINMA licensing costs.


## Phase 3: mainnet proof of concept

- Ethereum mainnet. For FHE-based projects, a Zama Relayer API key is required.
- Limited scope: own test assets or a small, informed group of participants, low amounts, documented exit plan.
- Emergency controls active (pause, freeze, revocation) and held by a multi-signature wallet.
- No real investor, client or personal data before Gate 2 is passed. If the pilot would make the operator a financial intermediary or require a FINMA licence, it stays on test assets until that is resolved.

**Gate 3:** public report of the results, with the limits stated as clearly as the achievements.
