/**
 * SignupForm.jsx
 * ==============
 * Name + email + password + confirm. On success -> AuthContext.signup()
 * -> redirect to /dashboard.
 */
import { Loader2, Lock, Mail, User } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

export default function SignupForm() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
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
      signup(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const field = (k, { type = "text", placeholder, icon: Icon }) => (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted capitalize">
        {k === "confirm" ? "Confirm password" : k}
      </span>
      <div className="relative">
        <Icon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type={type}
          required
          value={form[k]}
          onChange={set(k)}
          placeholder={placeholder}
          className="input pl-9"
        />
      </div>
    </label>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg border border-down/40 bg-down/10 px-3 py-2 text-sm text-down">
          {error}
        </div>
      )}

      {field("name", { placeholder: "Ada Lovelace", icon: User })}
      {field("email", { type: "email", placeholder: "you@example.com", icon: Mail })}
      {field("password", { type: "password", placeholder: "At least 6 characters", icon: Lock })}
      {field("confirm", { type: "password", placeholder: "Repeat password", icon: Lock })}

      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy && <Loader2 size={16} className="animate-spin" />}
        Create Account
      </button>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Login
        </Link>
      </p>
    </form>
  );
}
