/**
 * MiniChart.jsx
 * =============
 * Dark-themed Recharts area/line chart used for price history. No grid lines,
 * smooth (monotone) curve, gradient fill, hover tooltip.
 *
 * props:
 *   data     : [{ date, close }]
 *   trend    : "Up" | "Down"  -> line colour
 *   height   : px (default 260)
 *   compact  : hide axes (for tiny inline previews)
 */
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function MiniChart({ data = [], trend = "Up", height = 260, compact = false }) {
  const color = trend === "Down" ? "#FF4757" : "#00C896";
  const gradientId = `grad-${trend}-${compact ? "c" : "f"}`;

  if (!data.length) {
    return (
      <div
        className="flex items-center justify-center text-sm text-muted"
        style={{ height }}
      >
        No price data
      </div>
    );
  }

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: compact ? 0 : 8 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>

          {!compact && (
            <XAxis
              dataKey="date"
              tick={{ fill: "#8B95A1", fontSize: 11 }}
              tickFormatter={(d) => String(d).slice(5)}
              axisLine={false}
              tickLine={false}
              minTickGap={28}
            />
          )}
          {!compact && (
            <YAxis
              domain={["auto", "auto"]}
              tick={{ fill: "#8B95A1", fontSize: 11 }}
              tickFormatter={(v) => `$${v}`}
              axisLine={false}
              tickLine={false}
              width={52}
            />
          )}

          <Tooltip
            contentStyle={{
              background: "#111318",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 10,
              color: "#fff",
              fontSize: 12,
            }}
            labelStyle={{ color: "#8B95A1" }}
            formatter={(v) => [`$${Number(v).toFixed(2)}`, "Close"]}
          />

          <Area
            type="monotone"
            dataKey="close"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
