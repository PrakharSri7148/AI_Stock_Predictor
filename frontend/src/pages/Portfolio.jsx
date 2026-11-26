/**
 * pages/Portfolio.jsx
 * ===================
 * Mock holdings (ticker + qty + buy price) persisted to localStorage.
 * Current prices are randomised placeholders. Shows P&L table, summary tiles,
 * and a Recharts allocation pie.
 */
import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import StatCard from "../components/ui/StatCard";
import { cx, fakePrice, useLocalStorage } from "../lib/utils";

const PIE_COLORS = ["#3B82F6", "#00C896", "#F0B429", "#FF4757", "#8B95A1", "#a855f7"];
const money = (n) => `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

export default function Portfolio() {
  const [holdings, setHoldings] = useLocalStorage("sentinel.portfolio", [
    { id: 1, ticker: "AAPL", qty: 10, buy: 180 },
    { id: 2, ticker: "NVDA", qty: 5, buy: 110 },
  ]);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState({ ticker: "", qty: "", buy: "" });

  // One fake current price per ticker per mount.
  const current = useMemo(() => {
    const map = {};
    holdings.forEach((h) => {
      if (!(h.ticker in map)) map[h.ticker] = fakePrice(h.ticker);
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdings.map((h) => h.ticker).join(",")]);

  const rows = holdings.map((h) => {
    const price = current[h.ticker] ?? 0;
    const invested = h.qty * h.buy;
    const value = h.qty * price;
    const pl = value - invested;
    return { ...h, price, invested, value, pl, plPct: invested ? (pl / invested) * 100 : 0 };
  });

  const totals = rows.reduce(
    (a, r) => ({
      invested: a.invested + r.invested,
      value: a.value + r.value,
      pl: a.pl + r.pl,
    }),
    { invested: 0, value: 0, pl: 0 }
  );

  const pieData = rows.map((r) => ({ name: r.ticker, value: Math.max(r.value, 0) }));

  function addHolding(e) {
    e.preventDefault();
    const ticker = draft.ticker.trim().toUpperCase();
    const qty = parseFloat(draft.qty);
    const buy = parseFloat(draft.buy);
    if (!/^[A-Z]{1,5}$/.test(ticker) || !(qty > 0) || !(buy > 0)) return;
    setHoldings([...holdings, { id: Date.now(), ticker, qty, buy }]);
    setDraft({ ticker: "", qty: "", buy: "" });
    setShowForm(false);
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Invested" value={money(totals.invested)} accent="muted" />
        <StatCard label="Current Value" value={money(totals.value)} accent="primary" />
        <StatCard
          label="Total P&L"
          value={
            <span className={totals.pl >= 0 ? "text-up" : "text-down"}>
              {totals.pl >= 0 ? "+" : "−"}
              {money(Math.abs(totals.pl))}
            </span>
          }
          accent={totals.pl >= 0 ? "up" : "down"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Table */}
        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs uppercase tracking-wide text-muted">Holdings</span>
            <button onClick={() => setShowForm((s) => !s)} className="btn-ghost !px-3 !py-1.5">
              <Plus size={15} /> Add Holding
            </button>
          </div>

          {showForm && (
            <form
              onSubmit={addHolding}
              className="mb-4 grid animate-fade-in grid-cols-2 gap-2 rounded-lg border border-hairline bg-white/[0.02] p-3 sm:grid-cols-4"
            >
              <input
                className="input uppercase"
                placeholder="Ticker"
                maxLength={5}
                value={draft.ticker}
                onChange={(e) => setDraft({ ...draft, ticker: e.target.value.toUpperCase() })}
              />
              <input
                className="input"
                placeholder="Qty"
                type="number"
                min="0"
                step="any"
                value={draft.qty}
                onChange={(e) => setDraft({ ...draft, qty: e.target.value })}
              />
              <input
                className="input"
                placeholder="Buy $"
                type="number"
                min="0"
                step="any"
                value={draft.buy}
                onChange={(e) => setDraft({ ...draft, buy: e.target.value })}
              />
              <button className="btn-primary">Add</button>
            </form>
          )}

          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              No holdings yet — add one to track P&L.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs uppercase text-muted">
                  <tr className="border-b border-hairline">
                    <th className="py-2 text-left font-medium">Ticker</th>
                    <th className="py-2 text-right font-medium">Qty</th>
                    <th className="py-2 text-right font-medium">Buy</th>
                    <th className="py-2 text-right font-medium">Current</th>
                    <th className="py-2 text-right font-medium">P&L</th>
                    <th className="py-2 text-right font-medium">P&L %</th>
                    <th className="py-2" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-b border-hairline/60">
                      <td className="py-2.5 font-semibold">{r.ticker}</td>
                      <td className="py-2.5 text-right">{r.qty}</td>
                      <td className="py-2.5 text-right text-muted">${r.buy.toFixed(2)}</td>
                      <td className="py-2.5 text-right">${r.price.toFixed(2)}</td>
                      <td
                        className={cx(
                          "py-2.5 text-right font-medium",
                          r.pl >= 0 ? "text-up" : "text-down"
                        )}
                      >
                        {r.pl >= 0 ? "+" : "−"}${Math.abs(r.pl).toFixed(2)}
                      </td>
                      <td
                        className={cx(
                          "py-2.5 text-right font-medium",
                          r.pl >= 0 ? "text-up" : "text-down"
                        )}
                      >
                        {r.plPct >= 0 ? "+" : ""}
                        {r.plPct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => setHoldings(holdings.filter((h) => h.id !== r.id))}
                          className="text-muted transition-colors duration-150 hover:text-down"
                          aria-label={`Remove ${r.ticker}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Allocation pie */}
        <div className="card p-5">
          <div className="mb-3 text-xs uppercase tracking-wide text-muted">Allocation</div>
          {pieData.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">Nothing to chart.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={80}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "#111318",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 10,
                      color: "#fff",
                      fontSize: 12,
                    }}
                    formatter={(v) => money(v)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            {pieData.map((d, i) => (
              <span key={d.name} className="flex items-center gap-1.5">
                <i
                  className="h-2 w-2 rounded-full"
                  style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
                />
                {d.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-muted">
        Current prices are randomised placeholders — this page is for demonstration only.
      </p>
    </div>
  );
}
