/**
 * Sidebar.jsx
 * ===========
 * Desktop: fixed 240px left rail (panel bg) with icon nav, active link marked
 * by a blue left border + lighter background, user identity block + Settings
 * pinned to the bottom.
 * Mobile: the same routes collapse into a fixed bottom nav bar.
 */
import {
  Clock,
  LayoutDashboard,
  Newspaper,
  PieChart,
  Settings as SettingsIcon,
  Star,
  TrendingUp,
} from "lucide-react";
import { NavLink } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { cx } from "../../lib/utils";

export const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/predict", label: "Predict", icon: TrendingUp },
  { to: "/watchlist", label: "Watchlist", icon: Star },
  { to: "/portfolio", label: "Portfolio", icon: PieChart },
  { to: "/news", label: "News", icon: Newspaper },
  { to: "/history", label: "History", icon: Clock },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-5 py-5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-primary">
        <TrendingUp size={18} strokeWidth={2.5} />
      </span>
      <span className="text-[15px] font-bold tracking-tight">Sentinel</span>
    </div>
  );
}

function DesktopLink({ to, label, icon: Icon }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cx(
          "relative flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-150",
          isActive
            ? "bg-white/[0.06] text-white before:absolute before:left-0 before:top-1/2 before:h-5 before:w-[3px] before:-translate-y-1/2 before:rounded-r before:bg-primary before:content-['']"
            : "text-muted hover:bg-white/[0.03] hover:text-white"
        )
      }
    >
      <Icon size={18} />
      {label}
    </NavLink>
  );
}

export default function Sidebar() {
  const { user } = useAuth();

  return (
    <>
      {/* -------- Desktop rail -------- */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-hairline bg-panel md:flex">
        <Brand />

        <nav className="flex-1 space-y-1 px-3 py-2">
          {NAV_ITEMS.map((item) => (
            <DesktopLink key={item.to} {...item} />
          ))}
        </nav>

        <div className="border-t border-hairline p-3">
          <div className="mb-2 flex items-center gap-3 rounded-lg px-2 py-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/20 text-sm font-bold text-primary">
              {(user?.name || "U").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{user?.name || "Guest"}</div>
              <div className="truncate text-xs text-muted">{user?.email || "—"}</div>
            </div>
          </div>
          <DesktopLink to="/settings" label="Settings" icon={SettingsIcon} />
        </div>
      </aside>

      {/* -------- Mobile bottom nav -------- */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-hairline bg-panel/95 px-1 py-1.5 backdrop-blur-md md:hidden">
        {[...NAV_ITEMS, { to: "/settings", label: "Settings", icon: SettingsIcon }].map(
          ({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cx(
                  "flex flex-1 flex-col items-center gap-0.5 rounded-md py-1.5 text-[10px] font-medium transition-colors duration-150",
                  isActive ? "text-primary" : "text-muted"
                )
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          )
        )}
      </nav>
    </>
  );
}
