/**
 * src/api/index.js
 * ================
 * Single place for every backend HTTP call.
 *
 * Base URL is http://localhost:8000 per the spec, overridable with the
 * VITE_API_BASE env var (this machine runs the backend on :8010).
 */
import axios from "axios";

export const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

const client = axios.create({
  baseURL: API_BASE,
  timeout: 60000, // cold-start inference + news fetch can be slow
  headers: { "Content-Type": "application/json" },
});

/** Turn any Axios error into a short, user-facing string. */
function toMessage(error) {
  if (error.response) {
    const { status, data } = error.response;
    if (data && data.detail) {
      if (typeof data.detail === "string") return data.detail;
      if (Array.isArray(data.detail) && data.detail[0]?.msg) return data.detail[0].msg;
    }
    return `Request failed (HTTP ${status}).`;
  }
  if (error.code === "ECONNABORTED") return "The request timed out. Try again.";
  return "Cannot reach the server. Is the backend running?";
}

/** POST /api/predict — trend + confidence + sentiment + 30d price history. */
export async function getPrediction(ticker) {
  try {
    const { data } = await client.post("/api/predict", { ticker });
    return data;
  } catch (err) {
    throw new Error(toMessage(err));
  }
}

/** GET /api/sentiment/{ticker} — aggregate score + per-headline breakdown. */
export async function getSentiment(ticker) {
  try {
    const { data } = await client.get(`/api/sentiment/${ticker}`);
    return data;
  } catch (err) {
    throw new Error(toMessage(err));
  }
}

/** GET /api/history — recent predictions from SQLite. */
export async function getHistory(limit = 50) {
  try {
    const { data } = await client.get("/api/history", { params: { limit } });
    return data;
  } catch (err) {
    throw new Error(toMessage(err));
  }
}
