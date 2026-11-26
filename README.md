# AI Stock Trend Predictor 📈

A full-stack web app that predicts a stock's **next-day price direction**
(Up / Down) with a self-trained **LSTM** model, and shows a **news-sentiment**
reading for the same ticker using **FinBERT** (with an automatic **VADER**
fallback).

> **No external AI APIs are used.** The LSTM is trained locally by you; sentiment
> runs on-device. Predictions are for education only — **not financial advice**.

---

## Table of contents

1. [Architecture](#architecture)
2. [Project structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [Backend setup](#backend-setup)
5. [Train the model](#train-the-model)
6. [Run the app](#run-the-app)
7. [API reference](#api-reference)
8. [How it works](#how-it-works)
9. [Troubleshooting](#troubleshooting)

---

## Architecture

```
┌────────────┐    POST /api/predict     ┌──────────────────────────┐
│  React     │ ───────────────────────▶ │  FastAPI                 │
│  (Vite)    │ ◀─────────────────────── │                          │
│            │   trend + sentiment      │  ┌────────────────────┐  │
│  Recharts  │   + 30d price history    │  │ ml/predict.py      │  │
│  Tailwind  │                          │  │  LSTM (.keras)     │  │
└────────────┘    GET /api/history      │  │  scaler.pkl        │  │
                                        │  └────────────────────┘  │
                                        │  ┌────────────────────┐  │
                                        │  │ ml/sentiment.py    │  │
                                        │  │  FinBERT / VADER   │  │
                                        │  └────────────────────┘  │
                                        │  data/fetch.py           │
                                        │   yfinance + NewsAPI     │
                                        │  SQLite (SQLAlchemy)     │
                                        └──────────────────────────┘
```

- **Backend:** FastAPI, TensorFlow/Keras, scikit-learn, yfinance, transformers, SQLAlchemy
- **Frontend:** React + Vite, Axios, Recharts, TailwindCSS (dark theme)
- **Database:** SQLite — every `/api/predict` call is cached in a `predictions` table

---

## Project structure

```
AI_Stock_Predictor/
├── backend/
│   ├── main.py                 # FastAPI entry point + CORS + router wiring
│   ├── config.py               # env-driven settings (reads backend/.env)
│   ├── routes/
│   │   ├── predict.py          # POST /api/predict
│   │   ├── sentiment.py        # GET  /api/sentiment/{ticker}
│   │   └── history.py          # GET  /api/history
│   ├── ml/
│   │   ├── train.py            # LSTM training script  (python -m ml.train)
│   │   ├── predict.py          # load model + scaler, run inference
│   │   ├── sentiment.py        # FinBERT / VADER scoring
│   │   └── preprocess.py       # indicators, MinMaxScaler, 60-day sequences
│   ├── data/
│   │   └── fetch.py            # yfinance prices + NewsAPI/Google News headlines
│   ├── models/
│   │   ├── saved_model/        # trained LSTM lands here
│   │   └── scaler.pkl          # fitted MinMaxScaler (created by train.py)
│   ├── database/
│   │   ├── db.py               # SQLAlchemy engine/session + Prediction model
│   │   └── schemas.py          # Pydantic request/response schemas
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/         # SearchBar, PredictionCard, SentimentGauge,
│   │   │                       # PriceChart, HistoryTable
│   │   ├── pages/              # Home.jsx, History.jsx
│   │   ├── api/index.js        # centralised Axios calls
│   │   ├── App.jsx / main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
└── README.md
```

---

## Prerequisites

| Tool    | Version                                                             |
| ------- | ------------------------------------------------------------------- |
| Python  | **3.10 – 3.12** (TensorFlow 2.16 has no wheels for 3.13/3.14 yet)   |
| Node.js | 18+ (tested on 20 / 24)                                            |
| OS      | macOS / Linux / Windows                                            |

> **Apple Silicon:** if `pip install tensorflow` fails, use
> `tensorflow-macos==2.16.2` instead (swap the line in `requirements.txt`).

A **NewsAPI key** is optional — get a free one at
<https://newsapi.org/register>. Without it the app scrapes Google News RSS
automatically.

---

## Backend setup

```bash
cd backend

# 1. create + activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate           # Windows: .venv\Scripts\activate

# 2. install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# 3. configure environment
cp .env.example .env
#   then edit .env and paste your NEWSAPI_KEY (optional)
#   set SENTIMENT_ENGINE=vader if you want to skip the ~400MB FinBERT download
```

---

## Train the model

The API will not serve predictions until a model exists. Train it once (takes a
few minutes on CPU):

```bash
cd backend
source .venv/bin/activate

# default: trains on AAPL, 50 epochs, early stopping (patience=5)
python -m ml.train

# or pick another ticker / epoch count
python -m ml.train --ticker MSFT --epochs 40
```

This produces:

- `backend/models/saved_model/`  — the best LSTM (Keras SavedModel)
- `backend/models/scaler.pkl`    — the fitted `MinMaxScaler`

and prints **accuracy / precision / recall / F1** on a chronological hold-out set.

> Predicting daily direction is genuinely hard — expect test accuracy around
> 50–55%. That's normal for this problem and fine for a college project; the
> pipeline, not the alpha, is the point.

---

## Run the app

Open **two terminals**.

**Terminal 1 — backend**

```bash
cd backend
source .venv/bin/activate
uvicorn main:app --reload --port 8000
# API docs: http://localhost:8000/docs
```

**Terminal 2 — frontend**

```bash
cd frontend
npm install
npm run dev
# app: http://localhost:5173
```

Then open <http://localhost:5173>, type a ticker (e.g. `AAPL`), and hit
**Predict**.

---

## API reference

| Method | Path                       | Body / params        | Returns                                              |
| ------ | -------------------------- | -------------------- | --------------------------------------------------- |
| `POST` | `/api/predict`             | `{ "ticker":"AAPL"}` | trend, confidence %, probability, sentiment, 30d prices |
| `GET`  | `/api/sentiment/{ticker}`  | —                    | aggregate score, label, per-headline breakdown      |
| `GET`  | `/api/history?limit=20`    | `limit` (1–100)      | recent predictions from SQLite                       |
| `GET`  | `/`                        | —                    | health check                                        |

Example:

```bash
curl -X POST http://localhost:8000/api/predict \
  -H "Content-Type: application/json" \
  -d '{"ticker":"AAPL"}'
```

**Validation:** ticker must be 1–5 letters (A–Z). Errors return a JSON
`{"detail": "..."}` with an appropriate status (422 invalid ticker, 503 model
not trained, 502 upstream failure).

---

## How it works

### 1. Data (`data/fetch.py`)
- **Prices:** `yfinance` — 2 years of daily adjusted OHLCV for training, 6 months for inference.
- **News:** NewsAPI `/v2/everything` (last 14 days) → falls back to Google News RSS scraping via BeautifulSoup.

### 2. Preprocessing (`ml/preprocess.py`)
- Technical indicators: 10-day MA, 50-day MA, RSI(14), daily return %, volume change %.
- `MinMaxScaler` fitted on the **training slice only** (no look-ahead), saved to `scaler.pkl`.
- Sliding windows of **60 days** → `X`; label = `1` if next day's close > today's close, else `0`.

### 3. Model (`ml/train.py`)
```
LSTM(128, return_sequences=True) → Dropout(0.2)
LSTM(64)                          → Dropout(0.2)
Dense(32, relu)
Dense(1, sigmoid)                 → P(up tomorrow)
```
Adam + binary cross-entropy, `EarlyStopping(patience=5, restore_best_weights=True)`,
chronological 80/20 train/test split.

### 4. Sentiment (`ml/sentiment.py`)
- **FinBERT** (`ProsusAI/finbert`): score = `P(positive) − P(negative)` per headline.
- **VADER** fallback: `compound` score per headline.
- Average across headlines → one score in `[-1, 1]`; `> 0.05` Positive, `< -0.05` Negative, else Neutral.

### 5. Inference (`ml/predict.py`)
Fetch latest data → indicators → last 60-day window → `model.predict` →
`trend` + `confidence` (distance from 0.5, rescaled to 50–100%) + last 30 closes.

### 6. Persistence (`database/`)
Every `/api/predict` writes a row to the SQLite `predictions` table
(`id, ticker, trend, confidence, sentiment_score, sentiment_label, timestamp`).

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `503 No trained model found` | Run `python -m ml.train` from `backend/`. |
| `pip install tensorflow` fails | Use Python 3.10–3.12; on Apple Silicon use `tensorflow-macos`. |
| FinBERT download is slow / offline | Set `SENTIMENT_ENGINE=vader` in `backend/.env`. |
| `422 Ticker must be 1-5 letters` | Use a plain symbol like `AAPL` (no `.` / digits). |
| Frontend can't reach API | Ensure backend is on port 8000 and CORS origin `http://localhost:5173` matches. |
| Empty headlines / neutral sentiment | NewsAPI rate limit or no coverage — the app still returns a prediction. |

---

## Quick command reference

```bash
# ---- install ----
cd backend && python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt && cp .env.example .env
cd ../frontend && npm install

# ---- train ----
cd ../backend && source .venv/bin/activate && python -m ml.train

# ---- run (two terminals) ----
# terminal 1
cd backend && source .venv/bin/activate && uvicorn main:app --reload --port 8000
# terminal 2
cd frontend && npm run dev
```
