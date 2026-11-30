# Citation Guard

Citation Guard is a research evidence workspace for reviewers and builders who need to know when a citation should be reviewed or blocked. The frontend resolves PMIDs through PubMed, reads finalized notice flags from a deployed GenLayer Intelligent Contract, and lets reviewers check a pinned evidence sequence under a freshness and correction policy. The Library and JSON export support repeatable citation checks.

When users request a fresh observation, the app estimates GenLayer fees, asks their wallet to sign, tracks consensus and finalization, and shows the resulting checkpoint. The leader and each validator independently retrieve Crossref and PubMed data. They compare source-specific notice flags and prove the DOI and PMID refer to the same record. Once a retraction is recorded, its historical alert remains active even if a notice disappears from an index.

Open either reference citation without a wallet to see the live result. The repository includes the exact deployed contract source, test commands and an end-to-end Studio Dev walkthrough.
