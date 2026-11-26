/**
 * context/AuthContext.jsx
 * =======================
 * Simulated auth — there is no real backend auth. The "user" is just
 * { name, email } persisted to localStorage. login()/signup() accept anything
 * non-empty and are resolved synchronously.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "sentinel.user";
const AuthContext = createContext(null);

function readUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);

  // Keep localStorage in sync with state.
  useEffect(() => {
    try {
      if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* private mode / storage disabled — ignore */
    }
  }, [user]);

  const login = useCallback(({ email, password }) => {
    if (!email || !password) throw new Error("Email and password are required.");
    // Derive a display name from the email local-part.
    const name = email.split("@")[0].replace(/[._-]+/g, " ");
    setUser({ name: name.replace(/\b\w/g, (c) => c.toUpperCase()), email });
  }, []);

  const signup = useCallback(({ name, email, password, confirm }) => {
    if (!name || !email || !password) throw new Error("All fields are required.");
    if (password.length < 6) throw new Error("Password must be at least 6 characters.");
    if (password !== confirm) throw new Error("Passwords do not match.");
    setUser({ name, email });
  }, []);

  const logout = useCallback(() => setUser(null), []);

  const updateProfile = useCallback(
    (patch) => setUser((u) => (u ? { ...u, ...patch } : u)),
    []
  );

  const value = useMemo(
    () => ({ user, isAuthed: !!user, login, signup, logout, updateProfile }),
    [user, login, signup, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
