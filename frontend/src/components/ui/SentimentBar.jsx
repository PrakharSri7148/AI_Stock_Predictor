/**
 * SentimentBar.jsx
 * ================
 * Two modes:
 *
 *  <SentimentBar score={0.23} />
 *      -> a -1 .. +1 gauge with a marker on a red→yellow→green gradient.
 *
 *  <SentimentBar distribution={{ positive: 5, neutral: 3, negative: 2 }} />
 *      -> a stacked "% Positive / Neutral / Negative" bar with a legend.
 */
import { cx } from "../../lib/utils";

function labelFor(score) {
  if (score > 0.05) return "Positive";
  if (score < -0.05) return "Negative";
  return "Neutral";
}

export default function SentimentBar({ score, distribution, className }) {
  if (distribution) {
    const { positive = 0, neutral = 0, negative = 0 } = distribution;
    const total = Math.max(positive + neutral + negative, 1);
    const pct = (n) => `${Math.round((n / total) * 100)}%`;

    return (
      <div className={cx("space-y-2", className)}>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/5">
          <div className="bg-up transition-all duration-150" style={{ width: pct(positive) }} />
          <div className="bg-neutral transition-all duration-150" style={{ width: pct(neutral) }} />
          <div className="bg-down transition-all duration-150" style={{ width: pct(negative) }} />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full bg-up" /> Positive {pct(positive)}
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full bg-neutral" /> Neutral {pct(neutral)}
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full bg-down" /> Negative {pct(negative)}
          </span>
        </div>
      </div>
    );
  }

  // Gauge mode
  const s = Math.max(-1, Math.min(1, Number(score) || 0));
  const left = ((s + 1) / 2) * 100;
  const label = labelFor(s);
  const labelColor =
    label === "Positive" ? "text-up" : label === "Negative" ? "text-down" : "text-neutral";

  return (
    <div className={cx("space-y-2", className)}>
      <div className="flex items-baseline justify-between">
        <span className={cx("text-lg font-bold", labelColor)}>{label}</span>
        <span className="text-sm text-muted">{s.toFixed(3)}</span>
      </div>
      <div className="relative h-3 rounded-full bg-gradient-to-r from-down via-neutral to-up">
        <span
          className="absolute -top-1 h-5 w-1.5 -translate-x-1/2 rounded bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)] transition-all duration-150"
          style={{ left: `${left}%` }}
        />
      </div>
      <div className="flex justify-between text-[11px] text-muted">
        <span>−1 bearish</span>
        <span>0</span>
        <span>+1 bullish</span>
      </div>
    </div>
  );
}
