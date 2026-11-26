/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // ---- Design-system palette ----
        bg: "#0A0B0E", // main app background
        card: "#111318", // card background
        panel: "#1A1D27", // sidebar / panel background
        up: "#00C896", // green — bullish / Up
        down: "#FF4757", // red — bearish / Down
        primary: "#3B82F6", // blue — primary CTA
        neutral: "#F0B429", // yellow — neutral sentiment
        muted: "#8B95A1", // muted / secondary text
        hairline: "rgba(255,255,255,0.07)", // 1px card borders
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
      },
      transitionDuration: {
        150: "150ms",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "ticker-scroll": {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        "gradient-drift": {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "50%": { transform: "translate(4%, -3%) scale(1.08)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.3s ease both",
        "ticker-scroll": "ticker-scroll 40s linear infinite",
        "gradient-drift": "gradient-drift 18s ease-in-out infinite",
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
  plugins: [],
};
