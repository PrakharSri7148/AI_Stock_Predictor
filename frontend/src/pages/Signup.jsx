/**
 * pages/Signup.jsx
 * ================
 * Mirror of Login with the SignupForm.
 */
import { TrendingUp } from "lucide-react";
import { Link, Navigate } from "react-router-dom";

import SignupForm from "../components/auth/SignupForm";
import { useAuth } from "../context/AuthContext";

export default function Signup() {
  const { isAuthed } = useAuth();
  if (isAuthed) return <Navigate to="/dashboard" replace />;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-10">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-up/20 blur-[120px]" />

      <div className="relative w-full max-w-sm page-enter">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-primary">
            <TrendingUp size={20} strokeWidth={2.5} />
          </span>
          <span className="text-lg font-bold tracking-tight">Sentinel</span>
        </Link>

        <div className="card p-6">
          <h1 className="text-xl font-bold">Create your account</h1>
          <p className="mb-5 mt-1 text-sm text-muted">Start predicting in seconds.</p>
          <SignupForm />
        </div>

        <p className="mt-4 text-center text-xs text-muted">
          Educational project — not financial advice.
        </p>
      </div>
    </div>
  );
}
