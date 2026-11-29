# MarketPulse Risk Radar (AI-PS02)
### Quad-Engine AI-Powered News & Stock Market Risk Alert System
#### FinBERT NLP + Tavily Live Finance + User's XGBoost Quant ML + Google Gemini AI

> **Production-Grade Financial Risk Intelligence Web Application** built with **FastAPI**, **HuggingFace FinBERT (`ProsusAI/finbert`)**, **Google Gemini LLM API (`gemini-2.5-flash` / `gemini-3.5-flash-lite`)**, **Tavily API (`topic="finance"`)**, **User's XGBoost Stock Regressor ($R^2 = 0.9694$)**, **scikit-learn**, **Yahoo Finance (`yfinance`)**, and **React + Vite** with **Modular Pure CSS** and **Recharts**.

---

## 🏛️ Quad-Engine System Architecture

```
market-risk-radar/
├── backend/
│   ├── .env                       # Environment keys: GEMINI_API_KEY, TAVILY_API_KEY, GEMINI_MODEL
│   ├── requirements.txt           # FastAPI, Transformers, PyTorch, XGBoost, google-genai, tavily-python, yfinance
│   ├── entities.json              # Knowledge graph: 17+ Indian NSE/BSE entities & 5 macro domino triggers
│   ├── sample_news.json           # 30 curated & audited financial headlines (ground truth labelled)
│   ├── train_user_model.py        # Trainer for user's XGBoost model on historical NSE data (2022-2024)
│   ├── ml_stock_predictor.py      # Real-time quantitative price & risk forecaster (XGBoost R² 0.9694)
│   ├── xgb_stock_model.pkl        # Serialized trained XGBoost model weights
│   ├── xgb_metadata.json          # Model metadata, R² score, MAE, feature importances, ticker encodings
│   ├── latest_stock_features.json # Cached latest OHLCV feature profiles across 51 Indian stocks
│   ├── tavily_service.py          # Real-time stock market context fetcher via Tavily API with topic='finance'
│   ├── gemini_service.py          # Google Gemini LLM institutional risk brief, domino transmission & hedging
│   ├── database.py                # Supabase PostgreSQL persistence (portfolio_holdings & risk audit snapshots)
│   ├── portfolio_engine.py        # Personal Portfolio Risk Exposure Score (0-100%), CSV parser & defense engine
│   ├── nlp_engine.py              # Quad-Engine fusion: FinBERT NLP (45%) + Tavily Web (25%) + XGBoost ML (30%) + Gemini AI
│   ├── evaluate_nlp.py            # Scikit-learn validation script (Accuracy, Precision, Recall, F1, Confusion Matrix)
│   ├── eval_metrics.json          # Output evaluation metrics & 3x3 confusion matrix
│   └── main.py                    # Production FastAPI REST API, CORS, watchlist alerting, live yfinance integration
└── frontend/
    ├── package.json               # React 18, Vite, Recharts, Lucide Icons
    ├── vite.config.js             # Fast HMR build configuration
    ├── index.html                 # Institutional fintech dark-mode layout with Inter & JetBrains Mono typography
    └── src/
        ├── App.jsx                # Unified app state, live WebSocket-ready polling, banner alerts, workspace switching
        ├── main.jsx               # Entrypoint
        ├── styles/
        │   ├── variables.css      # Obsidian color tokens (#0B0F17), semantic signals (Emerald/Amber/Crimson)
        │   ├── layout.css         # Sticky header, live status pill, responsive 60/40 split workspace
        │   ├── cards.css          # KPI stat tiles, news cards, Gemini brief box, XGBoost ML box, Tavily live box
        │   └── charts.css         # Custom Recharts tooltips, overlay markers, 3x3 confusion matrix heatmap
        └── components/
            ├── Navbar.jsx                 # Sticky navbar with FinBERT + Tavily + XGBoost ML + Gemini AI + Supabase pills
            ├── AlertBanner.jsx            # Dismissible crimson high-risk watchlist alert banner
            ├── KPIRow.jsx                 # 4 KPI cards (News Analyzed, High-Risk Signals, Vulnerable Sector, Watchlist)
            ├── NewsAnalyzer.jsx           # Live text input + 4 one-click demo chips + Quad-Engine active indicators
            ├── NewsFeed.jsx               # Filterable feed with Explainable AI & Gemini Box + XGBoost Box + Tavily Box
            ├── PortfolioDefense.jsx       # Personal Portfolio CSV upload, 0-100% Risk Exposure Gauge, Recharts donuts & defense table
            ├── PriceOverlayChart.jsx      # 30-day closing prices with XGBoost next-day target & color-coded news overlay dots
            ├── SentimentTrendChart.jsx    # 7-day stacked bar distribution of Positive, Neutral, Negative volume
            ├── WatchlistManager.jsx       # Active stock manager with dynamic 1.0–10.0 risk threshold sliders
            ├── SectorRippleExplorer.jsx   # Visual domino cascade flowchart & cross-sector dependency matrix
            └── ModelEvaluationView.jsx    # XGBoost Quant benchmark (R² 0.9694) + FinBERT NLP 3x3 Confusion Matrix
```

---

## ⚡ The Quad-Engine Risk Intelligence Pipeline

### 1. Engine 1: Qualitative Financial Sentiment NLP (`ProsusAI/finbert`)
- Evaluates incoming news headlines or corporate disclosures across `Positive`, `Neutral`, and `Negative` softmax distributions.
- Categorizes risk taxonomy: `Regulatory / Legal`, `Supply Chain / Cost`, `Earnings / Demand`, `Growth / Expansion`, or `General Market Signal`.
- Produces calibrated baseline headline risk score $S_{\text{nlp}}$ (`1.0–10.0`).

