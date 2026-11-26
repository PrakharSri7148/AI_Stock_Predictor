"""
ml/preprocess.py
================
Feature engineering + scaling + sequence building for the LSTM.

Pipeline
--------
1. `add_technical_indicators()` -- 10/50-day MAs, RSI(14), daily return %, volume change
2. `fit_scaler()` / `load_scaler()`  -- MinMaxScaler persisted to models/scaler.pkl
3. `build_sequences()`  -- turn the scaled feature matrix into (X, y) where each
   X sample is 60 consecutive days and y is 1 if the *next* day closed higher.
4. `build_inference_window()` -- same transform but for the most recent 60 days
   only (no label), used at prediction time.
"""

from __future__ import annotations

from pathlib import Path
from typing import Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.preprocessing import MinMaxScaler

from config import FEATURE_COLUMNS, SCALER_PATH, SEQUENCE_LENGTH


# --------------------------------------------------------------------------- #
# 1. Technical indicators
# --------------------------------------------------------------------------- #
def _rsi(close: pd.Series, window: int = 14) -> pd.Series:
    """Classic Wilder-style Relative Strength Index."""
    delta = close.diff()
    gain = delta.clip(lower=0.0)
    loss = -delta.clip(upper=0.0)

    avg_gain = gain.rolling(window=window, min_periods=window).mean()
    avg_loss = loss.rolling(window=window, min_periods=window).mean()

    rs = avg_gain / avg_loss.replace(0.0, np.nan)
    rsi = 100.0 - (100.0 / (1.0 + rs))
    return rsi.fillna(50.0)  # neutral RSI before enough data exists


def add_technical_indicators(df: pd.DataFrame) -> pd.DataFrame:
    """
    Given a DataFrame with at least Close & Volume columns, append:
        ma_10, ma_50, rsi_14, daily_return, volume_change
    and drop the warm-up rows that contain NaNs.
    """
    out = df.copy()

    out["ma_10"] = out["Close"].rolling(window=10).mean()
    out["ma_50"] = out["Close"].rolling(window=50).mean()
    out["rsi_14"] = _rsi(out["Close"], 14)
    out["daily_return"] = out["Close"].pct_change()
    out["volume_change"] = out["Volume"].pct_change()

    # First ~50 rows have NaN moving averages -- remove them.
    out = out.dropna().reset_index()
    return out


# --------------------------------------------------------------------------- #
# 2. Scaler persistence
# --------------------------------------------------------------------------- #
def fit_scaler(feature_frame: pd.DataFrame, path: Path = SCALER_PATH) -> MinMaxScaler:
    """Fit a MinMaxScaler on FEATURE_COLUMNS and save it to disk."""
    scaler = MinMaxScaler(feature_range=(0.0, 1.0))
    scaler.fit(feature_frame[FEATURE_COLUMNS].values)

    path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(scaler, path)
    return scaler


def load_scaler(path: Path = SCALER_PATH) -> MinMaxScaler:
    """Load the fitted scaler; raise a helpful error if training never ran."""
    if not Path(path).exists():
        raise FileNotFoundError(
            f"Scaler not found at {path}. Train the model first: `python -m ml.train`"
        )
    return joblib.load(path)


# --------------------------------------------------------------------------- #
# 3. Sequence construction (training)
# --------------------------------------------------------------------------- #
def build_sequences(
    feature_frame: pd.DataFrame,
    scaler: MinMaxScaler,
    seq_len: int = SEQUENCE_LENGTH,
) -> Tuple[np.ndarray, np.ndarray]:
    """
    Convert an indicator DataFrame into supervised LSTM tensors.

    Returns
    -------
    X : (n_samples, seq_len, n_features) float32
    y : (n_samples,) int   -- 1 if Close[t+1] > Close[t] else 0
    """
    scaled = scaler.transform(feature_frame[FEATURE_COLUMNS].values).astype("float32")
    close = feature_frame["Close"].values

    X, y = [], []
    # Stop at len-1 so that `close[i + 1]` (the label) always exists.
    for i in range(seq_len, len(scaled) - 1):
        X.append(scaled[i - seq_len : i])
        y.append(1 if close[i + 1] > close[i] else 0)

    return np.asarray(X, dtype="float32"), np.asarray(y, dtype="int32")


# --------------------------------------------------------------------------- #
# 4. Inference window (prediction)
# --------------------------------------------------------------------------- #
def build_inference_window(
    feature_frame: pd.DataFrame,
    scaler: MinMaxScaler,
    seq_len: int = SEQUENCE_LENGTH,
) -> np.ndarray:
    """
    Take the most recent `seq_len` rows and return a single batch of shape
    (1, seq_len, n_features) ready for `model.predict`.
    """
    if len(feature_frame) < seq_len:
        raise ValueError(
            f"Need at least {seq_len} rows after indicator warm-up, "
            f"got {len(feature_frame)}. Try a ticker with more history."
        )

    scaled = scaler.transform(feature_frame[FEATURE_COLUMNS].values).astype("float32")
    window = scaled[-seq_len:]
    return np.expand_dims(window, axis=0)
