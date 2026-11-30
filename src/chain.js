import { createClient, isSuccessful } from "genlayer-js";
import { studioDevnet } from "genlayer-js/chains";
import { TransactionHashVariant } from "genlayer-js/types";
import { ADDRESS, DEFAULT_CONTRACT, TX_HASH, uint64 } from "./domain.js";

export const NETWORK = studioDevnet.id;
export const RPC = studioDevnet.rpcUrls.default.http[0];
export const EXPLORER = "https://explorer-studio-next.genlayer.com";
export const CONTRACT =
  import.meta.env?.VITE_CITATION_CONTRACT || DEFAULT_CONTRACT;
export const reader = createClient({ chain: studioDevnet });

function read(functionName, args) {
  if (!ADDRESS.test(CONTRACT))
    throw new Error("Invalid VITE_CITATION_CONTRACT address.");
  return reader.readContract({
    address: CONTRACT,
    functionName,
    args,
    transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
  });
}

export const getCheckpoint = ({ doi, pmid }) =>
  read("get_checkpoint", [doi, pmid]);
export const checkGate = ({ doi, pmid }, sequence, minimum, allowCorrections) =>
  read("citation_gate", [
    doi,
    pmid,
    uint64(sequence),
    uint64(minimum),
    allowCorrections,
  ]);

export async function inspectCitation(pair) {
  const checkpoint = await getCheckpoint(pair);
  return {
    checkpoint,
    verdict: await checkGate(pair, checkpoint.sequence, "0", false),
  };
}

export async function connectWallet(provider) {
  if (!provider?.request)
    throw new Error(
      "An EIP-1193 browser wallet is required to publish an observation.",
    );
  const [account] = await provider.request({ method: "eth_requestAccounts" });
  if (!ADDRESS.test(account || ""))
    throw new Error("Select an account in your wallet.");
  return account;
}

export async function switchNetwork(provider) {
  const chainId = `0x${NETWORK.toString(16)}`;
  if (Number(await provider.request({ method: "eth_chainId" })) === NETWORK)
    return;
  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId }],
    });
  } catch (error) {
    if (error?.code !== 4902) throw error;
    await provider.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId,
          chainName: "GenLayer Studio Dev",
          nativeCurrency: { name: "Test GEN", symbol: "GEN", decimals: 18 },
          rpcUrls: [RPC],
          blockExplorerUrls: [EXPLORER],
        },
      ],
    });
  }
  if (Number(await provider.request({ method: "eth_chainId" })) !== NETWORK) {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId }],
    });
  }
}

export function makeWriter(account, provider, onSubmitted) {
  const wrapped = onSubmitted
    ? {
        async request(request) {
          const result = await provider.request(request);
          if (
            request.method === "eth_sendTransaction" &&
            TX_HASH.test(result || "")
          )
            onSubmitted(result);
          return result;
        },
      }
    : provider;
  return createClient({ chain: studioDevnet, account, provider: wrapped });
}

export function observeCall({ doi, pmid }, sequence) {
  return {
    address: CONTRACT,
    functionName: "observe",
    args: [doi, pmid, uint64(sequence)],
  };
}

export const estimate = (client, call) =>
  client.estimateTransactionFeesForWrite(call);
export const send = (client, call, quote) =>
  client.writeContract({
    ...call,
    fees: {
      distribution: quote.distribution,
      messageAllocations: quote.messageAllocations,
      feeValue: quote.feeValue,
    },
  });

export async function getReceipt(hash) {
  const receipt = await reader.getTransaction({ hash });
  const status = receipt.statusName || "PENDING";
  const finalized =
    status === "FINALIZED" || receipt.lifecycle?.state === "finalized";
  return {
    status,
    finalized,
    canceled: status === "CANCELED" || receipt.lifecycle?.state === "canceled",
    success: finalized && isSuccessful(receipt),
    outcome: receipt.txExecutionResultName || receipt.lifecycle?.outcome || "",
  };
}

export function feeLabel(wei) {
  const unit = 10n ** 18n;
  const remainder = (wei % unit)
    .toString()
    .padStart(18, "0")
    .replace(/0+$/, "");
  return `${wei / unit}${remainder ? "." + remainder : ""} test GEN`;
}
