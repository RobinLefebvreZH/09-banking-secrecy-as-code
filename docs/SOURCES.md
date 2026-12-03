# Sources

Only primary or highly reputable sources are used: official legal portals, regulators, standard bodies, the maintainers of audited open-source code, and recognised law or audit firms. Legal texts are listed separately, in full, in [LEGAL_BASIS.md](LEGAL_BASIS.md).

| Source | Role in this project | Link |
|---|---|---|
| shamir-secret-sharing 0.0.4 (Privy) | Splitting each record key 3 of 5. Apache-2.0, no dependency | [https://github.com/privy-io/shamir-secret-sharing](https://github.com/privy-io/shamir-secret-sharing) |
| Cure53, audit of Privy's Shamir library (February 2023) | Audit report | [https://cure53.de/audit-report_privy-sss-library.pdf](https://cure53.de/audit-report_privy-sss-library.pdf) |
| Zellic, audit of Privy's Shamir library (2023) | Audit report | [https://github.com/Zellic/publications/blob/master/Privy_Shamir_Secret_Sharing_-_Zellic_Audit_Report.pdf](https://github.com/Zellic/publications/blob/master/Privy_Shamir_Secret_Sharing_-_Zellic_Audit_Report.pdf) |
| Privy, change of coefficient sampling (10 January 2025) | Change in version 0.0.4, following Cure53's recommendation of April 2024 | [https://privy.io/blog/zero-leading-coefficients-cryptography](https://privy.io/blog/zero-leading-coefficients-cryptography) |
| NIST FIPS 203 (13 August 2024) | ML-KEM, the post-quantum KEM used for sealing shares | [https://csrc.nist.gov/pubs/fips/203/final](https://csrc.nist.gov/pubs/fips/203/final) |
| NIST SP 800-227 (September 2025) | Recommendations for KEMs; section 4.6 on composite KEMs and key combiners | [https://csrc.nist.gov/pubs/sp/800/227/final](https://csrc.nist.gov/pubs/sp/800/227/final) |
| RFC 9180 (HPKE) | DHKEM(X25519, HKDF-SHA256) | [https://www.rfc-editor.org/rfc/rfc9180](https://www.rfc-editor.org/rfc/rfc9180) |
| RFC 5869 (HKDF) | Key derivation combining the two shared secrets | [https://www.rfc-editor.org/rfc/rfc5869](https://www.rfc-editor.org/rfc/rfc5869) |
| Zama threshold-fhe | Threshold decryption, considered and not chosen for the pilot (README, Design decisions) | [https://github.com/zama-ai/threshold-fhe](https://github.com/zama-ai/threshold-fhe) |
| forge-std v1.17.0 and Foundry | Contract tests, deployment script and `cast`, which signs with encrypted keystores. MIT or Apache-2.0 | [https://github.com/foundry-rs/forge-std](https://github.com/foundry-rs/forge-std) |
| Swiss Bankers Association, Cloud Guidelines (3rd edition, November 2025) | Encryption with key control as a measure preserving banking secrecy | [https://www.swissbanking.ch/en/media-politics/news/innovation-and-regulatory-responsibility-are-inseparable](https://www.swissbanking.ch/en/media-politics/news/innovation-and-regulatory-responsibility-are-inseparable) |
| FINMA Circular 2023/1, Operational risks and resilience: banks | Protection of critical data | [https://www.finma.ch/news/2022/12/20221213-mm-anh-rs-op-risks/](https://www.finma.ch/news/2022/12/20221213-mm-anh-rs-op-risks/) |
| NIST SP 800-57 Part 1 Rev. 5 | Key management lifecycle | [https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final](https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final) |
| Shamir, How to Share a Secret (1979) | Secret sharing | [https://doi.org/10.1145/359168.359176](https://doi.org/10.1145/359168.359176) |
| Node.js crypto module | AES-256-GCM, X25519, ML-KEM-768 (`encapsulate`, from Node.js 24.7), HKDF, SHA-256 and secure randomness, backed by OpenSSL | [https://nodejs.org/api/crypto.html](https://nodejs.org/api/crypto.html) |
| Fedlex | Official publication platform of Swiss federal law; source of every Swiss legal text | [https://www.fedlex.admin.ch/](https://www.fedlex.admin.ch/) |
| EUR-Lex | Official portal of EU law; source of every EU legal text | [https://eur-lex.europa.eu/](https://eur-lex.europa.eu/) |
| Apache License 2.0 | Licence of this repository | [https://www.apache.org/licenses/LICENSE-2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| Developer Certificate of Origin | Sign-off rule for contributions | [https://developercertificate.org/](https://developercertificate.org/) |
| Gitleaks | Secret scanning in CI (MIT licence) | [https://github.com/gitleaks/gitleaks](https://github.com/gitleaks/gitleaks) |
| EDPB Guidelines 02/2025 on blockchain, v2.0 (7 July 2026) | Benchmark for keeping personal data off-chain | [https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_202502_blockchain_v2_en.pdf](https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_202502_blockchain_v2_en.pdf) |

## Licence compatibility

Own code is Apache-2.0. Privy's library is Apache-2.0 and forge-std MIT or Apache-2.0: compatible as they are. No CMTA or Zama code is used in this project.

All links were checked on 3 December 2026.
