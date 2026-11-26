/**
 * pages/Dashboard.jsx
 * ===================
 * Post-login home. Reads /api/history once and derives every stat client-side.
 *   Row 1: 4 KPI StatCards
 *   Row 2: Recent Predictions table (60%) + Quick Predict (40%)
 *   Row 3: Market Sentiment Overview (distribution bar) + Top Tickers chips
 */
import { Activity, Gauge, Hash, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import SentimentBar from "../components/ui/SentimentBar";
import StatCard from "../components/ui/StatCard";
import { SkeletonCard } from "../components/ui/Loader";
import TrendBadge from "../components/ui/TrendBadge";
import { getHistory, getPrediction } from "../api";
import { relativeTime } from "../lib/utils";

const TOP_TICKERS = ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN"];

function isToday(iso) {
  const d = new Date(iso);
  const n = new Date();
  return (
    d.getUTCFullYear() === n.getUTCFullYear() &&
    d.getUTCMonth() === n.getUTCMonth() &&
    d.getUTCDate() === n.getUTCDate()
  );
}

function QuickPredict() {
  const [t, setT] = useState("");
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go(e) {
    e.preventDefault();
    const sym = t.trim().toUpperCase();
    if (!/^[A-Z]{1,5}$/.test(sym)) return setErr("1–5 letters.");
    setBusy(true);
    setErr("");
    setRes(null);
    try {
      setRes(await getPrediction(sym));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card flex h-full flex-col p-5">
      <div className="text-xs uppercase tracking-wide text-muted">Quick Predict</div>
      <form onSubmit={go} className="mt-3 flex gap-2">
        <input
          value={t}
          onChange={(e) => setT(e.target.value.toUpperCase())}
          placeholder="Ticker"
          maxLength={5}
          className="input uppercase tracking-widest"
        />
        <button disabled={busy} className="btn-primary shrink-0">
          {busy ? "…" : "Go"}
        </button>
      </form>
      {err && <p className="mt-2 text-xs text-down">{err}</p>}

      {res ? (
        <div className="mt-4 space-y-2 animate-fade-in">
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold">{res.ticker}</span>
            <TrendBadge trend={res.trend} />
          </div>
          <div className="text-sm text-muted">
            Confidence <span className="font-semibold text-white">{res.confidence}%</span>
            <span className="mx-2">·</span>
            Last <span className="font-semibold text-white">${res.last_close}</span>
          </div>
          <SentimentBar score={res.sentiment.score} />
        </div>
      ) : (
        !busy && (
          <p className="mt-4 text-sm text-muted">
            Run a fast prediction without leaving the dashboard.
          </p>
        )
      )}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    getHistory(50)
      .then((d) => alive && setItems(d.items))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => {
    const today = items.filter((i) => isToday(i.timestamp));
    const avgConf = today.length
      ? today.reduce((s, i) => s + i.confidence, 0) / today.length
      : 0;

    const counts = {};
    items.forEach((i) => {
      counts[i.ticker] = (counts[i.ticker] || 0) + 1;
    });
    const most = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

    const dist = { positive: 0, neutral: 0, negative: 0 };
    items.forEach((i) => {
      const l = (i.sentiment_label || "").toLowerCase();
      if (l === "positive") dist.positive += 1;
      else if (l === "negative") dist.negative += 1;
      else dist.neutral += 1;
    });

    const todayAvgSent = today.length
      ? today.reduce((s, i) => s + i.sentiment_score, 0) / today.length
      : 0;
    const sentLabel =
      todayAvgSent > 0.05 ? "Positive" : todayAvgSent < -0.05 ? "Negative" : "Neutral";

    return { todayCount: today.length, avgConf, most, dist, sentLabel };
  }, [items]);

  const recent = items.slice(0, 5);

  return (
    <div className="space-y-4">
      {/* Row 1 — KPIs */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} lines={2} />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Activity}
            label="Predictions Today"
            value={stats.todayCount}
            accent="primary"
          />
          <StatCard
            icon={Gauge}
            label="Avg Confidence"
            value={`${stats.avgConf.toFixed(1)}%`}
            accent="up"
          />
          <StatCard icon={Hash} label="Most Predicted" value={stats.most} accent="neutral" />
          <StatCard
            icon={Sparkles}
            label="Sentiment Today"
            value={
              <span
                className={
                  stats.sentLabel === "Positive"
                    ? "text-up"
                    : stats.sentLabel === "Negative"
                    ? "text-down"
                    : "text-neutral"
                }
              >
                {stats.sentLabel}
              </span>
            }
            accent={
              stats.sentLabel === "Positive"
                ? "up"
                : stats.sentLabel === "Negative"
                ? "down"
                : "neutral"
            }
          />
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-down/40 bg-down/10 px-4 py-3 text-sm text-down">
          {error}
        </div>
      )}

      {/* Row 2 — Recent + Quick Predict */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-3">
          <div className="mb-3 text-xs uppercase tracking-wide text-muted">Recent Predictions</div>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton h-9 rounded-md" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No predictions yet — run one from Quick Predict.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs uppercase text-muted">
                  <tr className="border-b border-hairline">
                    <th className="py-2 text-left font-medium">Ticker</th>
                    <th className="py-2 text-left font-medium">Trend</th>
                    <th className="py-2 text-right font-medium">Conf.</th>
                    <th className="py-2 text-right font-medium">Sentiment</th>
                    <th className="py-2 text-right font-medium">When</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r) => (
                    <tr
                      key={r.id}
                      className="cursor-pointer border-b border-hairline/60 transition-colors duration-150 hover:bg-white/[0.03]"
                      onClick={() => navigate(`/predict?ticker=${r.ticker}`)}
                    >
                      <td className="py-2.5 font-semibold">{r.ticker}</td>
                      <td className="py-2.5">
                        <TrendBadge trend={r.trend} size="sm" />
                      </td>
                      <td className="py-2.5 text-right">{r.confidence}%</td>
                      <td className="py-2.5 text-right text-muted">
                        {r.sentiment_score.toFixed(2)}
                      </td>
                      <td className="py-2.5 text-right text-muted">
                        {relativeTime(r.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <QuickPredict />
        </div>
      </div>

      {/* Row 3 — Sentiment overview + Top tickers */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 text-xs uppercase tracking-wide text-muted">
            Market Sentiment Overview
          </div>
          {loading ? (
            <div className="skeleton h-3 rounded-full" />
          ) : items.length === 0 ? (
            <p className="text-sm text-muted">No sentiment data yet.</p>
          ) : (
            <SentimentBar distribution={stats.dist} />
          )}
        </div>

        <div className="card p-5">
          <div className="mb-3 text-xs uppercase tracking-wide text-muted">Top Tickers</div>
          <div className="flex flex-wrap gap-2">
            {TOP_TICKERS.map((t) => (
              <button
                key={t}
                onClick={() => navigate(`/predict?ticker=${t}`)}
                className="rounded-lg border border-hairline bg-white/[0.02] px-3 py-1.5 text-sm font-semibold transition-colors duration-150 hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
