/**
 * pages/Landing.jsx
 * =================
 * Public marketing page. No auth required. Hero + feature cards + decorative
 * scrolling ticker tape + footer.
 */
import { Brain, Newspaper, Radio, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";

import { fakeChange, fakePrice } from "../lib/utils";

const FEATURES = [
  {
    icon: Brain,
    title: "LSTM Model",
    body: "A two-layer recurrent network trained on two years of daily OHLCV plus technical indicators.",
  },
  {
    icon: Newspaper,
    title: "Sentiment Analysis",
    body: "FinBERT scores every recent headline and distils it into one bullish-to-bearish reading.",
  },
  {
    icon: Radio,
    title: "Live News Feed",
    body: "Pull the latest market headlines for any ticker and see how the tone is shifting in real time.",
  },
];

const TAPE = ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN", "GOOGL", "META", "AMD", "NFLX", "INTC"];

function TickerTape() {
  const row = [...TAPE, ...TAPE]; // duplicated for a seamless loop
  return (
    <div className="relative overflow-hidden border-y border-hairline bg-card/60 py-3">
      <div className="flex w-max animate-ticker-scroll gap-8 pr-8">
        {row.map((t, i) => {
          const chg = fakeChange(t);
          const up = chg >= 0;
          return (
            <span key={`${t}-${i}`} className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-white">{t}</span>
              <span className="text-muted">${fakePrice(t).toFixed(2)}</span>
              <span
                className={`rounded px-1.5 py-0.5 text-xs font-semibold ${
                  up ? "bg-up/15 text-up" : "bg-down/15 text-down"
                }`}
              >
                {up ? "+" : ""}
                {chg.toFixed(2)}%
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      {/* animated gradient background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[600px] w-[600px] animate-gradient-drift rounded-full bg-primary/20 blur-[140px]" />
        <div className="absolute -right-40 top-20 h-[520px] w-[520px] animate-gradient-drift rounded-full bg-up/15 blur-[140px] [animation-delay:-6s]" />
        <div className="absolute bottom-0 left-1/3 h-[480px] w-[480px] animate-gradient-drift rounded-full bg-primary/10 blur-[150px] [animation-delay:-12s]" />
      </div>

      {/* navbar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-primary">
            <TrendingUp size={18} strokeWidth={2.5} />
          </span>
          <span className="text-[15px] font-bold tracking-tight">Sentinel</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/login" className="btn-ghost">
            Login
          </Link>
          <Link to="/signup" className="btn-primary">
            Sign Up
          </Link>
        </div>
      </header>

      {/* hero */}
      <section className="mx-auto max-w-3xl px-5 pb-16 pt-16 text-center sm:pt-24">
        <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
          Predict the Market.
          <br />
          <span className="bg-gradient-to-r from-up to-primary bg-clip-text text-transparent">
            Before It Moves.
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-muted sm:text-lg">
          LSTM-powered stock trend prediction with real-time sentiment analysis.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/signup" className="btn-primary w-full sm:w-auto">
            Get Started Free
          </Link>
          <a href="#how" className="btn-ghost w-full sm:w-auto">
            See How It Works
          </a>
        </div>
      </section>

      {/* feature cards */}
      <section id="how" className="mx-auto max-w-6xl px-5 pb-16">
        <div className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="card p-6 transition-transform duration-150 hover:-translate-y-1"
            >
              <span className="grid h-11 w-11 place-items-center rounded-lg bg-primary/15 text-primary">
                <Icon size={22} />
              </span>
              <h3 className="mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* decorative ticker tape */}
      <TickerTape />

      {/* footer */}
      <footer className="mx-auto max-w-6xl px-5 py-10 text-center text-xs text-muted">
        Educational project — not financial advice.
      </footer>
    </div>
  );
}
