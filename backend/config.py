"""
Central configuration.

Reads values from environment variables (loaded from a local `.env` file via
python-dotenv) and exposes them as plain module-level constants so the rest of
the codebase never has to touch os.environ directly.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

# Load .env sitting next to this file (if present). Real environment variables
# always win over the file, which is what you want in production/CI.
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

# ---- External data ----
NEWSAPI_KEY = os.getenv("NEWSAPI_KEY", "").strip()
NEWS_LIMIT = int(os.getenv("NEWS_LIMIT", "20"))

# ---- Sentiment ----
# "finbert" or "vader". FinBERT gracefully degrades to VADER at runtime.
SENTIMENT_ENGINE = os.getenv("SENTIMENT_ENGINE", "finbert").lower().strip()

# ---- Database ----
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./database/predictions.db")

# ---- Model / training hyper-parameters ----
SEQUENCE_LENGTH = 60          # days of history fed into the LSTM per sample
YEARS_OF_HISTORY = "2y"       # yfinance period string for training data
FEATURE_COLUMNS = [
    "Close",
    "ma_10",
    "ma_50",
    "rsi_14",
    "daily_return",
    "volume_change",
]

# ---- Filesystem locations ----
MODEL_DIR = BASE_DIR / "models" / "saved_model"          # holds the model file
MODEL_PATH = MODEL_DIR / "lstm_model.h5"                 # trained Keras LSTM (HDF5)
SCALER_PATH = BASE_DIR / "models" / "scaler.pkl"         # fitted MinMaxScaler

# ---- CORS ----
# Vite's default dev port, plus the next few it falls back to when 5173 is
# already taken by another project on the same machine.
FRONTEND_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:5175",
    "http://127.0.0.1:5175",
]
