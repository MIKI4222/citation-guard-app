import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  ClipboardCheck,
  Database,
  Download,
  FileSearch,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  CONTRACT,
  EXPLORER,
  NETWORK,
  checkGate,
  estimate,
  feeLabel,
  getCheckpoint,
  inspectCitation,
  makeWriter,
  observeCall,
  send,
  switchNetwork,
} from "./chain.js";
import {
  EXAMPLES,
  TX_HASH,
  VERDICTS,
  citationInput,
  errorText,
  inspectLink,
  maskLabels,
  minTime,
  narrow,
  normalizeDoi,
  pairKey,
  timeLabel,
} from "./domain.js";
import {
  External,
  LabelledTx,
  Notice,
  PageTitle,
  PolicyText,
  Verdict,
  knownPair,
  useFetch,
} from "./ui.jsx";

const PUBMED = "https://pubmed.ncbi.nlm.nih.gov/";
const ESEARCH = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi";

export async function findPmids(input) {
  const { doi } = citationInput(input, "1");
  const query = new URLSearchParams({
    db: "pubmed",
    retmode: "json",
    retmax: "8",
    term: `${doi}[AID]`,
  });
  const response = await fetch(`${ESEARCH}?${query}`, {
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok)
    throw new Error(
      `PubMed search returned HTTP ${response.status}. Enter the PMID manually or try again.`,
    );
  const data = (await response.json()).esearchresult;
  if (!Array.isArray(data?.idlist))
    throw new Error("PubMed returned an unexpected search result.");
  return {
    count: Number(data.count),
    ids: data.idlist.filter((id) => /^[1-9][0-9]{0,11}$/.test(id)),
  };
}

export function Inspect({ wallet, library, toggle, activity }) {
  const params = new URLSearchParams(location.search);
  const [doi, setDoi] = useState(params.get("doi") || "");
  const [pmid, setPmid] = useState(params.get("pmid") || "");
  const [selection, select] = useState(() => {
    try {
      return citationInput(doi, pmid);
    } catch {
      return null;
    }
  });
  const [error, setError] = useState("");
  const [search, setSearch] = useState(null);
  const [searching, setSearching] = useState(false);
  const lookup = useRef(0);

  function choose(event) {
    event.preventDefault();
    setError("");
    try {
      const pair = citationInput(doi, pmid);
      history.replaceState(null, "", inspectLink(pair));
      select({ ...pair, loaded: Date.now() });
    } catch (error) {
      setError(errorText(error));
    }
  }
  async function resolvePmid() {
    const started = ++lookup.current;
    setError("");
    setSearch(null);
    setSearching(true);
    try {
      const found = await findPmids(doi);
      if (started !== lookup.current) return;
      if (!found.ids.length)
        throw new Error(
          "No PubMed record was found for this DOI. You can enter a PMID manually.",
        );
      if (found.count === 1 && found.ids.length === 1) setPmid(found.ids[0]);
      else setSearch(found);
    } catch (error) {
      if (started === lookup.current) setError(errorText(error));
    } finally {
      if (started === lookup.current) setSearching(false);
    }
  }
  return (
    <>
      <PageTitle
        label="EVIDENCE DESK"
        title="Inspect a citation"
        text="Fetch a finalized checkpoint by DOI and PMID. Use PubMed search when you only know the DOI."
      />
      <section className="card pad">
        <form className="search-form" onSubmit={choose}>
          <label className="field">
            DOI
            <input
              value={doi}
              onChange={(event) => {
                lookup.current++;
                setSearching(false);
                setSearch(null);
                setDoi(event.target.value);
              }}
              placeholder="10.1038/s41586-019-1666-5"
              spellCheck={false}
            />
          </label>
          <label className="field">
            PubMed ID
            <input
              value={pmid}
              onChange={(event) => setPmid(event.target.value)}
              placeholder="31645734"
              inputMode="numeric"
            />
          </label>
          <button className="button primary" type="submit">
            <Search size={18} />
            Read checkpoint
          </button>
        </form>
        <div className="search-links">
          <button
            className="text-link"
            disabled={searching || !normalizeDoi(doi)}
            onClick={resolvePmid}
          >
            <FileSearch size={16} />
            {searching ? "Searching PubMed…" : "Find PMID by DOI"}
          </button>
          <a className="text-link" href={inspectLink(EXAMPLES[0])}>
            Open reference citation
          </a>
        </div>
        {search && (
          <Notice>
            PubMed returned {search.count} matches. Choose the intended record.{" "}
            <span className="actions">
              {search.ids.map((id) => (
                <button
                  className="button quiet"
                  key={id}
                  onClick={() => {
                    setPmid(id);
                    setSearch(null);
                  }}
                >
                  PMID {id}
                </button>
              ))}
            </span>
          </Notice>
        )}
        {error && <Notice error>{error}</Notice>}
      </section>
      {selection && (
        <Details
          key={`${pairKey(selection)}:${selection.loaded || 0}`}
          pair={knownPair(selection)}
          {...{ wallet, library, toggle, activity }}
        />
      )}
    </>
  );
}

function Details({ pair, wallet, library, toggle, activity }) {
  const id = pairKey(pair);
  const live = useFetch(() => inspectCitation(pair), id);
  const tx = activity.rows.find((row) => row.pair && pairKey(row.pair) === id);
  const refreshed = useRef("");
  useEffect(() => {
    if (tx?.success && refreshed.current !== tx.hash) {
      refreshed.current = tx.hash;
      live.reload();
    }
  }, [tx?.success, tx?.hash]);
  const pinned = library.some((item) => pairKey(item) === id);
  const checkpoint = live.data?.checkpoint;
  return (
    <section className="section">
      <div className="section-heading details-head">
        <div>
          <p className="eyebrow">FINALIZED STATE · PMID {pair.pmid}</p>
          <h2>{pair.label || pair.doi}</h2>
          <span className="mono muted">{pair.doi}</span>
        </div>
        <div className="actions">
          <button
            className="button quiet"
            onClick={() => toggle(pair)}
            aria-pressed={pinned}
          >
            <Bookmark size={17} fill={pinned ? "currentColor" : "none"} />
            {pinned ? "Saved" : "Save citation"}
          </button>
          <button
            title="Reload checkpoint"
            aria-label="Reload checkpoint"
            className="icon"
            onClick={live.reload}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>
      {live.error && <Notice error>{live.error}</Notice>}
      {live.busy && <Notice>Reading the latest finalized checkpoint…</Notice>}
      {checkpoint && (
        <>
          <article className="card evidence">
            <div className="evidence-top">
              <Verdict value={live.data.verdict} />
              <span className="mono muted">
                Checkpoint {checkpoint.sequence}
              </span>
              <External href={`${EXPLORER}/address/${CONTRACT}`}>
                {narrow(CONTRACT)}
              </External>
            </div>
            <div className="source-grid">
              <Source
                title="Crossref"
                subtitle="DOI update index"
                href={`https://api.crossref.org/works/${encodeURIComponent(pair.doi)}`}
                current={checkpoint.crossref_current}
                seen={checkpoint.crossref_seen}
              />
              <Source
                title="PubMed"
                subtitle="Publication type index"
                href={`${PUBMED}${pair.pmid}/`}
                current={checkpoint.pubmed_current}
                seen={checkpoint.pubmed_seen}
              />
            </div>
            <div className="timestamps">
              <span>
                Last verified{" "}
                <strong>{timeLabel(checkpoint.checked_at)}</strong>
              </span>
              <span>
                First notice recorded{" "}
                <strong>{timeLabel(checkpoint.first_notice_at)}</strong>
              </span>
            </div>
          </article>
          <div className="details-grid">
            <Policy
              key={`${id}:${checkpoint.sequence}`}
              pair={pair}
              checkpoint={checkpoint}
            />
            <Publish {...{ pair, wallet, checkpoint, activity, tx }} />
          </div>
        </>
      )}
    </section>
  );
}

function Source({ title, subtitle, href, current, seen }) {
  return (
    <div className="source">
      <div className="source-head">
        <div className="tile-icon">
          <Database size={19} />
        </div>
        <div>
          <h3>{title}</h3>
          <span className="muted">{subtitle}</span>
        </div>
        <External href={href}>Record</External>
      </div>
      <div className="flag-row">
        <span>Current</span>
        <strong>
          {current === undefined
            ? "Unchecked"
            : maskLabels(current).join(" · ") || "None"}
        </strong>
      </div>
      <div className="flag-row">
        <span>Historical</span>
        <strong>
          {seen === undefined
            ? "Unchecked"
            : maskLabels(seen).join(" · ") || "None"}
        </strong>
      </div>
    </div>
  );
}

function downloadDecision(payload) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(payload, null, 2) + "\n"], {
      type: "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `citation-${payload.pmid}-checkpoint-${payload.checkpoint.sequence}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Policy({ pair, checkpoint }) {
  const [age, setAge] = useState("24");
  const [corrections, setCorrections] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  async function evaluate(event) {
    event.preventDefault();
    setWorking(true);
    setResult(null);
    setError("");
    const minCheckedAt = minTime(age);
    try {
      const verdict = await checkGate(
        pair,
        checkpoint.sequence,
        minCheckedAt,
        corrections,
      );
      setResult({
        schema: "citation-guard/v1",
        network: "studio-dev",
        chainId: NETWORK,
        contract: CONTRACT,
        doi: pair.doi,
        pmid: pair.pmid,
        checkpoint,
        policy: { minCheckedAt, allowCorrections: corrections },
        verdict,
      });
    } catch (error) {
      setError(errorText(error));
    } finally {
      setWorking(false);
    }
  }
  return (
    <section className="card pad">
      <div className="tile-icon">
        <ClipboardCheck size={20} />
      </div>
      <h2>Evaluate a citation policy</h2>
      <p>Ask the contract whether this exact checkpoint meets your policy.</p>
      <form className="policy-form" onSubmit={evaluate}>
        <label className="field">
          Maximum checkpoint age
          <select
            value={age}
            disabled={working}
            onChange={(event) => {
              setAge(event.target.value);
              setResult(null);
            }}
          >
            <option value="1">1 hour</option>
            <option value="24">24 hours</option>
            <option value="168">7 days</option>
            <option value="0">Any age</option>
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={corrections}
            disabled={working}
            onChange={(event) => {
              setCorrections(event.target.checked);
              setResult(null);
            }}
          />
          Allow correction-only checkpoints
        </label>
        <button className="button primary" disabled={working} type="submit">
          <ShieldCheck size={17} />
          {working ? "Checking…" : "Evaluate on GenLayer"}
        </button>
      </form>
      {error && <Notice error>{error}</Notice>}
      {result && (
        <>
          <PolicyText verdict={result.verdict} />
          <button
            className="text-link"
            onClick={() => downloadDecision(result)}
          >
            <Download size={16} />
            Export policy result
          </button>
        </>
      )}
    </section>
  );
}

