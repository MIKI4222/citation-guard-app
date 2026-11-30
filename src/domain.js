export const DEFAULT_CONTRACT = "0x471D1126318525D7D234D60f767DD42634eFFFE8";
export const ADDRESS = /^0x[0-9a-f]{40}$/i;
export const TX_HASH = /^0x[0-9a-f]{64}$/i;
export const U64_MAX = (1n << 64n) - 1n;
export const EXAMPLES = [
  {
    doi: "10.1038/s41586-019-1666-5",
    pmid: "31645734",
    label: "Quantum supremacy using a programmable superconducting processor",
    journal: "Nature",
    tx: "0xae8d6f9e163510b27a980512d908db39c385665caaba6ec90870105c97809679",
  },
  {
    doi: "10.1016/s0140-6736(97)11096-0",
    pmid: "9500320",
    label:
      "Ileal-lymphoid-nodular hyperplasia, non-specific colitis, and pervasive developmental disorder in children",
    journal: "The Lancet",
    tx: "0x3c708e7d545d3ea232f479e1693a44ec44ab8f0be3e96ec0d285ffdb469d47d1",
  },
];
export const FLAGS = [
  [1, "Correction"],
  [2, "Expression of concern"],
  [4, "Retraction"],
  [8, "Reinstatement"],
  [16, "Other update"],
];
export const VERDICTS = {
  no_tracked_notice: [
    "No tracked notice",
    "clear",
    "The fresh checkpoint has no tracked notice.",
  ],
  corrections_allowed: [
    "Corrections allowed",
    "clear",
    "This policy permits correction-only records.",
  ],
  blocked_retraction: [
    "Retraction recorded",
    "blocked",
    "A retraction was observed and the historical hold remains active.",
  ],
  review_required: [
    "Review required",
    "review",
    "A concern, reinstatement or other update needs review.",
  ],
  review_correction: [
    "Review correction",
    "review",
    "This policy requires manual review of corrections.",
  ],
  checkpoint_changed: [
    "Checkpoint changed",
    "review",
    "Reload the checkpoint to evaluate the newest sequence.",
  ],
  stale: [
    "Stale checkpoint",
    "review",
    "The observation predates the freshness limit you chose.",
  ],
  unobserved: [
    "Not observed",
    "neutral",
    "Publish an observation to create the first checkpoint.",
  ],
};

export function normalizeDoi(value) {
  return value
    .trim()
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
    .toLowerCase();
}

export function citationInput(doi, pmid) {
  doi = normalizeDoi(doi);
  pmid = pmid.trim();
  if (!/^10\.[0-9]{4,9}\/[a-z0-9._;()/:+-]{1,180}$/.test(doi))
    throw new Error(
      "Enter a supported DOI, such as 10.1038/s41586-019-1666-5.",
    );
  if (!/^[1-9][0-9]{0,11}$/.test(pmid))
    throw new Error("Enter a valid PubMed ID containing digits only.");
  return { doi, pmid };
}

export function uint64(value) {
  if (
    typeof value !== "string" ||
    !/^\d{1,20}$/.test(value) ||
    BigInt(value) > U64_MAX
  )
    throw new Error("Invalid uint64 value.");
  return BigInt(value);
}

export function maskLabels(value) {
  const mask = uint64(value ?? "0");
  return FLAGS.filter(([bit]) => (mask & BigInt(bit)) !== 0n).map(
    ([, label]) => label,
  );
}

export function minTime(hours, now = Date.now()) {
  return hours === "0"
    ? "0"
    : String(Math.max(0, Math.floor(now / 1000) - Number(hours) * 3600));
}

export function inspectLink({ doi, pmid }) {
  return `/inspect?${new URLSearchParams({ doi, pmid })}`;
}

export function pairKey({ doi, pmid }) {
  return `${pmid}:${doi}`;
}
export function narrow(text) {
  return `${text.slice(0, 8)}…${text.slice(-5)}`;
}
export function timeLabel(value) {
  return !value || value === "0"
    ? "—"
    : new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "UTC",
      }).format(new Date(Number(value) * 1000)) + " UTC";
}
export function errorText(error) {
  if (error?.code === 4001) return "The wallet request was declined.";
  return String(error?.shortMessage || error?.message || error)
    .split("\n")
    .slice(0, 2)
    .join(" ")
    .slice(0, 360);
}
