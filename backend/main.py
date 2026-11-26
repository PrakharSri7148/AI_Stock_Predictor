"""
main.py
=======
FastAPI application entry point.

Run from the `backend/` directory:

    uvicorn main:app --reload --port 8000

Interactive API docs are then at http://localhost:8000/docs
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import FRONTEND_ORIGINS
from database.db import init_db
from routes import history, predict, sentiment

app = FastAPI(
    title="AI Stock Trend Predictor",
    version="1.0.0",
    description="LSTM price-direction prediction + FinBERT/VADER news sentiment.",
)

# ---- CORS: allow the Vite dev server to call us from the browser ----
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Routers ----
app.include_router(predict.router)
app.include_router(sentiment.router)
app.include_router(history.router)


@app.on_event("startup")
def _startup() -> None:
    """Create the SQLite tables before the first request is served."""
    init_db()


@app.get("/", tags=["health"])
def health() -> dict:
    """Simple liveness probe."""
    return {"status": "ok", "service": "stock-trend-predictor"}
