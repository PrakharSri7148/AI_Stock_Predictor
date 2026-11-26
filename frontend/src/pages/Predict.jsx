/**
 * pages/Predict.jsx
 * =================
 * The full prediction experience. Centred search -> POST /api/predict ->
 * a 2x2 grid: Prediction / Sentiment / Price chart / Model info.
 *
 * Accepts ?ticker=XXX (from the TopBar search, Dashboard chips, Watchlist).
 */
import { Cpu, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import MiniChart from "../components/ui/MiniChart";
import SentimentBar from "../components/ui/SentimentBar";
import { SkeletonCard } from "../components/ui/Loader";
import TrendBadge from "../components/ui/TrendBadge";
import { getPrediction } from "../api";
import { relativeTime } from "../lib/utils";

/** Circular progress arc for the confidence %. */
function ConfidenceArc({ value, trend }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const color = trend === "Down" ? "#FF4757" : "#00C896";

  return (
    <div className="relative h-32 w-32">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          style={{ transition: "stroke-dashoffset 600ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold">{pct.toFixed(0)}%</span>
        <span className="text-[11px] uppercase tracking-wide text-muted">confidence</span>
      </div>
    </div>
  );
}

const MODEL_INFO = [
  ["Model", "LSTM (2-layer)"],
  ["Trained on", "2 years daily OHLCV"],
  ["Features", "MA10, MA50, RSI, Volume, Sentiment"],
  ["Last trained", new Date().toISOString().slice(0, 10)],
];

export default function Predict() {
  const [params, setParams] = useSearchParams();
  const initial = (params.get("ticker") || "").toUpperCase();

  const [ticker, setTicker] = useState(initial);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const lastRun = useRef(null);

  async function run(sym) {
    const t = (sym ?? ticker).trim().toUpperCase();
    if (!/^[A-Z]{1,5}$/.test(t)) {
      setError("Enter a valid ticker (1–5 letters).");
      return;
    }
    lastRun.current = t;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const data = await getPrediction(t);
      setResult({ ...data, at: new Date().toISOString() });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Auto-run when arriving with ?ticker=…
  useEffect(() => {
    if (initial && lastRun.current !== initial) {
      setTicker(initial);
      run(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  function onSubmit(e) {
    e.preventDefault();
    setParams(ticker ? { ticker: ticker.toUpperCase() } : {});
    run();
  }

  const headlines = result?.sentiment?.headlines?.slice(0, 3) || [];

  return (
    <div className="space-y-6">
      {/* search */}
      <div className="mx-auto max-w-xl pt-4 text-center">
        <h2 className="text-xl font-bold">Run a prediction</h2>
        <p className="mt-1 text-sm text-muted">
          Enter a ticker to get an LSTM trend forecast and news-sentiment read.
        </p>
        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={ticker}
              onChange={(e) => setTicker(e.target.value.toUpperCase())}
              placeholder="e.g. AAPL"
              maxLength={5}
              className="input pl-9 uppercase tracking-widest"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary sm:w-32">
            {loading ? "Predicting…" : "Predict"}
          </button>
        </form>
        {error && <p className="mt-3 text-sm text-down">{error}</p>}
      </div>

      {/* loading skeleton */}
      {loading && (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
          <SkeletonCard lines={4} />
        </div>
      )}

      {/* empty state */}
      {!loading && !result && !error && (
        <div className="card mx-auto max-w-xl p-10 text-center text-muted">
          No prediction yet — enter a ticker above to get started.
        </div>
      )}

      {/* results */}
      {!loading && result && (
        <div className="grid animate-fade-in gap-4 md:grid-cols-2">
          {/* Prediction */}
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wide text-muted">Prediction</div>
                <div className="mt-1 text-2xl font-bold">{result.ticker}</div>
              </div>
              <TrendBadge trend={result.trend} size="lg" />
            </div>
            <div className="mt-4 flex items-center gap-5">
              <ConfidenceArc value={result.confidence} trend={result.trend} />
              <div className="space-y-1 text-sm">
                <div className="text-muted">
                  Last close{" "}
                  <span className="font-semibold text-white">${result.last_close}</span>
                </div>
                <div className="text-muted">
                  P(up){" "}
                  <span className="font-semibold text-white">
                    {(result.probability_up * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="text-xs text-muted">{relativeTime(result.at)}</div>
              </div>
            </div>
          </div>

          {/* Sentiment */}
          <div className="card p-5">
            <div className="text-xs uppercase tracking-wide text-muted">
              News Sentiment
              <span className="ml-1 text-muted/70">({result.sentiment.engine})</span>
            </div>
            <div className="mt-3">
              <SentimentBar score={result.sentiment.score} />
            </div>
            <ul className="mt-4 space-y-2">
              {headlines.length === 0 && (
                <li className="text-sm text-muted">No headlines found for this ticker.</li>
              )}
              {headlines.map((h, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span
                    className={
                      h.label === "Positive"
                        ? "text-up"
                        : h.label === "Negative"
                        ? "text-down"
                        : "text-neutral"
                    }
                  >
                    ●
                  </span>
                  <span className="line-clamp-2 text-white/90">{h.title}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Price chart */}
          <div className="card p-5">
            <div className="mb-2 text-xs uppercase tracking-wide text-muted">
              Last {result.price_history.length} Trading Days
            </div>
            <MiniChart data={result.price_history} trend={result.trend} height={230} />
          </div>

          {/* Model info */}
          <div className="card p-5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted">
              <Cpu size={14} /> Model Info
            </div>
            <dl className="mt-3 divide-y divide-hairline text-sm">
              {MODEL_INFO.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium text-white">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
