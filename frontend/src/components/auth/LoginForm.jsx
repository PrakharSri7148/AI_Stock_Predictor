/**
 * LoginForm.jsx
 * =============
 * Email + password. On success -> AuthContext.login() -> redirect to /dashboard.
 */
import { Loader2, Lock, Mail } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

export default function LoginForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function set(k) {
    return (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  }

  function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      login(form); // synchronous simulate
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg border border-down/40 bg-down/10 px-3 py-2 text-sm text-down">
          {error}
        </div>
      )}

      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Email</span>
        <div className="relative">
          <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="email"
            required
            value={form.email}
            onChange={set("email")}
            placeholder="you@example.com"
            className="input pl-9"
          />
        </div>
      </label>

      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Password</span>
        <div className="relative">
          <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="password"
            required
            value={form.password}
            onChange={set("password")}
            placeholder="••••••••"
            className="input pl-9"
          />
        </div>
      </label>

      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy && <Loader2 size={16} className="animate-spin" />}
        Login
      </button>

      <p className="text-center text-sm text-muted">
        No account?{" "}
        <Link to="/signup" className="font-semibold text-primary hover:underline">
          Sign up
        </Link>
      </p>
    </form>
  );
}
