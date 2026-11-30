import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { createAccount } from "genlayer-js";
import {
  NETWORK,
  checkGate,
  connectWallet,
  estimate,
  getCheckpoint,
  getReceipt,
  inspectCitation,
  makeWriter,
  observeCall,
  reader,
  send,
  switchNetwork,
} from "../src/chain.js";
import { EXAMPLES } from "../src/domain.js";

const [plain, retracted] = await Promise.all(EXAMPLES.map(inspectCitation));
assert.equal(plain.verdict, "no_tracked_notice");
assert.equal(retracted.verdict, "blocked_retraction");
assert.equal(retracted.checkpoint.crossref_current, "5");
assert.equal(retracted.checkpoint.pubmed_current, "4");
assert.equal(
  await checkGate(
    EXAMPLES[0],
    plain.checkpoint.sequence,
    String(BigInt(plain.checkpoint.checked_at) + 1n),
    false,
  ),
  "stale",
);
const transactions = await Promise.all(
  EXAMPLES.map((example) => getReceipt(example.tx)),
);
assert.ok(transactions.every((tx) => tx.finalized && tx.success));
console.log("Finalized checkpoint, policy and receipt assertions passed.");

if (process.argv.includes("--write")) {
  const account = createAccount();
  await reader.request({
    method: "sim_fundAccount",
    params: [account.address, 10],
  });
  const provider = {
    async request({ method, params }) {
      if (method === "eth_requestAccounts" || method === "eth_accounts")
        return [account.address];
      if (method === "eth_chainId") return `0x${NETWORK.toString(16)}`;
      if (method !== "eth_sendTransaction")
        throw new Error(`Unexpected method ${method}`);
      const [tx] = params;
      const serializedTransaction = await account.signTransaction({
        type: "legacy",
        chainId: NETWORK,
        to: tx.to,
        data: tx.data,
        value: BigInt(tx.value),
        gas: BigInt(tx.gas),
        nonce: Number(tx.nonce),
        gasPrice: BigInt(tx.gasPrice),
      });
      return reader.sendRawTransaction({ serializedTransaction });
    },
  };
  const signer = await connectWallet(provider);
  await switchNetwork(provider);
  const pair = { doi: "10.1038/s41586-020-2649-2", pmid: "32939066" };
  const before = await getCheckpoint(pair);
  const call = observeCall(pair, before.sequence);
  let captured;
  const writer = makeWriter(signer, provider, (hash) => {
    captured = hash;
  });
  const quote = await estimate(writer, call);
  const hash = await send(writer, call, quote);
  assert.equal(hash, captured);
  console.log(`Submitted SDK smoke write ${hash}.`);
  const limit = Date.now() + 210_000;
  while (Date.now() < limit) {
    const receipt = await getReceipt(hash);
    console.log(receipt.status);
    if (receipt.finalized || receipt.canceled) {
      assert.ok(receipt.success, receipt.outcome);
      const after = await getCheckpoint(pair);
      assert.ok(BigInt(after.sequence) > BigInt(before.sequence));
      console.log(`Citation checkpoint ${after.sequence} finalized.`);
      break;
    }
    await delay(5000);
  }
  if (Date.now() >= limit)
    throw new Error(
      `Still waiting for ${hash}. Retrieve its final receipt before retrying.`,
    );
}
