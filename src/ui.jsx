import { useEffect, useState } from "react";
import {
  Bookmark,
  BookOpen,
  CircleCheck,
  Clock3,
  GitBranch,
  Landmark,
  Link2,
  ShieldAlert,
} from "lucide-react";
import { CONTRACT, EXPLORER, getReceipt } from "./chain.js";
import {
  EXAMPLES,
  TX_HASH,
  VERDICTS,
  errorText,
  inspectLink,
  narrow,
  pairKey,
  timeLabel,
} from "./domain.js";

export const EXPIRY = 180_000;
export const SOURCE = "https://github.com/MIKI4222/citation-guard-app";

export function useFetch(load, key) {
  const [attempt, reload] = useState(0);
  const [result, setResult] = useState({});
  const target = key && `${key}:${attempt}`;
  useEffect(() => {
    if (!target) return undefined;
    let active = true;
    Promise.resolve()
      .then(() => active && load())
      .then(
        (data) => {
          if (active) setResult({ target, data });
        },
        (error) => {
          if (active) setResult({ target, error: errorText(error) });
        },
      );
    return () => {
      active = false;
    };
  }, [target]);
  return {
    data: result.target === target ? result.data : undefined,
    error: result.target === target ? result.error : "",
    busy: Boolean(target && result.target !== target),
    reload: () => reload((value) => value + 1),
  };
}

function getList(key) {
  try {
    const result = JSON.parse(localStorage.getItem(key));
    return Array.isArray(result) ? result : [];
  } catch {
    return [];
  }
}

function store(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    /* Private browsing can restrict storage. */
  }
}

