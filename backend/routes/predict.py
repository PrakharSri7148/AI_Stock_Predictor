"""
routes/predict.py
=================
POST /api/predict  -- the main endpoint.

Flow:
  1. Validate the ticker (Pydantic PredictRequest).
  2. Run the LSTM inference (ml/predict.run_prediction).
  3. Score recent news headlines (routes/sentiment.get_ticker_sentiment).
  4. Persist the prediction row to SQLite.
  5. Return prediction + sentiment + 30-day price history.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.db import Prediction, get_db
from database.schemas import PredictRequest, PredictResponse
from ml.predict import ModelNotTrainedError, run_prediction
from routes.sentiment import get_ticker_sentiment

router = APIRouter(prefix="/api", tags=["predict"])


@router.post("/predict", response_model=PredictResponse)
def predict_endpoint(payload: PredictRequest, db: Session = Depends(get_db)) -> PredictResponse:
    ticker = payload.ticker  # already normalised/validated by the schema

    # ---- 1. Price-direction prediction ----
    try:
        pred = run_prediction(ticker)
    except ModelNotTrainedError as exc:
        # 503: the service is up but the model artifact is missing.
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        # Invalid ticker / not enough history.
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001 -- yfinance / TF runtime failures
        raise HTTPException(status_code=502, detail=f"Prediction failed: {exc}") from exc

    # ---- 2. Sentiment (never fatal -- degrade to neutral on failure) ----
    try:
        sentiment = get_ticker_sentiment(ticker)
    except Exception as exc:  # noqa: BLE001
        print(f"[predict] sentiment failed for {ticker}: {exc!r}")
        from database.schemas import SentimentResponse

        sentiment = SentimentResponse(
            ticker=ticker, score=0.0, label="Neutral", engine="none", headlines=[]
        )

    # ---- 3. Persist ----
    row = Prediction(
        ticker=ticker,
        trend=pred["trend"],
        confidence=pred["confidence"],
        sentiment_score=sentiment.score,
        sentiment_label=sentiment.label,
    )
    db.add(row)
    db.commit()

    # ---- 4. Respond ----
    return PredictResponse(
        ticker=ticker,
        trend=pred["trend"],
        confidence=pred["confidence"],
        probability_up=pred["probability_up"],
        last_close=pred["last_close"],
        price_history=pred["price_history"],
        sentiment=sentiment,
    )
