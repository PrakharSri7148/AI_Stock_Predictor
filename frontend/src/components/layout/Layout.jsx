/**
 * Layout.jsx
 * ==========
 * Chrome for every authenticated page: <Sidebar/> + <TopBar/> + <main>.
 * The page title is derived from the current route. A `key` on <main> keyed to
 * the pathname retriggers the fade-in on every route change.
 */
import { useLocation } from "react-router-dom";

import Sidebar, { NAV_ITEMS } from "./Sidebar";
import TopBar from "./TopBar";

const TITLES = {
  ...Object.fromEntries(NAV_ITEMS.map((n) => [n.to, n.label])),
  "/settings": "Settings",
};

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const title = TITLES[pathname] || "Sentinel";

  return (
    <div className="min-h-screen bg-bg">
      <Sidebar />
      <TopBar title={title} />

      <main
        key={pathname}
        className="page-enter min-h-screen px-4 pb-24 pt-[76px] md:ml-60 md:px-6 md:pb-8"
      >
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