### 2. Engine 2: Real-Time Web Market Context (Tavily `topic="finance"`)
- Formulates targeted financial queries for matched companies and 2nd-order ripple tickers.
- Queries Tavily's specialized real-time financial index for verified market updates and macro shocks.
- Evaluates corroborating market context with FinBERT to compute live market risk score $S_{\text{tavily}}$.

### 3. Engine 3: Quantitative Stock Price & Risk Forecaster (User's XGBoost Model)
- Trained on 20,815 historical daily OHLCV records across 51 Indian NSE equities from the user's repository (`Stock_ML_Project`).
- Evaluates price lags (1, 2, 3, 5), volume, returns, SMAs (5, 10, 20), rolling return volatilities, and candle ranges.
- **Model Performance:** **Test $R^2 = 0.9694$**, **Test MAE = ₹87.84**, **RMSE = ₹152.40**.
- Predicts next-day close target, expected return %, directional trend (`BULLISH` / `BEARISH`), and quantitative risk score $S_{\text{ml}}$ (`1.0–10.0`).

### 4. Engine 4: Google Gemini LLM Institutional Risk Synthesis (`gemini-2.5-flash` / `gemini-3.5-flash-lite`)
- Synthesizes all multi-modal signals (FinBERT sentiment, Tavily real-time news, XGBoost price forecast, and 2nd-order ripple propagation).
- Generates an executive institutional briefing:
  - **Strategic Market Impact:** Macro and fundamental valuation implications.
  - **Domino & Sector Transmission:** Mechanistic cascade of shocks to ripple peers.
  - **Actionable Portfolio Hedging:** Tactical option structures (collars, put spreads, volatility overlays).
  - **Institutional Risk Rating:** `CRITICAL`, `HIGH`, `MODERATE`, or `LOW`.
  - **Key Catalysts & Drivers:** Bulleted drivers of near-term price volatility.

---

## 🎯 Tri-Factor Quantitative Risk Fusion Formula

$$S_{\text{final}} = \text{round}(0.45 \times S_{\text{nlp}} + 0.25 \times S_{\text{tavily}} + 0.30 \times S_{\text{ml}}, 1)$$

- **Risk Escalation:** Synergistic score amplifier activates when all three signals indicate downside distress (FinBERT Negative + Tavily Negative + XGBoost Bearish).
- **Watchlist Alerting:** Triggers immediate alert banners when a watchlisted stock's fused severity score crosses its user-configured threshold slider (`1.0–10.0`).

---

## 📡 API Reference

| Endpoint | Method | Description |
|---|---|---|
| `POST /api/analyze` | `POST` | Execute full Quad-Engine pipeline (FinBERT + Tavily + XGBoost + Gemini), evaluate watchlist alerts |
| `POST /api/gemini/brief` | `POST` | On-demand Google Gemini executive briefing and hedging analysis for any headline/ticker |
| `GET /api/ml/predict/{ticker}` | `GET` | Execute user's XGBoost model: next-day price target, expected return %, direction, and ML risk |
| `GET /api/ml/info` | `GET` | User's XGBoost model metadata, test $R^2$ score (0.9694), MAE, and feature importances |
| `GET /api/news` | `GET` | Filterable live news feed (by sentiment, sector, ticker, risk category, search keyword) |
| `GET /api/price/{ticker}` | `GET` | 30-day closing prices with attached XGBoost forecast and news event markers |
| `GET /api/metrics` | `GET` | Serve FinBERT NLP evaluation metrics & 3x3 confusion matrix (Accuracy: 73.33%, Macro F1: 0.7242) |
| `GET /api/watchlist` | `GET` / `POST` | Manage user-monitored tickers with calibrated threshold sliders |
| `DELETE /api/watchlist/{ticker}` | `DELETE` | Remove ticker from user watchlist |
| `POST /api/portfolio/upload-csv` | `POST` | Upload holdings CSV (`ticker, quantity, buy_price`), save to Supabase, compute 0–100% Risk Score |
| `POST /api/portfolio/upload-text` | `POST` | Parse raw CSV text, save to Supabase, compute Personal Portfolio Risk Exposure Score |
| `POST /api/portfolio/load-sample` | `POST` | Load curated 6-stock institutional sample portfolio into Supabase PostgreSQL |
| `GET /api/portfolio` | `GET` | Retrieve user holdings, valuation, P&L, at-risk capital, and Gemini defense hedging from Supabase |
| `DELETE /api/portfolio` | `DELETE` | Clear user portfolio holdings from Supabase PostgreSQL |
| `GET /api/portfolio/snapshots` | `GET` | Retrieve historical portfolio risk defense audit snapshots from Supabase |
| `GET /api/kpis` | `GET` | System-wide statistics: total news, high-risk signals, most vulnerable sector, sentiment trend |
| `GET /api/sectors` | `GET` | Knowledge graph sector metadata and macro triggers |
| `GET /api/health` | `GET` | Quad-Engine system health check reporting online status across all 4 components |

---

## 🚀 Quickstart & Running

### 1. Backend Setup
```bash
cd market-risk-radar/backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Start backend server on port 8000
python -m uvicorn main:app --port 8000 --reload
```

### 2. Frontend Setup
```bash
cd market-risk-radar/frontend
npm install
npm run dev
```

Visit the dashboard at `http://localhost:5173/` or `http://localhost:5175/`.
