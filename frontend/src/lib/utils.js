/**
 * lib/utils.js
 * ============
 * Small shared helpers used across pages: a localStorage-backed state hook,
 * relative-time formatting, deterministic fake prices for mock pages, and a
 * classNames joiner.
 */
import { useCallback, useEffect, useState } from "react";

/** classNames("a", cond && "b") -> "a b" */
export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

/** useState that persists to localStorage under `key`. */
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw != null ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore */
    }
  }, [key, value]);

  const reset = useCallback(() => setValue(initial), [initial]);
  return [value, setValue, reset];
}

/** "2 hours ago" style formatting from an ISO string or Date. */
export function relativeTime(input) {
  const then = input instanceof Date ? input : new Date(input);
  const secs = Math.round((Date.now() - then.getTime()) / 1000);
  if (Number.isNaN(secs)) return "";
  const table = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  if (secs < 45) return "just now";
  for (const [label, size] of table) {
    const n = Math.floor(secs / size);
    if (n >= 1) return `${n} ${label}${n > 1 ? "s" : ""} ago`;
  }
  return "just now";
}

/** Stable pseudo-random number in [0,1) derived from a string seed. */
function seededRandom(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // xorshift
  h ^= h << 13;
  h ^= h >>> 17;
  h ^= h << 5;
  return ((h >>> 0) % 100000) / 100000;
}

/** Deterministic-ish fake price for a ticker (mock Watchlist/Portfolio pages). */
export function fakePrice(ticker) {
  const base = 40 + seededRandom(ticker) * 460; // $40 - $500
  const jitter = (Math.random() - 0.5) * base * 0.04; // ±2% per load
  return Math.round((base + jitter) * 100) / 100;
}

/** Fake daily % change for decorative tickers. */
export function fakeChange(ticker) {
  return Math.round((seededRandom(ticker + "chg") * 8 - 4) * 100) / 100; // -4% .. +4%
}

/** Build a tiny smooth SVG path string for a sparkline. */
export function sparklinePath(seed, w = 96, h = 32, points = 16) {
  const step = w / (points - 1);
  let y = h / 2;
  const coords = [];
  for (let i = 0; i < points; i += 1) {
    y += (seededRandom(seed + i) - 0.5) * (h * 0.5);
    y = Math.max(3, Math.min(h - 3, y));
    coords.push([i * step, y]);
  }
  return coords
    .map(([x, yy], i) => (i === 0 ? `M${x},${yy}` : `L${x},${yy}`))
    .join(" ");
}

export function toCSV(rows, headers) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = headers.map((h) => esc(h.label)).join(",");
  const body = rows
    .map((r) => headers.map((h) => esc(typeof h.get === "function" ? h.get(r) : r[h.key])).join(","))
    .join("\n");
  return `${head}\n${body}`;
}

export function downloadFile(filename, text, mime = "text/csv") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
