/**
 * pages/Watchlist.jsx
 * ===================
 * Personal ticker watchlist persisted to localStorage. No backend.
 * Each card: symbol, decorative sparkline, randomised fake price, Predict Now.
 */
import { Plus, Star, TrendingUp, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { cx, fakeChange, fakePrice, sparklinePath, useLocalStorage } from "../lib/utils";

function Sparkline({ seed, up }) {
  const d = useMemo(() => sparklinePath(seed, 120, 40, 20), [seed]);
  return (
    <svg viewBox="0 0 120 40" className="h-10 w-full" preserveAspectRatio="none">
      <path
        d={d}
        fill="none"
        stroke={up ? "#00C896" : "#FF4757"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Watchlist() {
  const navigate = useNavigate();
  const [list, setList] = useLocalStorage("sentinel.watchlist", ["AAPL", "NVDA", "TSLA"]);
  const [input, setInput] = useState("");

  // Snapshot fake prices once per mount so they don't jump on every render.
  const prices = useMemo(() => {
    const map = {};
    list.forEach((t) => {
      map[t] = { price: fakePrice(t), change: fakeChange(t) };
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.join(",")]);

  function add(e) {
    e.preventDefault();
    const t = input.trim().toUpperCase();
    if (!/^[A-Z]{1,5}$/.test(t) || list.includes(t)) {
      setInput("");
      return;
    }
    setList([...list, t]);
    setInput("");
  }

  function remove(t) {
    setList(list.filter((x) => x !== t));
  }

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="flex max-w-md gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          placeholder="Add a ticker (e.g. MSFT)"
          maxLength={5}
          className="input uppercase tracking-widest"
        />
        <button className="btn-primary shrink-0">
          <Plus size={16} /> Add
        </button>
      </form>

      {list.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-12 text-center text-muted">
          <Star size={28} />
          <p>Your watchlist is empty — add a ticker above to track it.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => {
            const { price, change } = prices[t] || { price: 0, change: 0 };
            const up = change >= 0;
            return (
              <div key={t} className="card group relative p-5">
                <button
                  onClick={() => remove(t)}
                  className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-md text-muted opacity-0 transition-all duration-150 hover:bg-down/10 hover:text-down group-hover:opacity-100"
                  aria-label={`Remove ${t}`}
                >
                  <X size={15} />
                </button>

                <div className="text-2xl font-bold tracking-tight">{t}</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-lg font-semibold">${price.toFixed(2)}</span>
                  <span className={cx("text-xs font-semibold", up ? "text-up" : "text-down")}>
                    {up ? "+" : ""}
                    {change.toFixed(2)}%
                  </span>
                </div>

                <div className="my-3">
                  <Sparkline seed={t} up={up} />
                </div>

                <button
                  onClick={() => navigate(`/predict?ticker=${t}`)}
                  className="btn-ghost w-full"
                >
                  <TrendingUp size={15} /> Predict Now
                </button>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs text-muted">
        Prices shown here are randomised placeholders for demonstration only.
      </p>
    </div>
  );
}
