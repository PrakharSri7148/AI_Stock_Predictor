/**
 * pages/Login.jsx
 * ===============
 * Centred auth card on a dark backdrop with a radial glow. Already-authed
 * users are bounced straight to the dashboard.
 */
import { TrendingUp } from "lucide-react";
import { Link, Navigate } from "react-router-dom";

import LoginForm from "../components/auth/LoginForm";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { isAuthed } = useAuth();
  if (isAuthed) return <Navigate to="/dashboard" replace />;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4">
      {/* radial glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-[120px]" />

      <div className="relative w-full max-w-sm page-enter">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-primary">
            <TrendingUp size={20} strokeWidth={2.5} />
          </span>
          <span className="text-lg font-bold tracking-tight">Sentinel</span>
        </Link>

        <div className="card p-6">
          <h1 className="text-xl font-bold">Welcome back</h1>
          <p className="mb-5 mt-1 text-sm text-muted">Log in to your terminal.</p>
          <LoginForm />
        </div>

        <p className="mt-4 text-center text-xs text-muted">
          Educational project — not financial advice.
        </p>
      </div>
    </div>
  );
}
