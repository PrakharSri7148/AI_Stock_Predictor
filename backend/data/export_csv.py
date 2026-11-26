"""
data/export_csv.py
==================
Save a local CSV copy of the OHLCV history that the app normally pulls live
from Yahoo Finance.

Usage (from the `backend/` directory):
    python -m data.export_csv --ticker AAPL
    python -m data.export_csv --ticker AAPL MSFT TSLA --period 5y

Files land in `backend/data/raw/<TICKER>.csv`.
"""

from __future__ import annotations

import argparse

from config import BASE_DIR, YEARS_OF_HISTORY
from data.fetch import fetch_price_history

RAW_DIR = BASE_DIR / "data" / "raw"


def export_csv(ticker: str, period: str = YEARS_OF_HISTORY):
    """Download OHLCV for `ticker` and write it to RAW_DIR/<TICKER>.csv."""
    df = fetch_price_history(ticker, period=period)
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    path = RAW_DIR / f"{ticker.upper().strip()}.csv"
    df.to_csv(path)
    print(f"[export] {len(df)} rows ({df.index.min().date()} -> {df.index.max().date()}) -> {path}")
    return path


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Export OHLCV history to CSV.")
    parser.add_argument("--ticker", nargs="+", default=["AAPL"], help="One or more tickers (default: AAPL)")
    parser.add_argument("--period", default=YEARS_OF_HISTORY, help="yfinance period string (default: 2y)")
    args = parser.parse_args()

    for t in args.ticker:
        export_csv(t, period=args.period)
