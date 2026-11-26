/**
 * pages/Settings.jsx
 * ==================
 * Profile (name/email -> AuthContext), cosmetic Preferences (localStorage),
 * and a static About card.
 */
import { Check } from "lucide-react";
import { useState } from "react";

import { useAuth } from "../context/AuthContext";
import { cx, useLocalStorage } from "../lib/utils";

function Toggle({ checked, onChange, label, hint }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {hint && <div className="text-xs text-muted">{hint}</div>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={cx(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150",
          checked ? "bg-primary" : "bg-white/10"
        )}
        aria-pressed={checked}
      >
        <span
          className={cx(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform duration-150",
            checked ? "translate-x-[22px]" : "translate-x-0.5"
          )}
        />
      </button>
    </div>
  );
}

export default function Settings() {
  const { user, updateProfile } = useAuth();
  const [profile, setProfile] = useState({ name: user?.name || "", email: user?.email || "" });
  const [saved, setSaved] = useState(false);

  const [prefs, setPrefs] = useLocalStorage("sentinel.prefs", {
    confidenceFormat: "percent", // "percent" | "decimal"
    defaultTicker: "AAPL",
    animations: true,
  });

  function saveProfile(e) {
    e.preventDefault();
    updateProfile(profile);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <div className="max-w-2xl space-y-4">
      {/* Profile */}
      <form onSubmit={saveProfile} className="card p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted">Profile</h2>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">Name</span>
            <input
              className="input"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">Email</span>
            <input
              type="email"
              className="input"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
            />
          </label>
        </div>
        <button className="btn-primary mt-4">
          {saved ? (
            <>
              <Check size={16} /> Saved
            </>
          ) : (
            "Save Changes"
          )}
        </button>
      </form>

      {/* Preferences */}
      <div className="card p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted">Preferences</h2>
        <div className="mt-2 divide-y divide-hairline">
          <Toggle
            label="Show confidence as %"
            hint={prefs.confidenceFormat === "percent" ? "Currently: 63%" : "Currently: 0.63"}
            checked={prefs.confidenceFormat === "percent"}
            onChange={(v) =>
              setPrefs({ ...prefs, confidenceFormat: v ? "percent" : "decimal" })
            }
          />
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <div className="text-sm font-medium">Default ticker on load</div>
              <div className="text-xs text-muted">Pre-fills the Predict search.</div>
            </div>
            <input
              className="input max-w-[120px] uppercase"
              maxLength={5}
              value={prefs.defaultTicker}
              onChange={(e) =>
                setPrefs({ ...prefs, defaultTicker: e.target.value.toUpperCase() })
              }
            />
          </div>
          <Toggle
            label="Enable animations"
            hint="Page transitions and hover effects."
            checked={prefs.animations}
            onChange={(v) => setPrefs({ ...prefs, animations: v })}
          />
        </div>
      </div>

      {/* About */}
      <div className="card p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted">About</h2>
        <dl className="mt-3 divide-y divide-hairline text-sm">
          {[
            ["Project", "Sentinel — AI Stock Trend Predictor"],
            ["Tech stack", "FastAPI · React · LSTM (TensorFlow) · FinBERT"],
            ["College", "— (add your institution)"],
            ["Team", "— (add team members)"],
            ["Academic year", "2025–26"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
