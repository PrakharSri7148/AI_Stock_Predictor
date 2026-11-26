"""
ml/sentiment.py
===============
Headline sentiment scoring.

Primary engine  : FinBERT (ProsusAI/finbert) via HuggingFace transformers.
Fallback engine : VADER (vaderSentiment) -- pure Python, no downloads.

`score_headlines()` is the only function the API layer calls. It always returns
a dict shaped like:

    {
        "score": 0.23,                 # average compound in [-1, 1]
        "label": "Positive",           # Positive / Negative / Neutral
        "engine": "finbert",           # which engine actually ran
        "headlines": [                  # per-headline breakdown for the UI
            {"title": "...", "score": 0.8, "label": "Positive"},
            ...
        ],
    }
"""

from __future__ import annotations

from functools import lru_cache
from typing import List

from config import SENTIMENT_ENGINE

# Thresholds shared by both engines (VADER's conventional cut-offs).
_POS_THRESHOLD = 0.05
_NEG_THRESHOLD = -0.05


def _classify(score: float) -> str:
    """Map a compound score in [-1, 1] to a human label."""
    if score > _POS_THRESHOLD:
        return "Positive"
    if score < _NEG_THRESHOLD:
        return "Negative"
    return "Neutral"


# --------------------------------------------------------------------------- #
# VADER
# --------------------------------------------------------------------------- #
@lru_cache(maxsize=1)
def _get_vader():
    """Lazily build a single VADER analyzer (cheap, but cache it anyway)."""
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

    return SentimentIntensityAnalyzer()


def _score_with_vader(titles: List[str]) -> List[float]:
    analyzer = _get_vader()
    return [analyzer.polarity_scores(t)["compound"] for t in titles]


# --------------------------------------------------------------------------- #
# FinBERT
# --------------------------------------------------------------------------- #
@lru_cache(maxsize=1)
def _get_finbert():
    """
    Build the FinBERT pipeline once and memoise it.

    Downloads ~400MB on first call. Any failure here raises, and the caller
    falls back to VADER.
    """
    from transformers import pipeline

    return pipeline(
        task="text-classification",
        model="ProsusAI/finbert",
        framework="pt",  # force the PyTorch path (avoids the Keras-3 / TF import clash)
        top_k=None,  # return the full probability distribution
    )


def _score_with_finbert(titles: List[str]) -> List[float]:
    """
    Convert FinBERT's {positive, negative, neutral} probabilities into a single
    signed score:  P(positive) - P(negative)   -> already lives in [-1, 1].
    """
    clf = _get_finbert()
    raw = clf(titles, truncation=True, max_length=128)

    scores: List[float] = []
    for dist in raw:
        probs = {d["label"].lower(): d["score"] for d in dist}
        scores.append(probs.get("positive", 0.0) - probs.get("negative", 0.0))
    return scores


# --------------------------------------------------------------------------- #
# Public entry point
# --------------------------------------------------------------------------- #
def score_headlines(headlines: List[str]) -> dict:
    """
    Score a list of headline strings and aggregate to one sentiment reading.

    Empty input -> neutral zero score (so the endpoint never crashes on a
    ticker with no news coverage).
    """
    titles = [h.strip() for h in headlines if h and h.strip()]
    if not titles:
        return {"score": 0.0, "label": "Neutral", "engine": "none", "headlines": []}

    engine = SENTIMENT_ENGINE
    try:
        per_headline = (
            _score_with_finbert(titles)
            if engine == "finbert"
            else _score_with_vader(titles)
        )
    except Exception as exc:  # noqa: BLE001 -- FinBERT download/runtime failure
        print(f"[sentiment] '{engine}' engine failed ({exc!r}); falling back to VADER.")
        engine = "vader"
        per_headline = _score_with_vader(titles)

    avg = float(sum(per_headline) / len(per_headline))

    return {
        "score": round(avg, 4),
        "label": _classify(avg),
        "engine": engine,
        "headlines": [
            {"title": t, "score": round(s, 4), "label": _classify(s)}
            for t, s in zip(titles, per_headline)
        ],
    }
