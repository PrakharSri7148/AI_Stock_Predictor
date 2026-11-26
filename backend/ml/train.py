"""
ml/train.py
===========
Train the LSTM price-direction classifier.

Run it as a module from the `backend/` directory:

    python -m ml.train --ticker AAPL --epochs 50

What it does
------------
1. Fetch ~2 years of daily candles for the training ticker (yfinance).
2. Engineer technical indicators (ml/preprocess.add_technical_indicators).
3. Fit + persist a MinMaxScaler  -> models/scaler.pkl
4. Build 60-day sequences with a binary "up tomorrow?" label.
5. Chronological train/test split (no shuffling -- this is a time series).
6. Train a 2-layer LSTM with dropout + early stopping.
7. Print accuracy / precision / recall / F1 on the held-out test set.
8. Save the best model -> models/saved_model/  (Keras SavedModel format).
"""

from __future__ import annotations

import argparse

import numpy as np
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    precision_score,
    recall_score,
)

from config import MODEL_DIR, MODEL_PATH, SCALER_PATH, SEQUENCE_LENGTH, YEARS_OF_HISTORY
from data.fetch import fetch_price_history
from ml.preprocess import add_technical_indicators, build_sequences, fit_scaler


def build_model(n_features: int):
    """
    Architecture (per the project spec):

        LSTM(128, return_sequences=True) + Dropout(0.2)
        LSTM(64,  return_sequences=False) + Dropout(0.2)
        Dense(32, relu)
        Dense(1,  sigmoid)          -> P(price goes up tomorrow)

    Compiled with Adam + binary cross-entropy.
    """
    # Imported here (not at module top) so that simply importing this file
    # doesn't pay the multi-second TensorFlow import cost.
    from tensorflow.keras.layers import LSTM, Dense, Dropout, Input
    from tensorflow.keras.models import Sequential

    model = Sequential(
        [
            Input(shape=(SEQUENCE_LENGTH, n_features)),
            LSTM(128, return_sequences=True),
            Dropout(0.2),
            LSTM(64, return_sequences=False),
            Dropout(0.2),
            Dense(32, activation="relu"),
            Dense(1, activation="sigmoid"),
        ]
    )
    model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
    return model


def train(ticker: str = "AAPL", epochs: int = 50, batch_size: int = 32, test_frac: float = 0.2):
    from tensorflow.keras.callbacks import EarlyStopping

    print(f"[train] Fetching {YEARS_OF_HISTORY} of history for {ticker} ...")
    raw = fetch_price_history(ticker, period=YEARS_OF_HISTORY)
    features = add_technical_indicators(raw)
    print(f"[train] {len(features)} rows after indicator warm-up.")

    # Fit the scaler ONLY on the training portion to avoid look-ahead bias,
    # then persist it for inference.
    split_idx = int(len(features) * (1.0 - test_frac))
    scaler = fit_scaler(features.iloc[:split_idx])
    print(f"[train] Scaler saved -> {SCALER_PATH}")

    X, y = build_sequences(features, scaler)
    print(f"[train] Sequences: X={X.shape}, y={y.shape}, positive rate={y.mean():.3f}")

    # Chronological split: earliest samples train, latest samples test.
    seq_split = int(len(X) * (1.0 - test_frac))
    X_train, X_test = X[:seq_split], X[seq_split:]
    y_train, y_test = y[:seq_split], y[seq_split:]

    model = build_model(n_features=X.shape[2])
    model.summary()

    early = EarlyStopping(
        monitor="val_loss", patience=5, restore_best_weights=True, verbose=1
    )
    model.fit(
        X_train,
        y_train,
        validation_split=0.15,
        epochs=epochs,
        batch_size=batch_size,
        callbacks=[early],
        verbose=2,
    )

    # ---- Evaluation ----
    probs = model.predict(X_test, verbose=0).ravel()
    preds = (probs >= 0.5).astype(int)

    print("\n===== Test-set metrics =====")
    print(f"Accuracy : {accuracy_score(y_test, preds):.4f}")
    print(f"Precision: {precision_score(y_test, preds, zero_division=0):.4f}")
    print(f"Recall   : {recall_score(y_test, preds, zero_division=0):.4f}")
    print(f"F1       : {f1_score(y_test, preds, zero_division=0):.4f}")

    # ---- Persist ----
    # Keras 3 (bundled with TF 2.16) saves a directory only for the ".keras"
    # zip format; the classic single-file HDF5 format is written when the path
    # ends in ".h5" and is what ml/predict.py loads back.
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    model.save(MODEL_PATH)
    print(f"\n[train] Model saved -> {MODEL_PATH}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train the LSTM stock-trend model.")
    parser.add_argument("--ticker", default="AAPL", help="Ticker to train on (default: AAPL)")
    parser.add_argument("--epochs", type=int, default=50)
    parser.add_argument("--batch-size", type=int, default=32)
    args = parser.parse_args()

    train(ticker=args.ticker, epochs=args.epochs, batch_size=args.batch_size)
