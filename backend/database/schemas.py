"""
database/schemas.py
===================
Pydantic v2 models -- the request/response contract for the API.

FastAPI uses these for automatic validation, serialisation and OpenAPI docs.
"""

from __future__ import annotations

from datetime import datetime
from typing import List, Literal

from pydantic import BaseModel, Field, field_validator


# --------------------------------------------------------------------------- #
# Requests
# --------------------------------------------------------------------------- #
class PredictRequest(BaseModel):
    """Body of POST /api/predict."""

    ticker: str = Field(..., min_length=1, max_length=5, description="Stock symbol, e.g. AAPL")

    @field_validator("ticker")
    @classmethod
    def _normalise(cls, v: str) -> str:
        v = v.strip().upper()
        if not v.isalpha():
            raise ValueError("Ticker must contain letters only (A-Z).")
        return v


# --------------------------------------------------------------------------- #
# Responses
# --------------------------------------------------------------------------- #
class PricePoint(BaseModel):
    date: str
    close: float


class HeadlineSentiment(BaseModel):
    title: str
    score: float
    label: Literal["Positive", "Negative", "Neutral"]


class SentimentResponse(BaseModel):
    """Body of GET /api/sentiment/{ticker} and the `sentiment` block of /predict."""

    ticker: str
    score: float = Field(..., ge=-1.0, le=1.0)
    label: Literal["Positive", "Negative", "Neutral"]
    engine: str
    headlines: List[HeadlineSentiment]


class PredictResponse(BaseModel):
    """Body of POST /api/predict."""

    ticker: str
    trend: Literal["Up", "Down"]
    confidence: float = Field(..., ge=0.0, le=100.0)
    probability_up: float
    last_close: float
    price_history: List[PricePoint]
    sentiment: SentimentResponse


class HistoryItem(BaseModel):
    id: int
    ticker: str
    trend: str
    confidence: float
    sentiment_score: float
    sentiment_label: str
    timestamp: datetime


class HistoryResponse(BaseModel):
    count: int
    items: List[HistoryItem]
