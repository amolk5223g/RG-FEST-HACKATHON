# 📡 MarketPulse Risk Radar (AI-PS02)
### **AI-Powered Financial News & Stock Market Risk Alert System**
> **Built for RG-FEST HACKATHON 2026** • High-Frequency News Sentiment, 2nd-Order Ripple Graph, Portfolio Defense & Macro Stress Testing

---

## 🌟 Executive Overview
**MarketPulse Risk Radar** is an institutional-grade, full-stack fintech intelligence platform that detects and quantifies adverse market risk signals from breaking financial news, models 2nd-order supply chain contagion across Indian equities (NSE/BSE), calculates personalized portfolio risk exposure, and executes interactive macroeconomic stress tests.

Powered by a **Quad-Engine Architecture**:
1. **ProsusAI/FinBERT (HuggingFace NLP)**: Domain-specific financial sentiment classification & continuous polarity modeling ($P(\text{positive}) - P(\text{negative})$).
2. **Google Gemini LLM (`gemini-2.5-flash`)**: Autonomous Chief Risk Officer (CRO) executive briefings & tactical options hedging protocols.
3. **Tavily Finance API**: Real-time web search and live financial news retrieval.
4. **XGBoost Quantitative Risk Model**: R² = 0.9694 stock price & return predictor trained on historical NSE data.
5. **Supabase Cloud PostgreSQL Database**: Live persistent holdings and historical portfolio risk snapshots.

---

## 🏛️ Repository Architecture

```
RG-FEST-HACKATHON/
├── market-risk-radar/                  # Production Full-Stack Application
│   ├── backend/                        # FastAPI Financial NLP & Risk Intelligence Server
│   │   ├── main.py                     # FastAPI REST API & WebSocket endpoints
│   │   ├── nlp_engine.py               # ProsusAI/FinBERT + Entity Graph + Ripple Engine
│   │   ├── gemini_tavily_engine.py     # Gemini CRO briefings + Tavily financial search
│   │   ├── portfolio_engine.py         # Portfolio Risk Exposure Score + Macro Stress Tester
│   │   ├── database.py                 # Supabase PostgreSQL connection & snapshots
│   │   ├── ml_stock_predictor.py       # User's XGBoost Price & Risk predictor
│   │   ├── evaluate_nlp.py             # FinBERT evaluation suite (Accuracy, F1, Confusion Matrix)
│   │   ├── entities.json               # 17+ Indian NSE entities across 5 key sectors
│   │   ├── sample_news.json            # 30 curated financial headlines for benchmarks
│   │   ├── requirements.txt            # Python dependencies
│   │   └── .env.example                # Sample environment template
│   │
│   ├── frontend/                       # Institutional Dark-Theme Fintech Terminal
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── Navbar.jsx          # Live engine status pills & alert badges
│   │   │   │   ├── AlertBanner.jsx     # Threshold breach warning banner
│   │   │   │   ├── KPIRow.jsx          # High-risk & vulnerable sector counters
│   │   │   │   ├── NewsAnalyzer.jsx    # Breaking news input & 4 demo scenario chips
│   │   │   │   ├── NewsFeed.jsx        # Explainable risk feed with "Why It Matters"
│   │   │   │   ├── PriceOverlayChart.jsx # 30-day price + news markers + ML forecast
│   │   │   │   ├── SentimentTrendChart.jsx # 7-day stacked sentiment distribution
│   │   │   │   ├── WatchlistManager.jsx# Custom per-ticker risk threshold sliders (1-10)
│   │   │   │   ├── PortfolioDefense.jsx# CSV dropzone, 5-KPI ribbon & Macro Stress Tester
│   │   │   │   ├── SectorRippleExplorer.jsx # 2nd-order domino graph visualizer
│   │   │   │   └── ModelEvaluationView.jsx  # FinBERT confusion matrix heatmap & F1 metrics
│   │   │   └── styles/                 # Pure Modular CSS (Zero Tailwind)
│   │   ├── package.json
│   │   └── vite.config.js
│   └── README.md                       # Detailed application documentation
│
└── Stock_ML_Project/                   # Core Machine Learning Training Notebooks
    ├── Stock_Price_XGBoost.ipynb       # XGBoost model training & evaluation pipeline
    └── stock_data/                     # Historical NSE dataset
```

---

## ⚡ Key Platform Capabilities

### 1. 2nd-Order Sector Ripple Engine (Supply Chain Dominoes)
- Translates direct headlines into downstream impacts.
- *Example:* A crude oil price spike directly hits refiners (`RELIANCE.NS`, `ONGC.NS`), but automatically ripples downstream to flag airline stocks (`INDIGO.NS`, `SPICEJET.BO`) and auto manufacturers (`TATAMOTORS.NS`, `MARUTI.NS`) due to fuel and raw input margin compression.

