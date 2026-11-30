# Citation Guard

A research evidence workspace for checking whether a scholarly citation needs review. Enter a DOI and PMID or look up candidate PMIDs through PubMed. The application reads finalized Crossref and PubMed notice flags from a GenLayer Intelligent Contract, keeps current evidence and historical alerts visible, and lets a reviewer evaluate an explicit freshness and correction policy.

## Review the application

1. Open **Overview** and inspect the reference citations. The first record has no tracked notice. The second has a recorded retraction.
2. On **Inspect citation**, compare the current and historical flags from each index. In **Evaluate a citation policy**, select **Any age** to reproduce the reference verdict regardless of when it was last checked. Select a stricter age to test the stale path. You can export a policy result as JSON or save a citation to your browser's Library.
3. To write a fresh checkpoint, connect a browser wallet with Studio Dev test GEN. Estimate the fee, review the protocol deposit, and sign `observe`. The application captures the transaction hash at submission, tracks consensus and finalization, then refreshes the checkpoint after successful execution. Activity can resume polling saved hashes.

The contract independently compares each validator's source-specific notice mask. It confirms that the identical DOI is associated with the PMID. A historical retraction stays blocked when an upstream flag disappears. `No tracked notice` reports the available index evidence. Index coverage and freshness differ, so review those limits before using the result in a research decision.

| Item | Evidence |
| --- | --- |
| Deployed contract | [GenLayer Studio Dev, chain 61997](https://explorer-studio-next.genlayer.com/address/0x471D1126318525D7D234D60f767DD42634eFFFE8) |
| No tracked notice | [PMID 31645734, finalized observation](https://explorer-studio-next.genlayer.com/tx/0xae8d6f9e163510b27a980512d908db39c385665caaba6ec90870105c97809679) |
| Historical retraction hold | [PMID 9500320, finalized observation](https://explorer-studio-next.genlayer.com/tx/0x3c708e7d545d3ea232f479e1693a44ec44ab8f0be3e96ec0d285ffdb469d47d1) |
| Deployed contract source | [`contract/citation_guard.py`](contract/citation_guard.py) |
| Contract tests and bitmask definitions | [Standalone Citation Guard repository](https://github.com/MIKI4222/citation-guard) |

## Develop and deploy

Use Node.js 22.12 or later. The application needs no server-side secrets.

```sh
npm ci
npm run dev
npm test
npm run build
node scripts/live-smoke.mjs
```

`node scripts/live-smoke.mjs --write` also submits an observation through the app's EIP-1193 adapter, using a disposable signer funded with Studio test GEN. This creates a public Studio Dev transaction. The default contract address and reference state are on a preview network and can be reset. Set `VITE_CITATION_CONTRACT` at build time to use another instance in that same network.

For Vercel, import the repository and use its root as the project directory. The Vite preset builds with `npm run build` and serves `dist`. `vercel.json` defines direct routing for Inspect, Library, Activity and Methodology. The app uses GenLayerJS and public PubMed E-utilities. Wallet private keys stay in the wallet, and Library and tracked transactions use browser storage. [GenLayerJS](https://docs.genlayer.com/api-references/genlayer-js) · [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
