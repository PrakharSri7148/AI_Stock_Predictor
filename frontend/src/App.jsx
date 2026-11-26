/**
 * src/App.jsx
 * ===========
 * Routing + auth gating.
 *
 *   Public : /  /login  /signup
 *   Private: everything else -> wrapped in <Layout/>, redirects to /login
 *            when not authenticated.
 */
import { Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/layout/Layout";
import { useAuth } from "./context/AuthContext";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import News from "./pages/News";
import Portfolio from "./pages/Portfolio";
import Predict from "./pages/Predict";
import Settings from "./pages/Settings";
import Signup from "./pages/Signup";
import Watchlist from "./pages/Watchlist";

/** Gate: render the private app shell, or bounce to /login. */
function Private({ children }) {
  const { isAuthed } = useAuth();
  if (!isAuthed) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <Routes>
      {/* public */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* private */}
      <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
      <Route path="/predict" element={<Private><Predict /></Private>} />
      <Route path="/watchlist" element={<Private><Watchlist /></Private>} />
      <Route path="/portfolio" element={<Private><Portfolio /></Private>} />
      <Route path="/news" element={<Private><News /></Private>} />
      <Route path="/history" element={<Private><History /></Private>} />
      <Route path="/settings" element={<Private><Settings /></Private>} />

      {/* fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