function Publish({ pair, wallet, checkpoint, activity, tx }) {
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");
  const [prepared, setPrepared] = useState(null);
  const busy = useRef(false);
  const pending = tx && !tx.finalized && !tx.canceled;
  const ready =
    prepared &&
    prepared.account === wallet.account &&
    prepared.sequence === checkpoint.sequence;
  async function prepare() {
    if (busy.current || pending) return;
    busy.current = true;
    setPhase("Estimating…");
    setError("");
    setPrepared(null);
    try {
      const account = wallet.account || (await wallet.connect());
      if (!account) return;
      await switchNetwork(wallet.provider);
      const latest = await getCheckpoint(pair);
      if (latest.sequence !== checkpoint.sequence)
        throw new Error(
          "Checkpoint changed. Reload it before requesting a quote.",
        );
      const call = observeCall(pair, latest.sequence);
      const quote = await estimate(makeWriter(account, wallet.provider), call);
      setPrepared({ call, quote, account, sequence: latest.sequence });
    } catch (error) {
      setError(errorText(error));
    } finally {
      setPhase("");
      busy.current = false;
    }
  }
  async function submit() {
    if (busy.current || pending || !ready) return;
    busy.current = true;
    setPhase("Approve in your wallet…");
    setError("");
    let tracked;
    function track(hash) {
      if (!TX_HASH.test(hash || "") || hash === tracked) return;
      tracked = hash;
      activity.add(hash, pair);
    }
    try {
      await switchNetwork(wallet.provider);
      const [selected] = await wallet.provider.request({
        method: "eth_accounts",
      });
      if (selected?.toLowerCase() !== prepared.account.toLowerCase())
        throw new Error("Wallet account changed. Request a new quote.");
      track(
        await send(
          makeWriter(prepared.account, wallet.provider, track),
          prepared.call,
          prepared.quote,
        ),
      );
      setPrepared(null);
    } catch (error) {
      if (tracked) setPrepared(null);
      setError(errorText(error));
    } finally {
      setPhase("");
      busy.current = false;
    }
  }
  return (
    <section className="card pad">
      <div className="tile-icon">
        <Wallet size={20} />
      </div>
      <h2>Publish an observation</h2>
      <p>
        Ask GenLayer validators to check both indexes and refresh the
        checkpoint.
      </p>
      <p className="expected">
        Expected sequence{" "}
        <strong className="mono">{checkpoint.sequence}</strong>
      </p>
      {!pending && (
        <div className="actions">
          {ready ? (
            <>
              <button
                className="button primary"
                onClick={submit}
                disabled={Boolean(phase)}
              >
                {phase || "Sign & submit"}
              </button>
              <button
                className="button quiet"
                disabled={Boolean(phase)}
                onClick={() => setPrepared(null)}
              >
                Cancel quote
              </button>
            </>
          ) : (
            <button
              className="button primary"
              onClick={prepare}
              disabled={Boolean(phase)}
            >
              {phase ||
                (wallet.account ? "Estimate fee" : "Connect & estimate fee")}
            </button>
          )}
        </div>
      )}
      {ready && (
        <Notice>
          Estimated protocol deposit{" "}
          <strong>{feeLabel(prepared.quote.feeValue)}</strong>. Your wallet will
          show the transaction before signing.
        </Notice>
      )}
      {error && <Notice error>{error}</Notice>}
      {tx && <LabelledTx row={tx} resume={activity.resume} />}
    </section>
  );
}
