/**
 * StatCard.jsx
 * ============
 * Dashboard KPI tile: icon + label + big value (+ optional sub-line),
 * with a subtle coloured bottom border.
 */
import { cx } from "../../lib/utils";

const ACCENTS = {
  primary: "after:bg-primary",
  up: "after:bg-up",
  down: "after:bg-down",
  neutral: "after:bg-neutral",
  muted: "after:bg-muted",
};

export default function StatCard({ icon: Icon, label, value, sub, accent = "primary" }) {
  return (
    <div
      className={cx(
        "card relative overflow-hidden p-5 transition-transform duration-150 hover:-translate-y-0.5",
        "after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:content-['']",
        ACCENTS[accent] || ACCENTS.primary
      )}
    >
      <div className="flex items-center gap-2 text-muted">
        {Icon && <Icon size={16} />}
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <div className="mt-3 text-2xl font-bold text-white">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </div>
  );
}
