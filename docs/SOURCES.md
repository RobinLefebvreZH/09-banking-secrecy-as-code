# Sources

Only primary or highly reputable sources are used: official legal portals, regulators, standard bodies, the maintainers of audited open-source code, and recognised law or audit firms. Legal texts are listed separately, in full, in [LEGAL_BASIS.md](LEGAL_BASIS.md).

| Source | Role in this project | Link |
|---|---|---|
| Zama threshold-fhe | Open-source threshold key generation, decryption and re-sharing (candidate) | [https://github.com/zama-ai/threshold-fhe](https://github.com/zama-ai/threshold-fhe) |
| Swiss Bankers Association, Cloud Guidelines (3rd edition, November 2025) | Encryption with key control as a measure preserving banking secrecy | [https://www.swissbanking.ch/en/media-politics/news/innovation-and-regulatory-responsibility-are-inseparable](https://www.swissbanking.ch/en/media-politics/news/innovation-and-regulatory-responsibility-are-inseparable) |
| FINMA Circular 2023/1, Operational risks and resilience: banks | Protection of critical data | [https://www.finma.ch/news/2022/12/20221213-mm-anh-rs-op-risks/](https://www.finma.ch/news/2022/12/20221213-mm-anh-rs-op-risks/) |
| NIST SP 800-57 Part 1 Rev. 5 | Key management lifecycle | [https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final](https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final) |
| Shamir, How to Share a Secret (1979) | Secret sharing | [https://doi.org/10.1145/359168.359176](https://doi.org/10.1145/359168.359176) |
| Node.js crypto module | AES-256-GCM, SHA-256, Ed25519 and secure randomness, backed by OpenSSL; no third-party crypto code | [https://nodejs.org/api/crypto.html](https://nodejs.org/api/crypto.html) |
| Fedlex | Official publication platform of Swiss federal law; source of every Swiss legal text | [https://www.fedlex.admin.ch/](https://www.fedlex.admin.ch/) |
| EUR-Lex | Official portal of EU law; source of every EU legal text | [https://eur-lex.europa.eu/](https://eur-lex.europa.eu/) |
| Apache License 2.0 | Licence of this repository | [https://www.apache.org/licenses/LICENSE-2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| Developer Certificate of Origin | Sign-off rule for contributions | [https://developercertificate.org/](https://developercertificate.org/) |
| Gitleaks | Secret scanning in CI (MIT licence) | [https://github.com/gitleaks/gitleaks](https://github.com/gitleaks/gitleaks) |
| EDPB Guidelines 02/2025 on blockchain, v2.0 (7 July 2026) | Benchmark for keeping personal data off-chain | [https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_202502_blockchain_v2_en.pdf](https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_202502_blockchain_v2_en.pdf) |

## Licence compatibility

Own code is Apache-2.0. CMTA libraries are MPL-2.0 (file-level copyleft): they are used unmodified as dependencies. If one of their files is ever modified, that file stays under MPL-2.0 and its source must be published. MIT and Apache-2.0 dependencies are compatible as they are.

All links were checked on 2 December 2026.
