/**
 * pages/History.jsx
 * =================
 * /api/history in a filterable, sortable, paginated table with CSV export.
 */
import { ArrowDown, ArrowUp, Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import Loader from "../components/ui/Loader";
import TrendBadge from "../components/ui/TrendBadge";
import { getHistory } from "../api";
import { cx, downloadFile, toCSV } from "../lib/utils";

const PAGE_SIZE = 10;

const COLUMNS = [
  { key: "ticker", label: "Ticker" },
  { key: "trend", label: "Trend" },
  { key: "confidence", label: "Confidence" },
  { key: "sentiment_score", label: "Sentiment" },
  { key: "timestamp", label: "Timestamp" },
];

export default function History() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [qTicker, setQTicker] = useState("");
  const [qTrend, setQTrend] = useState("all");
  const [sort, setSort] = useState({ key: "timestamp", dir: "desc" });
  const [page, setPage] = useState(1);

  useEffect(() => {
    getHistory(100)
      .then((d) => setItems(d.items))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let rows = [...items];
    if (qTicker.trim()) {
      const q = qTicker.trim().toUpperCase();
      rows = rows.filter((r) => r.ticker.includes(q));
    }
    if (qTrend !== "all") {
      rows = rows.filter((r) => r.trend.toLowerCase() === qTrend);
    }
    rows.sort((a, b) => {
      const { key, dir } = sort;
      const av = a[key];
      const bv = b[key];
      let cmp;
      if (key === "timestamp") cmp = new Date(av) - new Date(bv);
      else if (typeof av === "number") cmp = av - bv;
      else cmp = String(av).localeCompare(String(bv));
      return dir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [items, qTicker, qTrend, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  useEffect(() => setPage(1), [qTicker, qTrend]);

  function toggleSort(key) {
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }
    );
  }

  function exportCSV() {
    const csv = toCSV(filtered, [
      { label: "id", key: "id" },
      { label: "ticker", key: "ticker" },
      { label: "trend", key: "trend" },
      { label: "confidence", key: "confidence" },
      { label: "sentiment_score", key: "sentiment_score" },
      { label: "sentiment_label", key: "sentiment_label" },
      { label: "timestamp", key: "timestamp" },
    ]);
    downloadFile(`prediction-history-${Date.now()}.csv`, csv);
  }

  if (loading) return <Loader label="Loading history…" />;

  return (
    <div className="space-y-4">
      {/* controls */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={qTicker}
          onChange={(e) => setQTicker(e.target.value.toUpperCase())}
          placeholder="Filter by ticker"
          className="input max-w-[180px] uppercase"
        />
        <select
          value={qTrend}
          onChange={(e) => setQTrend(e.target.value)}
          className="input max-w-[140px]"
        >
          <option value="all">All trends</option>
          <option value="up">Up</option>
          <option value="down">Down</option>
        </select>
        <div className="ml-auto flex items-center gap-3">
          <span className="text-xs text-muted">{filtered.length} rows</span>
          <button
            onClick={exportCSV}
            disabled={!filtered.length}
            className="btn-ghost !px-3 !py-2"
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-down/40 bg-down/10 px-4 py-3 text-sm text-down">
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="card p-12 text-center text-sm text-muted">
          No predictions match your filters — try predicting a ticker first.
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.02] text-xs uppercase text-muted">
                <tr>
                  {COLUMNS.map((c) => (
                    <th
                      key={c.key}
                      onClick={() => toggleSort(c.key)}
                      className="cursor-pointer select-none px-4 py-3 text-left font-medium transition-colors duration-150 hover:text-white"
                    >
                      <span className="inline-flex items-center gap-1">
                        {c.label}
                        {sort.key === c.key &&
                          (sort.dir === "asc" ? (
                            <ArrowUp size={12} />
                          ) : (
                            <ArrowDown size={12} />
                          ))}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    className="border-t border-hairline/60 transition-colors duration-150 hover:bg-white/[0.03]"
                  >
                    <td className="px-4 py-3 font-semibold">{r.ticker}</td>
                    <td className="px-4 py-3">
                      <TrendBadge trend={r.trend} size="sm" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
                          <div
                            className={cx(
                              "h-full",
                              r.trend === "Up" ? "bg-up" : "bg-down"
                            )}
                            style={{ width: `${r.confidence}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted">{r.confidence}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-white">{r.sentiment_score.toFixed(3)}</span>{" "}
                      <span className="text-xs text-muted">({r.sentiment_label})</span>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {new Date(r.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* pagination */}
          <div className="flex items-center justify-between border-t border-hairline px-4 py-3 text-sm">
            <span className="text-muted">
              Page {current} of {pageCount}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={current === 1}
                className="btn-ghost !px-3 !py-1.5"
              >
                Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                disabled={current === pageCount}
                className="btn-ghost !px-3 !py-1.5"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
