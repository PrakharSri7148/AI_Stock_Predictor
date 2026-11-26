import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite dev server runs on http://localhost:5173 (the origin the FastAPI
// backend whitelists for CORS).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
