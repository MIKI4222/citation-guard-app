import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  Bookmark,
  BookOpen,
  CircleHelp,
  FlaskConical,
  Github,
  Layers3,
  Library,
  Radio,
  ScanSearch,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  CONTRACT,
  EXPLORER,
  NETWORK,
  connectWallet,
  getReceipt,
  inspectCitation,
} from "./chain.js";
import {
  EXAMPLES,
  TX_HASH,
  errorText,
  inspectLink,
  narrow,
  pairKey,
} from "./domain.js";
import {
  ExampleRows,
  External,
  LabelledTx,
  METHOD,
  Notice,
  PageTitle,
  SOURCE,
  useActivity,
  useFetch,
  useList,
} from "./ui.jsx";
import { Inspect } from "./inspect.jsx";
import "./style.css";

const pages = [
  ["/", "Overview", Layers3],
  ["/inspect", "Inspect citation", ScanSearch],
  ["/library", "Library", Library],
  ["/activity", "Activity", Activity],
  ["/method", "Methodology", BookOpen],
];
const path = location.pathname.replace(/\/$/, "") || "/";

function Layout({ wallet, children }) {
  return (
    <div className="layout">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <aside className="sidebar">
        <a className="brand" href="/">
          <img src="/mark.svg" alt="" />
          <span>
            Citation <em>Guard</em>
          </span>
        </a>
        <nav aria-label="Primary">
          <p className="nav-label">WORKSPACE</p>
          {pages.map(([href, label, Icon]) => (
            <a
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
            >
              <Icon size={18} />
              {label}
            </a>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="side-network">
            <Radio size={16} />
            <span>
              Studio Dev<small>GenLayer · {NETWORK}</small>
            </span>
          </div>
          <External href={SOURCE}>
            <Github size={16} />
            Source code
          </External>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span>
            <FlaskConical size={17} /> Research integrity
          </span>
          <div className="actions">
            <span className="network">
              <span className="dot" />
              Studio Dev
            </span>
            <button className="button quiet" onClick={wallet.connect}>
              <Wallet size={17} />
              {wallet.account ? narrow(wallet.account) : "Connect wallet"}
            </button>
          </div>
        </header>
        <main id="content" className="main">
          {wallet.error && <Notice error>{wallet.error}</Notice>}
          {children}
        </main>
        <footer>
          <span>Citation Guard · Research evidence on GenLayer</span>
          <External href={`${EXPLORER}/address/${CONTRACT}`}>Contract</External>
        </footer>
      </div>
    </div>
  );
}

async function loadPairs(pairs) {
  return Promise.all(
    pairs.map(async (pair) => {
      try {
        return { pair, ...(await inspectCitation(pair)) };
      } catch (error) {
        return { pair, error: errorText(error) };
      }
    }),
  );
}

function SignalArt() {
  return (
    <div className="signal" aria-hidden="true">
      <div className="signal-grid" />
      <div className="orbital one" />
      <div className="orbital two" />
      <div className="orbital three" />
      <div className="packet crossref">
        CROSSREF<span>DOI</span>
      </div>
      <div className="packet pubmed">
        PUBMED<span>PMID</span>
      </div>
      <div className="signal-core">
        <ShieldCheck size={45} strokeWidth={1.4} />
      </div>
      <i className="star a" />
      <i className="star b" />
      <i className="star c" />
      <span className="signal-caption">
        INDEPENDENT INDEXES · FINALIZED CHECKPOINT
      </span>
    </div>
  );
}

function Overview() {
  const samples = useFetch(() => loadPairs(EXAMPLES), "examples");
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="dot" /> CITATION VERIFICATION
          </p>
          <h1>
            Know the status
            <br />
            of <em>what you cite.</em>
          </h1>
          <p>
            Check a paper across Crossref and PubMed. See finalized notice
            evidence and retain retraction history through GenLayer consensus.
          </p>
          <div className="actions">
            <a className="button accent" href="/inspect">
              <ScanSearch size={18} />
              Inspect a citation
            </a>
            <a className="button ghost" href="/method">
              View methodology
            </a>
          </div>
        </div>
        <SignalArt />
      </section>
      <div className="metrics">
        <article>
          <div className="tile-icon">
            <Radio size={19} />
          </div>
          <div>
            <span>Evidence indexes</span>
            <strong>Crossref + PubMed</strong>
          </div>
        </article>
        <article>
          <div className="tile-icon">
            <ShieldCheck size={19} />
          </div>
          <div>
            <span>Historical policy</span>
            <strong>Retractions persist</strong>
          </div>
        </article>
        <article>
          <div className="tile-icon">
            <Layers3 size={19} />
          </div>
          <div>
            <span>Network</span>
            <strong>GenLayer Studio Dev</strong>
          </div>
        </article>
      </div>
      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">LIVE CONTRACT STATE</p>
            <h2>Reference citations</h2>
            <p>Compare two finalized publication checkpoints.</p>
          </div>
          <External href={`${EXPLORER}/address/${CONTRACT}`}>
            Open contract
          </External>
        </div>
        {samples.data ? (
          <ExampleRows records={samples.data} />
        ) : (
          <Notice>Reading the GenLayer contract…</Notice>
        )}
      </section>
    </>
  );
}

function LibraryPage({ library, toggle }) {
  const list = useFetch(
    () => loadPairs(library),
    library.map(pairKey).join("|"),
  );
  return (
    <>
      <PageTitle
        label="WORKSPACE"
        title="Your citation library"
        text="Keep cited papers together and check their latest finalized status when you return."
      />
      {!library.length ? (
        <div className="empty card">
          <Bookmark size={28} />
          <h2>No saved citations</h2>
          <p>Open an evidence record and choose Save citation.</p>
          <a className="button primary" href="/inspect">
            Inspect a citation
          </a>
        </div>
      ) : list.busy ? (
        <Notice>Loading finalized checkpoints…</Notice>
      ) : (
        <ExampleRows records={list.data || []} onUnsave={toggle} />
      )}
    </>
  );
}

function ActivityPage({ activity }) {
  const [hash, setHash] = useState("");
  const [error, setError] = useState("");
  const examples = useFetch(
    () =>
      Promise.all(
        EXAMPLES.map(async (pair) => {
          try {
            return { hash: pair.tx, pair, ...(await getReceipt(pair.tx)) };
          } catch (error) {
            return { hash: pair.tx, pair, error: errorText(error) };
          }
        }),
      ),
    "example-receipts",
  );
  return (
    <>
      <PageTitle
        label="CONSENSUS"
        title="Transaction activity"
        text="Follow GenLayer observations from submission to a finalized execution outcome."
      />
      <section className="card pad">
        <h2>Track a transaction</h2>
        <form
          className="inline"
          onSubmit={(event) => {
            event.preventDefault();
            const clean = hash.trim().toLowerCase();
            if (!TX_HASH.test(clean)) {
              setError("Enter a full 0x-prefixed transaction hash.");
              return;
            }
            setError("");
            setHash("");
            if (activity.rows.some((row) => row.hash === clean))
              activity.resume(clean);
            else activity.add(clean);
          }}
        >
          <label className="field">
            Transaction hash
            <input
              className="mono"
              value={hash}
              onChange={(event) => setHash(event.target.value)}
              placeholder="0x…"
              spellCheck={false}
            />
          </label>
          <button type="submit" className="button primary">
            <Activity size={17} />
            Track
          </button>
        </form>
        {error && <Notice error>{error}</Notice>}
      </section>
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Tracked in this browser</h2>
            <p>Submitted hashes remain available after reloading.</p>
          </div>
        </div>
        {activity.rows.length ? (
          <div className="tx-list">
            {activity.rows.map((row) => (
              <LabelledTx key={row.hash} row={row} resume={activity.resume} />
            ))}
          </div>
        ) : (
          <div className="card pad muted">No tracked transactions yet.</div>
        )}
      </section>
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Studio reference runs</h2>
            <p>Public receipts for the reference citations.</p>
          </div>
        </div>
        {examples.data ? (
          <div className="tx-list">
            {examples.data.map((row) => (
              <LabelledTx key={row.hash} row={row} resume={activity.resume} />
            ))}
          </div>
        ) : (
          <Notice>Reading receipts…</Notice>
        )}
      </section>
    </>
  );
}

function Methodology() {
  return (
    <>
      <PageTitle
        label="PROTOCOL"
        title="From sources to decisions"
        text="How Citation Guard turns public citation metadata into a reusable checkpoint."
      />
      <div className="method-grid">
        {METHOD.map(([Icon, title, text]) => (
          <article className="card pad" key={title}>
            <div className="tile-icon">
              <Icon size={21} />
            </div>
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <section className="card pad section">
        <div className="tile-icon">
          <CircleHelp size={21} />
        </div>
        <h2>What the indexes cover</h2>
        <p>
          Crossref contributes structured updates. PubMed supplies the current
          retracted-publication flag. Notice coverage and timing can differ. Use
          a checkpoint alongside direct journal review when a decision matters.
        </p>
        <p>
          Writing an observation requires an EIP-1193 wallet and Studio Dev test
          GEN. The contract itself is public, and all reads work without a
          wallet.
        </p>
        <div className="actions">
          <External href="https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/">
            Crossref documentation
          </External>
          <External href="https://www.nlm.nih.gov/bsd/policy/errata.html">
            PubMed policy
          </External>
          <External href={SOURCE}>Source and contract</External>
        </div>
      </section>
    </>
  );
}

function App() {
  const provider = window.ethereum;
  const [account, setAccount] = useState("");
  const [error, setError] = useState("");
  const [library, changeLibrary] = useList("library");
  const activity = useActivity();
  useEffect(() => {
    if (!provider?.request) return undefined;
    let active = true;
    const receive = (accounts) => {
      if (active) setAccount(accounts?.[0] || "");
    };
    provider
      .request({ method: "eth_accounts" })
      .then(receive)
      .catch(() => {});
    provider.on?.("accountsChanged", receive);
    return () => {
      active = false;
      provider.removeListener?.("accountsChanged", receive);
    };
  }, [provider]);
  async function connect() {
    setError("");
    try {
      const connected = await connectWallet(provider);
      setAccount(connected);
      return connected;
    } catch (error) {
      setError(errorText(error));
      return "";
    }
  }
  const wallet = { account, provider, connect, error };
  function toggle(pair) {
    changeLibrary((items) =>
      items.some((item) => pairKey(item) === pairKey(pair))
        ? items.filter((item) => pairKey(item) !== pairKey(pair))
        : [pair, ...items],
    );
  }
  const page =
    path === "/inspect" ? (
      <Inspect {...{ wallet, library, toggle, activity }} />
    ) : path === "/library" ? (
      <LibraryPage {...{ library, toggle }} />
    ) : path === "/activity" ? (
      <ActivityPage activity={activity} />
    ) : path === "/method" ? (
      <Methodology />
    ) : (
      <Overview />
    );
  return <Layout wallet={wallet}>{page}</Layout>;
}

createRoot(document.getElementById("root")).render(<App />);
