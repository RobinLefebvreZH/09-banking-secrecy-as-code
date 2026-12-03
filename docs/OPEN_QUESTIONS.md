# Open questions and bottlenecks

This list is meant to be read before each milestone. Items are removed only when answered with a source.

## Legal

- Would FINMA treat the custodians as an outsourcing of a significant function under Circular 2018/3? The safer reading is yes.
- Can the custodians be bound contractually as 'agents' within Art. 47 para. 1 lit. a BankG, so that the criminal duty of secrecy reaches them?
- Which format of production order would a public prosecutor's office accept in a dry run?
- How long may notification be delayed, and who decides when it becomes permissible?

## Technical

- Art. 47 BankG never expires, while encryption weakens over decades. The pilot seals shares with X25519 and ML-KEM-768 combined, and keeps ciphertexts off-chain with only hashes on-chain. The records themselves use AES-256, which is considered to resist quantum attacks.
- Library chosen for the pilot: Privy's Shamir library (audited by Cure53 and Zellic in 2023). Its current version 0.0.4 includes a later change recommended by Cure53; whether that change itself was re-audited should be confirmed with Privy.
- Verifiable secret sharing would identify a custodian that returns a wrong share; the pilot only detects that the opening failed.
- With Shamir, the authority briefly holds the key of the record it requested. Threshold decryption would avoid that, at the cost of a heavier, less proven library.
- Re-sharing when a custodian leaves, merges or loses independence.
- Metadata (number and timing of records) can reveal client relationships.

## Common to all six projects

- **Audit before any real use.** Own code is small on purpose so that a Swiss audit stays affordable, but it has not been audited.
- **Legislation moves.** The legal texts in `LEGAL_BASIS.md` are dated. Re-check them on Fedlex and EUR-Lex before relying on them.
- **No personal data in this repository, ever,** including in tests, issues and pull requests.
- **Terms under Swiss law.** A choice of law and forum binds a person only if it was agreed. Publishing terms next to an open-source licence may not bind every user, in particular consumers and users domiciled in the EU or EFTA, where international conventions can apply. To be confirmed in the legal opinion of Phase 2.
- **Authorities.** No contact yet. Usual routes: an advance tax ruling requested in writing from the ESTV; the FDPIC for data protection questions; for Lex Koller, the authority designated by the canton where the property lies; FINMA's FinTech desk for licensing questions. Ideally through the law firm that writes the Phase 2 opinion.
- **Mainnet and licensing.** Running a pilot with third-party participants or assets can make the operator a financial intermediary under the AMLA or require a FINMA licence. The pilot stays on own test assets until this is clarified.
- **Attribution.** Apache-2.0 allows commercial reuse. It protects authorship through the NOTICE file, the ban on using the author's name for endorsement, and Swiss moral rights (Art. 9 URG). A clause forbidding sale outright would make the project no longer open source.
