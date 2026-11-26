"""
database/db.py
==============
SQLAlchemy engine/session setup + the single `Prediction` ORM model.

The SQLite file lives at backend/database/predictions.db (see DATABASE_URL in
config.py). `init_db()` is called once on FastAPI startup to create tables.
"""

from __future__ import annotations

import datetime as dt

from sqlalchemy import Column, DateTime, Float, Integer, String, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from config import DATABASE_URL

# `check_same_thread=False` is required because FastAPI serves requests from a
# threadpool and SQLite otherwise refuses cross-thread connections.
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {},
)

SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)
Base = declarative_base()


class Prediction(Base):
    """One row per call to POST /api/predict."""

    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    ticker = Column(String(5), nullable=False, index=True)
    trend = Column(String(8), nullable=False)          # "Up" / "Down"
    confidence = Column(Float, nullable=False)          # percent 50-100
    sentiment_score = Column(Float, nullable=False)     # -1 .. 1
    sentiment_label = Column(String(16), nullable=False)
    timestamp = Column(DateTime, default=dt.datetime.utcnow, nullable=False, index=True)

    def as_dict(self) -> dict:
        """Serialise to a plain dict for JSON responses."""
        return {
            "id": self.id,
            "ticker": self.ticker,
            "trend": self.trend,
            "confidence": self.confidence,
            "sentiment_score": self.sentiment_score,
            "sentiment_label": self.sentiment_label,
            "timestamp": self.timestamp.isoformat() + "Z",
        }


def init_db() -> None:
    """Create all tables if they don't exist yet."""
    Base.metadata.create_all(bind=engine)


def get_db():
    """
    FastAPI dependency: yields a session and guarantees it's closed even if the
    request handler raises.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
