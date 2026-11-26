1"""
ml/predict.py
=============
Load the trained LSTM + scaler and run inference for a single ticker.

`run_prediction("AAPL")` returns:

    {
        "ticker": "AAPL",
        "trend": "Up",              # or "Down"
        "confidence": 63.4,         # percent, always >= 50
        "probability_up": 0.634,    # raw sigmoid output
        "last_close": 189.32,
        "price_history": [          # last 30 (date, close) points for the chart
            {"date": "2026-08-01", "close": 185.1},
            ...
        ],
    }

The model + scaler are cached in module globals so repeated API calls don't
re-read them from disk.
"""

from __future__ import annotations

from typing import Optional

import numpy as np

from config import MODEL_PATH, SEQUENCE_LENGTH
from data.fetch import fetch_price_history
from ml.preprocess import add_technical_indicators, build_inference_window, load_scaler

# ---- lazy singletons ----
_model = None
_scaler = None


class ModelNotTrainedError(RuntimeError):
    """Raised when someone calls /api/predict before running ml/train.py."""


def _load_artifacts():
    """Load model + scaler once; raise a friendly error if training never ran."""
    global _model, _scaler

    if _model is None:
        if not MODEL_PATH.exists():
            raise ModelNotTrainedError(
                "No trained model found. Run `python -m ml.train` first."
            )
        # Imported lazily to keep the FastAPI startup fast.
        from tensorflow.keras.models import load_model

        _model = load_model(MODEL_PATH)

    if _scaler is None:
        _scaler = load_scaler()  # raises FileNotFoundError with guidance

    return _model, _scaler


def run_prediction(ticker: str, history_days: int = 30) -> dict:
    """
    Fetch the most recent data for `ticker`, engineer features, and predict
    tomorrow's price direction.
    """
    ticker = ticker.upper().strip()
    model, scaler = _load_artifacts()

    # Pull ~6 months so the 50-day MA warm-up still leaves us >= 60 clean rows.
    raw = fetch_price_history(ticker, period="6mo")
    features = add_technical_indicators(raw)

    window = build_inference_window(features, scaler, seq_len=SEQUENCE_LENGTH)
    prob_up = float(model.predict(window, verbose=0).ravel()[0])

    trend = "Up" if prob_up >= 0.5 else "Down"
    # Confidence = distance from the 0.5 decision boundary, rescaled to 50-100%.
    confidence = round((prob_up if trend == "Up" else 1.0 - prob_up) * 100.0, 2)

    tail = features.tail(history_days)
    price_history = [
        {"date": str(row["Date"])[:10], "close": round(float(row["Close"]), 2)}
        for _, row in tail.iterrows()
    ]

    return {
        "ticker": ticker,
        "trend": trend,
        "confidence": confidence,
        "probability_up": round(prob_up, 4),
        "last_close": round(float(features.iloc[-1]["Close"]), 2),
        "price_history": price_history,
    }
