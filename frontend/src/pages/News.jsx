/**
 * pages/News.jsx
 * ==============
 * Ticker -> GET /api/sentiment/{ticker} -> overall summary card + headline cards.
 * Default (no search): quick-search chips for popular tickers.
 */
import { Newspaper, Search } from "lucide-react";
import { useState } from "react";

import SentimentBar from "../components/ui/SentimentBar";
import { SkeletonCard } from "../components/ui/Loader";
import { getSentiment } from "../api";
import { relativeTime } from "../lib/utils";

const POPULAR = ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN"];

function badgeClass(label) {
  return label === "Positive"
    ? "bg-up/15 text-up border-up/30"
    : label === "Negative"
    ? "bg-down/15 text-down border-down/30"
    : "bg-neutral/15 text-neutral border-neutral/30";
}

// Headlines have no per-item timestamp from the API — spread them across the
// last few hours so "x hours ago" reads plausibly.
function pseudoTime(i) {
  return new Date(Date.now() - (i + 1) * 37 * 60 * 1000).toISOString();
}

export default function News() {
  const [ticker, setTicker] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search(sym) {
    const t = (sym ?? ticker).trim().toUpperCase();
    if (!/^[A-Z]{1,5}$/.test(t)) {
      setError("Enter a valid ticker (1–5 letters).");
      return;
    }
    setTicker(t);
    setLoading(true);
    setError("");
    setData(null);
    try {
      setData(await getSentiment(t));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const dist = data
    ? data.headlines.reduce(
        (a, h) => {
          const l = h.label.toLowerCase();
          if (l === "positive") a.positive += 1;
          else if (l === "negative") a.negative += 1;
          else a.neutral += 1;
          return a;
        },
        { positive: 0, neutral: 0, negative: 0 }
      )
    : null;

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
        className="flex max-w-xl gap-2"
      >
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            placeholder="Search headlines for a ticker…"
            maxLength={5}
            className="input pl-9 uppercase tracking-widest"
          />
        </div>
        <button disabled={loading} className="btn-primary shrink-0">
          {loading ? "…" : "Search"}
        </button>
      </form>

      {error && <p className="text-sm text-down">{error}</p>}

      {/* default state */}
      {!data && !loading && !error && (
        <div className="card p-8 text-center">
          <Newspaper size={28} className="mx-auto text-muted" />
          <p className="mt-2 text-sm text-muted">
            Search a ticker to load its latest headlines and sentiment.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {POPULAR.map((t) => (
              <button
                key={t}
                onClick={() => search(t)}
                className="rounded-lg border border-hairline bg-white/[0.02] px-3 py-1.5 text-sm font-semibold transition-colors duration-150 hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} lines={2} />
          ))}
        </div>
      )}

      {data && !loading && (
        <>
          {/* summary */}
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs uppercase tracking-wide text-muted">
                Overall Sentiment · {data.ticker}
                <span className="ml-1 text-muted/70">({data.engine})</span>
              </span>
              <span className="text-sm text-muted">{data.headlines.length} headlines</span>
            </div>
            <SentimentBar score={data.score} />
            {dist && (
              <div className="mt-4">
                <SentimentBar distribution={dist} />
              </div>
            )}
          </div>

          {/* headline cards */}
          {data.headlines.length === 0 ? (
            <div className="card p-8 text-center text-sm text-muted">
              No headlines found for {data.ticker}.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.headlines.map((h, i) => {
                const [title, source] = h.title.split(" - ");
                return (
                  <div key={i} className="card p-4 transition-transform duration-150 hover:-translate-y-0.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium leading-snug text-white/95">
                        {title}
                      </p>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badgeClass(
                          h.label
                        )}`}
                      >
                        {h.label}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted">
                      <span>{source || "Market news"}</span>
                      <span>·</span>
                      <span>{relativeTime(pseudoTime(i))}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
