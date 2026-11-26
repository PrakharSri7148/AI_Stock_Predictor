/**
 * TrendBadge.jsx
 * ==============
 * Coloured Up / Down (or Neutral) pill with an arrow icon.
 */
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { cx } from "../../lib/utils";

const SIZES = {
  sm: "text-xs px-2 py-0.5 gap-1",
  md: "text-sm px-2.5 py-1 gap-1.5",
  lg: "text-base px-3.5 py-1.5 gap-2 font-bold",
};

export default function TrendBadge({ trend, size = "md" }) {
  const t = (trend || "").toLowerCase();
  const isUp = t === "up";
  const isDown = t === "down";

  const Icon = isUp ? ArrowUpRight : isDown ? ArrowDownRight : Minus;
  const cls = isUp
    ? "bg-up/15 text-up border-up/30"
    : isDown
    ? "bg-down/15 text-down border-down/30"
    : "bg-neutral/15 text-neutral border-neutral/30";

  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full border font-semibold uppercase tracking-wide transition-colors duration-150",
        SIZES[size],
        cls
      )}
    >
      <Icon size={size === "lg" ? 18 : 14} strokeWidth={2.5} />
      {trend || "—"}
    </span>
  );
}