export function useList(name) {
  const key = `citation-guard:${CONTRACT.toLowerCase()}:${name}`;
  const [items, setItems] = useState(() => getList(key));
  function update(change) {
    setItems((previous) => change(previous));
    store(key, change(getList(key)));
  }
  useEffect(() => {
    const sync = (event) => {
      if (event.key === key) setItems(getList(key));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  return [items, update];
}

export function useActivity() {
  const [rows, update] = useList("activity");
  const pending = rows.filter(
    (row) => !row.finalized && !row.canceled && !row.paused,
  );
  const signature = pending
    .map((row) => `${row.hash}:${row.started}`)
    .join(",");
  useEffect(() => {
    if (!signature) return undefined;
    let ended = false;
    let timer;
    async function tick() {
      const checks = await Promise.all(
        pending.map(async (row) => {
          if (Date.now() - row.started >= EXPIRY)
            return [row, { paused: true }];
          try {
            return [row, { ...(await getReceipt(row.hash)), error: "" }];
          } catch (error) {
            return [row, { error: errorText(error) }];
          }
        }),
      );
      if (ended) return;
      update((items) =>
        items.map((row) => {
          const found = checks.find(
            ([past]) => past.hash === row.hash && past.started === row.started,
          );
          return found ? { ...row, ...found[1] } : row;
        }),
      );
      timer = setTimeout(tick, 4500);
    }
    void tick();
    return () => {
      ended = true;
      clearTimeout(timer);
    };
  }, [signature]);
  function add(hash, pair) {
    if (!TX_HASH.test(hash)) return;
    const started = Date.now();
    update((items) =>
      items.some((row) => row.hash.toLowerCase() === hash.toLowerCase())
        ? items
        : [{ hash, pair, started, status: "PENDING" }, ...items],
    );
  }
  function resume(hash) {
    const started = Date.now();
    update((items) =>
      items.map((row) =>
        row.hash === hash ? { ...row, paused: false, started, error: "" } : row,
      ),
    );
  }
  return { rows, add, resume };
}

export function Notice({ children, error = false }) {
  return (
    <div
      className={`notice ${error ? "bad" : ""}`}
      role={error ? "alert" : "status"}
    >
      {children}
    </div>
  );
}
export function External({ href, children, className = "text-link" }) {
  return (
    <a className={className} href={href} target="_blank" rel="noreferrer">
      {children}
      <Link2 size={15} aria-hidden="true" />
    </a>
  );
}
export function Verdict({ value }) {
  if (!value) return <span className="pill neutral">Reading…</span>;
  const [label, color] = VERDICTS[value] || [value, "neutral"];
  return (
    <span className={`pill ${color}`}>
      <span className="dot" />
      {label}
    </span>
  );
}
export function PageTitle({ label, title, text }) {
  return (
    <header className="page-title">
      <p className="eyebrow">{label}</p>
      <h1>{title}</h1>
      <p>{text}</p>
    </header>
  );
}

export function LabelledTx({ row, resume }) {
  const base = row.status?.replaceAll("_", " ").toLowerCase();
  const state = row.finalized
    ? row.success
      ? "Finalized · succeeded"
      : "Finalized · execution failed"
    : row.canceled
      ? "Canceled"
      : base || "pending";
  const level = row.finalized
    ? 2
    : row.status &&
        !["PENDING", "UNINITIALIZED"].includes(row.status) &&
        !row.canceled
      ? 1
      : 0;
  return (
    <article className="tx">
      <div className="tx-top">
        <div>
          <strong>
            {row.pair?.label || row.pair?.doi || "GenLayer transaction"}
          </strong>
          <External
            href={`${EXPLORER}/tx/${row.hash}`}
            className="text-link mono"
          >
            {narrow(row.hash)}
          </External>
        </div>
        <span
          className={`pill ${row.success ? "clear" : row.finalized || row.canceled ? "blocked" : "neutral"}`}
        >
          <span className="dot" />
          {state}
        </span>
      </div>
      <ol className="progress" aria-label="Transaction progress">
        {["Submitted", "Consensus", "Finalized"].map((label, index) => (
          <li key={label} className={index <= level ? "reached" : ""}>
            {label}
          </li>
        ))}
      </ol>
      {row.finalized && !row.success && <p>{row.outcome}</p>}
      {row.error && !row.finalized && <p>{row.error}</p>}
      {row.paused && (
        <button className="text-link" onClick={() => resume(row.hash)}>
          Resume tracking
        </button>
      )}
    </article>
  );
}

export function ExampleRows({ records, onUnsave }) {
  return (
    <div className="papers">
      {records.map(({ pair, checkpoint, verdict, error }) => (
        <article className="paper" key={pairKey(pair)}>
          <div className="paper-icon">
            <BookOpen size={21} />
          </div>
          <div className="paper-body">
            <span className="micro">
              {pair.journal || "Research citation"} · PMID {pair.pmid}
            </span>
            <a className="paper-title" href={inspectLink(pair)}>
              {pair.label || pair.doi}
            </a>
            <small className="mono">{pair.doi}</small>
          </div>
          <div className="paper-status">
            {error ? (
              <span className="pill review">RPC unavailable</span>
            ) : (
              <Verdict value={verdict} />
            )}
            <small>
              {checkpoint?.sequence === "0"
                ? "No checkpoint"
                : timeLabel(checkpoint?.checked_at)}
            </small>
          </div>
          <div className="paper-actions">
            <a className="button quiet" href={inspectLink(pair)}>
              Inspect
            </a>
            {onUnsave && (
              <button
                title="Remove from library"
                aria-label={`Remove PMID ${pair.pmid}`}
                className="icon"
                onClick={() => onUnsave(pair)}
              >
                <Bookmark size={17} fill="currentColor" />
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

export function knownPair(pair) {
  return EXAMPLES.find((example) => pairKey(example) === pairKey(pair)) || pair;
}

export const METHOD = [
  [
    Landmark,
    "Bind the citation",
    "Crossref must return the requested DOI. PubMed must return the requested PMID and identify it with that same DOI.",
  ],
  [
    GitBranch,
    "Collect independent votes",
    "The leader and each validator fetch both sources. A vote compares the types and values of the two source-specific notice masks.",
  ],
  [
    ShieldAlert,
    "Preserve alerts",
    "A finalized checkpoint retains each source’s current flags and every flag previously recorded. A retraction stays blocked after the index changes.",
  ],
  [
    Clock3,
    "Evaluate the policy",
    "Pin the sequence and choose a minimum check time. You can allow correction-only records while keeping stronger alerts under review.",
  ],
];

export function PolicyText({ verdict }) {
  return (
    <Notice error={verdict === "blocked_retraction"}>
      <CircleCheck size={17} />{" "}
      <strong>{VERDICTS[verdict]?.[0] || verdict}.</strong>{" "}
      {VERDICTS[verdict]?.[2]}
    </Notice>
  );
}
