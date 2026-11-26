"""
routes/sentiment.py
===================
GET /api/sentiment/{ticker}  -- headline sentiment only.

Also exposes `get_ticker_sentiment()` which the /api/predict route reuses so the
two endpoints stay perfectly consistent.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from data.fetch import fetch_news_headlines
from database.schemas import SentimentResponse
from ml.sentiment import score_headlines

router = APIRouter(prefix="/api", tags=["sentiment"])


def get_ticker_sentiment(ticker: str) -> SentimentResponse:
    """Fetch headlines for `ticker` and return a scored SentimentResponse."""
    ticker = ticker.strip().upper()

    news_df = fetch_news_headlines(ticker)
    titles = news_df["title"].tolist() if not news_df.empty else []

    result = score_headlines(titles)
    return SentimentResponse(
        ticker=ticker,
        score=result["score"],
        label=result["label"],
        engine=result["engine"],
        headlines=result["headlines"],
    )


@router.get("/sentiment/{ticker}", response_model=SentimentResponse)
def sentiment_endpoint(ticker: str) -> SentimentResponse:
    # Basic validation mirroring the Pydantic rules used on /predict.
    ticker = ticker.strip().upper()
    if not (1 <= len(ticker) <= 5) or not ticker.isalpha():
        raise HTTPException(status_code=422, detail="Ticker must be 1-5 letters (A-Z).")

    try:
        return get_ticker_sentiment(ticker)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Sentiment lookup failed: {exc}") from exc