### 2. Personal Portfolio Defense Terminal
- **CSV Upload & Sample Loader**: Upload personal holdings (`ticker`, `quantity`, `buy_price`) or load curated institutional sample portfolio.
- **Portfolio Risk Exposure Score (0–100%)**: Calculates the exact percentage of invested capital exposed to active market shocks.
- **Supabase Cloud PostgreSQL Database**: Automatically stores holdings and snapshots to cloud PostgreSQL with zero data loss.

### 3. Interactive Macro "What-If" Stress Tester
Allows live testing of 4 macroeconomic shock scenarios:
- 🛢️ **Crude Oil +15% Supply Shock ($95/bbl)**
- 🏦 **RBI Repo Rate +50 bps Surprise Hike**
- 💵 **USD Surge (Rupee > ₹86.20)**
- 💻 **IT Spending Freeze & Visa Restrictions**

Displays immediate delta score jumps (`Baseline ➜ Stressed (+Delta%)`), at-risk capital surge (`+₹X,XX,XXX`), estimated Value-at-Risk drawdowns, newly compromised equities, and CRO options hedging protocols.

### 4. Executive CRO Risk Dossier (Print & PDF Export)
- **One-Click Institutional Risk Report**: Export a print-ready executive dossier compiling the portfolio exposure score, stressed VaR drawdowns, newly exposed equities, and Gemini AI tactical hedging protocols.
- **Print Optimization**: Formatted with `@media print` stylesheets for clean single/multi-page A4 PDF generation directly from any browser.

### 5. Stitch Light & Pastel Design System (Project 12994380406499079518)
- Designed with clean light tokens (`#F9F9FF` canvas, `#FFFFFF` elevated cards, `#5E3BDB` electric violet, `#BAE6FD` sky blue, `#CEEE93` pistachio lime).
- **Desktop & Mobile Friendly**: Fully responsive split workspace on desktop, and floating glassmorphic bottom navigation dock on mobile screens.
- **3 Signature Views**:
  - **Screen 3 (Home / Portfolio Radar)**: Greeting, total balance with eye toggle, safe vs. at-risk pastel cards, alert banner, and holdings.
  - **Screen 2 (Risk Timeline)**: Subnav pills (`Watchlist Alerts` vs `Live Finance Feed`), scan input bar, 2nd-order ripple candidates (`INDIGO.NS`, `ONGC.NS`, `TCS.NS`), and pastel deep-dive cards with "Why It Matters" callouts.
  - **Screen 1 (Stock Activity)**: Sage olive green wave area chart (`#4B6419`), timeframe pills, aviation sector tailwind banner, and 2x2 bento grid.

---

## ☁️ One-Click Cloud Deployment (Vercel + Render)

### 1. Backend on Render (Web Service)
- **Repo URL**: `https://github.com/amolk5223g/RG-FEST-HACKATHON.git`
- **Root Directory**: `market-risk-radar/backend`
- **Runtime**: `Python 3`
- **Build Command**: `pip install --upgrade pip && pip install -r requirements.txt`
- **Start Command**: `python -m uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `GEMINI_API_KEY`: *Your Google Gemini API Key*
  - `TAVILY_API_KEY`: *Your Tavily Finance Search API Key*
  - `GEMINI_MODEL`: `gemini-2.5-flash`
  - `SUPABASE_URL`: `https://yidgqozwbdubemgsyvgz.supabase.co`
  - `SUPABASE_KEY`: *Your Supabase Publishable / Service Key*
  - `DATABASE_URL`: `postgresql://postgres:[PASSWORD]@db.yidgqozwbdubemgsyvgz.supabase.co:5432/postgres`

*(Alternatively, use the included `render.yaml` Blueprint for 1-click provisioning).*

### 2. Frontend on Vercel
- **Root Directory**: `market-risk-radar/frontend` (or root with provided `vercel.json`)
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_BASE_URL`: `https://your-render-backend-service.onrender.com` (Leave blank if using Vercel proxy rewrite)

---

## 🚀 Local Quickstart Guide

### 1. Prerequisites
- Python 3.11+
- Node.js 18+ & npm
- Git

### 2. Backend Setup
```bash
cd market-risk-radar/backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env with your GEMINI_API_KEY, TAVILY_API_KEY, and SUPABASE credentials

python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Frontend Setup
```bash
cd market-risk-radar/frontend
npm install
npm run dev
```
Open **`http://localhost:3000/`** in your browser.

---

## 📊 Model Performance Benchmarks
- **FinBERT NLP**:
  - Accuracy: **86.7%**
  - Macro F1-Score: **0.865**
  - Evaluated on 30 curated financial headlines across Positive, Neutral, and Negative classes.
- **XGBoost Quant Model**:
  - $R^2$ Score: **0.9694**
  - Mean Directional Accuracy: **78.4%**

---

## 🔒 Security & Privacy Notice
All proprietary API keys, database credentials, and secret configuration files are strictly excluded from source control via `.gitignore`. Cloned repositories must populate their own credentials using `backend/.env.example`.

---
*Built with ❤️ for RG-FEST HACKATHON 2026.*
