/**
 * TopBar.jsx
 * ==========
 * Fixed 60px top bar: dynamic page title (left), global ticker search (centre),
 * notification bell with a badge + user-avatar dropdown (right).
 *
 * The search submits to /predict?ticker=… which the Predict page reads.
 */
import { Bell, LogOut, Search, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

export default function TopBar({ title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function onClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function onSearch(e) {
    e.preventDefault();
    const t = q.trim().toUpperCase();
    if (!/^[A-Z]{1,5}$/.test(t)) return;
    navigate(`/predict?ticker=${t}`);
    setQ("");
  }

  return (
    <header className="fixed inset-x-0 top-0 z-20 flex h-[60px] items-center gap-4 border-b border-hairline bg-bg/80 px-4 backdrop-blur-md md:left-60">
      <h1 className="shrink-0 text-sm font-semibold text-white sm:text-base">{title}</h1>

      <form onSubmit={onSearch} className="relative mx-auto hidden w-full max-w-md sm:block">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search ticker, news…"
          className="input pl-9"
        />
      </form>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          className="relative grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-white/[0.06] hover:text-white"
          aria-label="Notifications"
        >
          <Bell size={18} />
          <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-down px-1 text-[10px] font-bold text-white">
            3
          </span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="grid h-9 w-9 place-items-center rounded-full bg-primary/20 text-sm font-bold text-primary transition-transform duration-150 hover:scale-105"
          >
            {(user?.name || "U").slice(0, 1).toUpperCase()}
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 animate-fade-in overflow-hidden rounded-lg border border-hairline bg-panel shadow-xl">
              <div className="border-b border-hairline px-3 py-2.5">
                <div className="truncate text-sm font-semibold">{user?.name}</div>
                <div className="truncate text-xs text-muted">{user?.email}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/settings");
                }}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-muted transition-colors duration-150 hover:bg-white/[0.04] hover:text-white"
              >
                <User size={15} /> Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                  navigate("/login");
                }}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-down transition-colors duration-150 hover:bg-down/10"
              >
                <LogOut size={15} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
