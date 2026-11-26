"""
data/fetch.py
=============
All *external* data acquisition lives here:

  * `fetch_price_history()` -- daily OHLCV candles from Yahoo Finance (yfinance)
  * `fetch_news_headlines()` -- recent headlines from NewsAPI, with an automatic
    fallback to scraping Google News RSS when no API key is configured.

Both helpers return plain pandas DataFrames so the ML layer never has to know
where the data came from.
"""

from __future__ import annotations

import datetime as dt
from typing import List

import pandas as pd
import requests
import yfinance as yf
from bs4 import BeautifulSoup

from config import NEWSAPI_KEY, NEWS_LIMIT


# --------------------------------------------------------------------------- #
# Stock prices
# --------------------------------------------------------------------------- #
def fetch_price_history(ticker: str, period: str = "2y", interval: str = "1d") -> pd.DataFrame:
    """
    Download OHLCV history for `ticker`.

    Parameters
    ----------
    ticker   : e.g. "AAPL"
    period   : yfinance period string ("2y", "6mo", "60d", ...)
    interval : candle size ("1d" daily)

    Returns
    -------
    DataFrame indexed by date with columns:
        Open, High, Low, Close, Volume

    Raises
    ------
    ValueError if Yahoo returns nothing (usually an invalid ticker).
    """
    ticker = ticker.upper().strip()

    # auto_adjust=True -> Close is split/dividend adjusted, which is what we want
    # for modelling price *trend*.
    df = yf.download(
        tickers=ticker,
        period=period,
        interval=interval,
        auto_adjust=True,
        progress=False,
    )

    if df is None or df.empty:
        raise ValueError(f"No price data returned for ticker '{ticker}'. Is it valid?")

    # yfinance sometimes returns a MultiIndex ("Close", "AAPL"); flatten it.
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)

    df = df[["Open", "High", "Low", "Close", "Volume"]].dropna()
    df.index.name = "Date"
    return df


# --------------------------------------------------------------------------- #
# News headlines
# --------------------------------------------------------------------------- #
def fetch_news_headlines(ticker: str, limit: int = NEWS_LIMIT) -> pd.DataFrame:
    """
    Return up to `limit` recent headlines for `ticker`.

    Strategy:
      1. If NEWSAPI_KEY is set -> use NewsAPI's /v2/everything endpoint.
      2. Otherwise (or on failure) -> scrape Google News RSS.

    Returns
    -------
    DataFrame with columns: title, source, published_at, url
    (may be empty if every source fails -- callers must handle that).
    """
    ticker = ticker.upper().strip()

    if NEWSAPI_KEY:
        try:
            return _fetch_from_newsapi(ticker, limit)
        except Exception as exc:  # noqa: BLE001 -- fall back on any error
            print(f"[news] NewsAPI failed ({exc!r}); falling back to Google News scrape.")

    try:
        return _fetch_from_google_news(ticker, limit)
    except Exception as exc:  # noqa: BLE001
        print(f"[news] Google News scrape failed ({exc!r}); returning empty headline set.")
        return pd.DataFrame(columns=["title", "source", "published_at", "url"])


def _fetch_from_newsapi(ticker: str, limit: int) -> pd.DataFrame:
    """Query NewsAPI /v2/everything for the last 14 days of English articles."""
    since = (dt.datetime.utcnow() - dt.timedelta(days=14)).strftime("%Y-%m-%d")
    resp = requests.get(
        "https://newsapi.org/v2/everything",
        params={
            "q": ticker,
            "from": since,
            "language": "en",
            "sortBy": "publishedAt",
            "pageSize": limit,
            "apiKey": NEWSAPI_KEY,
        },
        timeout=15,
    )
    resp.raise_for_status()
    articles = resp.json().get("articles", [])

    rows = [
        {
            "title": a.get("title", "") or "",
            "source": (a.get("source") or {}).get("name", "NewsAPI"),
            "published_at": a.get("publishedAt", ""),
            "url": a.get("url", ""),
        }
        for a in articles
        if a.get("title")
    ]
    return pd.DataFrame(rows, columns=["title", "source", "published_at", "url"]).head(limit)


def _fetch_from_google_news(ticker: str, limit: int) -> pd.DataFrame:
    """Parse the public Google News RSS feed (no API key required)."""
    url = (
        "https://news.google.com/rss/search?"
        f"q={requests.utils.quote(ticker + ' stock')}&hl=en-US&gl=US&ceid=US:en"
    )
    resp = requests.get(url, timeout=15, headers={"User-Agent": "Mozilla/5.0"})
    resp.raise_for_status()

    soup = BeautifulSoup(resp.content, "xml")
    rows: List[dict] = []
    for item in soup.find_all("item")[:limit]:
        rows.append(
            {
                "title": (item.title.text if item.title else "").strip(),
                "source": (item.source.text if item.source else "Google News"),
                "published_at": (item.pubDate.text if item.pubDate else ""),
                "url": (item.link.text if item.link else ""),
            }
        )
    return pd.DataFrame(rows, columns=["title", "source", "published_at", "url"])
