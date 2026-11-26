/**
 * Loader.jsx
 * ==========
 * `<Loader />`        — centred spinner with an optional label.
 * `<Skeleton />`      — a single shimmer block.
 * `<SkeletonCard />`  — card-shaped skeleton used by page loading states.
 */
import { cx } from "../../lib/utils";

export default function Loader({ label = "Loading…", className }) {
  return (
    <div className={cx("flex flex-col items-center justify-center gap-3 py-12", className)}>
      <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-white/10 border-t-primary" />
      {label && <span className="text-sm text-muted">{label}</span>}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx("skeleton rounded-md", className)} />;
}

export function SkeletonCard({ lines = 3, className }) {
  return (
    <div className={cx("card p-5", className)}>
      <Skeleton className="h-4 w-1/3" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className={cx("h-3", i % 2 ? "w-2/3" : "w-full")} />
        ))}
      </div>
    </div>
  );
}
