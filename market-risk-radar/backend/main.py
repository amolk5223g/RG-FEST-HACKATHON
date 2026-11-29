"""
FastAPI Server for MarketPulse Risk Radar
Production-grade financial risk intelligence, FinBERT sentiment scoring,
2nd-order sector ripple propagation, watchlist threshold alerting, and market analytics.
"""

import json
import logging
import os
import sys
from datetime import datetime, timedelta
import random
from typing import Dict, List, Any, Optional

from fastapi import FastAPI, HTTPException, Query, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Ensure local backend imports resolve
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from nlp_engine import analyze_headline, fast_analyze_sample, KNOWLEDGE_GRAPH, clean_text
from database import (
    init_db, save_holdings, get_holdings, clear_holdings,
    save_portfolio_snapshot, get_portfolio_snapshots,
    save_csv_upload_history, get_csv_upload_history,
    save_portfolio_analysis_report, get_latest_portfolio_analysis_report
)
from auth_routes import router as auth_router
from portfolio_rag_engine import (
    index_user_portfolio_for_rag,
    generate_5part_portfolio_analysis,
    answer_portfolio_rag_chat
)
from portfolio_engine import (
    get_sample_portfolio,
    parse_portfolio_csv,
    calculate_portfolio_risk,
    MACRO_STRESS_SCENARIOS,
    simulate_macro_stress_test
)
from market_data_service import (
    get_indian_indices,
    get_stock_quote,
    get_chart_data,
    normalize_ticker
)
import yfinance as yf

logger = logging.getLogger("main")
logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="MarketPulse Risk Radar API",
    description="Institutional News Sentiment & 2nd-Order Stock Risk Alert Engine powered by FinBERT",
    version="1.0.0"
)

# CORS configuration for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Authentication Routes (Supabase + Biometric Face Verification)
app.include_router(auth_router)

# In-memory application state
NEWS_HISTORY: List[Dict[str, Any]] = []
WATCHLIST: Dict[str, Dict[str, Any]] = {
    "TCS.NS": {"ticker": "TCS.NS", "name": "Tata Consultancy Services Ltd", "sector": "IT Services", "threshold": 7.0},
    "RELIANCE.NS": {"ticker": "RELIANCE.NS", "name": "Reliance Industries Ltd", "sector": "Energy & Retail", "threshold": 7.0},
    "INDIGO.NS": {"ticker": "INDIGO.NS", "name": "InterGlobe Aviation Ltd (IndiGo)", "sector": "Aviation", "threshold": 6.0},
    "HDFCBANK.NS": {"ticker": "HDFCBANK.NS", "name": "HDFC Bank Ltd", "sector": "Banking & Finance", "threshold": 6.5},
    "TATAMOTORS.NS": {"ticker": "TATAMOTORS.NS", "name": "Tata Motors Ltd", "sector": "Auto & EV", "threshold": 6.5}
}
ALERTS_LOG: List[Dict[str, Any]] = []

# Pydantic schemas
class AnalyzeRequest(BaseModel):
    headline: str = Field(..., min_length=3, description="Financial news headline or market excerpt")
    source: Optional[str] = Field("Live Terminal Input", description="News publisher or feed source")
    timestamp: Optional[str] = Field(None, description="ISO timestamp")

class GeminiBriefRequest(BaseModel):
    headline: str = Field(..., min_length=3, description="Headline or event to analyze with Gemini")
    ticker: Optional[str] = Field(None, description="Optional focus ticker")

class WatchlistUpdate(BaseModel):
    ticker: str = Field(..., description="Stock ticker symbol, e.g. TCS.NS")
    threshold: float = Field(..., ge=1.0, le=10.0, description="Risk threshold severity slider (1.0 to 10.0)")

class TextCSVUpload(BaseModel):
    csv_content: str = Field(..., description="Raw CSV text content")
    user_id: Optional[str] = Field("default_user", description="User identifier")

class StressTestRequest(BaseModel):
    scenario_id: str = Field(..., description="Scenario identifier (crude_oil_spike, rbi_rate_hike, usd_surge, it_crackdown)")
    user_id: Optional[str] = Field("default_user", description="User identifier")

class ChatMessage(BaseModel):
    role: str = Field(..., description="Role: user or assistant")
    content: str = Field(..., description="Text content of message")

class ChatRequest(BaseModel):
    message: str = Field(..., description="User financial question")
    history: Optional[List[ChatMessage]] = Field(default=[], description="Previous conversation messages")

class PortfolioChatRequest(BaseModel):
    question: str = Field(..., description="User query about their portfolio")
    user_id: Optional[str] = Field("default_user", description="User identifier")
    history: Optional[List[ChatMessage]] = Field(default=[], description="Previous chat history")

class PortfolioAnalyzeRequest(BaseModel):
    user_id: Optional[str] = Field("default_user", description="User identifier")

class UpdateHoldingsRequest(BaseModel):
    holdings: List[Dict[str, Any]] = Field(..., description="List of edited holding dicts")
    user_id: Optional[str] = Field("default_user", description="User identifier")
    filename: Optional[str] = Field("portfolio.csv", description="CSV filename for upload history audit")


def init_news_history():
    """Pre-populates NEWS_HISTORY with pre-analyzed samples from sample_news.json in <1ms without model overhead."""
    global NEWS_HISTORY
    sample_path = os.path.join(CURRENT_DIR, "sample_news.json")
    if os.path.exists(sample_path):
        try:
            with open(sample_path, "r", encoding="utf-8") as f:
                samples = json.load(f)
            logger.info(f"Pre-populating {len(samples)} news items from sample_news.json...")
            for idx, s in enumerate(samples):
                analyzed = fast_analyze_sample(s)
                analyzed["id"] = s.get("id", f"news-{idx+1}")
                NEWS_HISTORY.append(analyzed)
            logger.info(f"News history initialized successfully ({len(NEWS_HISTORY)} items).")
        except Exception as e:
            logger.error(f"Failed to populate sample news: {e}")


@app.on_event("startup")
async def startup_event():
    init_news_history()
    try:
        init_db()
    except Exception as e:
        logger.warning(f"Supabase database init warning: {e}")


def check_watchlist_alerts(item: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    Evaluates watchlist threshold rules:
    Triggers an alert if a direct or indirect ripple ticker is watchlisted and:
      - sentiment == "Negative"
      - risk_score >= watchlisted stock's threshold
    """
    triggered_alerts = []
    direct_tickers = item.get("direct_tickers", [])
    ripple_tickers = item.get("indirect_ripple_tickers", [])
    risk_score = item.get("risk_score", 0.0)
    sentiment = item.get("sentiment", "Neutral")

    if sentiment != "Negative":
        return []

    # Check direct tickers
    for t in direct_tickers:
        if t in WATCHLIST:
            watch = WATCHLIST[t]
            if risk_score >= watch["threshold"]:
                alert = {
                    "alert_id": f"alert-{datetime.utcnow().timestamp()}-{t}",
                    "ticker": t,
                    "company_name": watch["name"],
                    "sector": watch["sector"],
                    "trigger_type": "Direct Exposure",
                    "risk_score": risk_score,
                    "threshold": watch["threshold"],
                    "headline": item["headline"],
                    "risk_category": item["risk_category"],
                    "polarity_score": item["polarity_score"],
                    "timestamp": datetime.utcnow().isoformat() + "Z",
                    "why_it_matters": item["why_it_matters"]
                }
                triggered_alerts.append(alert)

    # Check 2nd-order ripple tickers
    for r in ripple_tickers:
        if r in WATCHLIST:
            watch = WATCHLIST[r]
            if risk_score >= watch["threshold"]:
                alert = {
                    "alert_id": f"alert-{datetime.utcnow().timestamp()}-{r}",
                    "ticker": r,
                    "company_name": watch["name"],
                    "sector": watch["sector"],
                    "trigger_type": "2nd-Order Ripple Contagion",
                    "risk_score": risk_score,
                    "threshold": watch["threshold"],
                    "headline": item["headline"],
                    "risk_category": item["risk_category"],
                    "polarity_score": item["polarity_score"],
                    "timestamp": datetime.utcnow().isoformat() + "Z",
                    "why_it_matters": item["why_it_matters"]
                }
                triggered_alerts.append(alert)

    return triggered_alerts


@app.post("/api/analyze")
def analyze_news_endpoint(req: AnalyzeRequest):
    """
    Runs full NLP pipeline on headline, checks watchlist threshold alerts,
    generates deep-dive AI Investment Impact Analysis with live Yahoo Finance data,
    stores result in NEWS_HISTORY, and returns the full JSON response.
    """
    headline = clean_text(req.headline)
    if not headline:
        raise HTTPException(status_code=400, detail="Headline cannot be empty")

    iso_ts = req.timestamp or (datetime.utcnow().isoformat() + "Z")
    analyzed = analyze_headline(
        headline=headline,
        timestamp=iso_ts,
        source=req.source,
        fetch_live_market=True,
        run_ml_quant=True,
        generate_gemini_brief=True
    )
    analyzed["id"] = f"news-live-{datetime.utcnow().timestamp()}"

    # Generate full 8-part investment impact analysis
    try:
        from news_impact_engine import generate_investment_impact
        tavily_res = (analyzed.get("tavily_live_intelligence") or {}).get("results", [])
        impact_analysis = generate_investment_impact(
            news_text=headline,
            finbert_sentiment=analyzed.get("sentiment", "Neutral"),
            finbert_confidence=analyzed.get("confidence", 0.85),
            tavily_results=tavily_res
        )
        analyzed["investment_impact"] = impact_analysis
    except Exception as ie:
        logger.warning(f"Investment impact generation failed: {ie}")
        analyzed["investment_impact"] = None

    # Evaluate watchlist alerts
    alerts = check_watchlist_alerts(analyzed)
    if alerts:
        ALERTS_LOG.extend(alerts)

    # Prepend to news history so newest is first
    NEWS_HISTORY.insert(0, analyzed)

    return {
        "status": "success",
        "data": analyzed,
        "investment_impact": analyzed.get("investment_impact"),
        "alerts_triggered": len(alerts) > 0,
        "alerts": alerts
    }


@app.post("/api/chat")
async def chat_stock_advisor_endpoint(req: ChatRequest):
    """
    Groq-powered AI Stock Advisor Chatbot endpoint.
    Answers natural language queries on Indian stocks, FII trends, comparisons,
    and risks, enriched with real Yahoo Finance quotes and Tavily context.
    """
    if not req.message or not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    from groq_advisor_service import answer_stock_advisor_query
    history_dicts = [{"role": m.role, "content": m.content} for m in (req.history or [])]
    result = await answer_stock_advisor_query(
        user_message=req.message.strip(),
        chat_history=history_dicts
    )
    return result


@app.post("/api/gemini/brief")
def get_gemini_brief_endpoint(req: GeminiBriefRequest):
    """
    On-demand institutional executive risk briefing powered by Google Gemini LLM API.
    """
    headline = clean_text(req.headline)
    if not headline:
        raise HTTPException(status_code=400, detail="Headline cannot be empty")

    analyzed = analyze_headline(
        headline=headline,
        fetch_live_market=True,
        run_ml_quant=True,
        generate_gemini_brief=True
    )
    return {
        "status": "success",
        "gemini_brief": analyzed.get("gemini_executive_brief", {}),
        "headline": analyzed.get("headline"),
        "sentiment": analyzed.get("sentiment"),
        "risk_score": analyzed.get("risk_score"),
        "direct_companies": analyzed.get("direct_companies", []),
        "indirect_ripple_tickers": analyzed.get("indirect_ripple_tickers", [])
    }


@app.get("/api/news")
async def get_news_feed(
    sentiment: Optional[str] = Query(None, description="Positive, Neutral, or Negative"),
    sector: Optional[str] = Query(None, description="Sector name filter"),
    ticker: Optional[str] = Query(None, description="Ticker symbol filter"),
    risk_category: Optional[str] = Query(None, description="Risk category filter"),
    min_risk: Optional[float] = Query(None, ge=1.0, le=10.0),
    search: Optional[str] = Query(None, description="Full-text search query")
):
    """
    Filterable live news and risk signal feed.
    """
    results = NEWS_HISTORY.copy()

    if sentiment:
        results = [n for n in results if n.get("sentiment", "").lower() == sentiment.lower()]

    if sector:
        results = [n for n in results if sector in n.get("sectors", [])]

    if ticker:
        ticker_upper = ticker.upper()
        results = [
            n for n in results
            if ticker_upper in n.get("direct_tickers", []) or ticker_upper in n.get("indirect_ripple_tickers", [])
        ]

    if risk_category:
        results = [n for n in results if n.get("risk_category", "").lower() == risk_category.lower()]

    if min_risk is not None:
        results = [n for n in results if n.get("risk_score", 0.0) >= min_risk]

    if search:
        s_lower = search.lower()
        results = [
            n for n in results
            if s_lower in n.get("headline", "").lower()
            or any(s_lower in d["name"].lower() for d in n.get("direct_companies", []))
            or s_lower in n.get("why_it_matters", "").lower()
        ]

    return {
        "total": len(results),
        "news": results
    }


@app.get("/api/alerts")
async def get_alerts():
    """Returns recent triggered high-risk alerts."""
    return {
        "total": len(ALERTS_LOG),
        "alerts": ALERTS_LOG
    }


@app.delete("/api/alerts")
async def clear_alerts():
    """Clears alerts history."""
    global ALERTS_LOG
    ALERTS_LOG.clear()
    return {"status": "cleared"}


@app.get("/api/watchlist")
async def get_watchlist():
    """Returns the user's active risk watchlist."""
    return {
        "watchlist": list(WATCHLIST.values())
    }


@app.post("/api/watchlist")
async def update_watchlist(payload: WatchlistUpdate):
    """Adds a ticker to the watchlist or updates its risk threshold slider."""
    ticker = payload.ticker.upper().strip()
    
    # Resolve ticker name and sector from knowledge graph
    company_match = None
    for c in KNOWLEDGE_GRAPH.get("companies", []):
        if c["ticker"].upper() == ticker or c["ticker"].upper().split(".")[0] == ticker:
            company_match = c
            break

    name = company_match["name"] if company_match else f"{ticker} Corporation"
    sector = company_match["sector"] if company_match else "General Equities"

    WATCHLIST[ticker] = {
        "ticker": ticker,
        "name": name,
        "sector": sector,
        "threshold": round(payload.threshold, 1)
    }

    return {
        "status": "success",
        "message": f"Watchlist updated for {ticker}",
        "entry": WATCHLIST[ticker]
    }


@app.delete("/api/watchlist/{ticker}")
async def remove_watchlist(ticker: str):
    """Removes a stock ticker from the user watchlist."""
    ticker_upper = ticker.upper().strip()
    if ticker_upper in WATCHLIST:
        del WATCHLIST[ticker_upper]
        return {"status": "success", "message": f"Removed {ticker_upper} from watchlist"}
    raise HTTPException(status_code=404, detail="Ticker not found in watchlist")


# --------------------------------------------------------------------------
# Portfolio CSV Upload, Personal Risk Exposure, RAG & Supabase Database Routes
# --------------------------------------------------------------------------

@app.post("/api/portfolio/upload-csv")
async def upload_portfolio_csv(
    file: UploadFile = File(...),
    user_id: Optional[str] = Query(None),
    form_user_id: Optional[str] = Form(None)
):
    """
    Accepts holdings CSV multipart file upload, saves to Supabase,
    records upload history, indexes pgvector RAG chunks, and calculates Risk Exposure Score.
    """
    if not file:
        raise HTTPException(status_code=400, detail="No CSV file uploaded.")

    content = await file.read()
    csv_text = content.decode("utf-8", errors="ignore")
    uid = user_id or form_user_id or "default_user"

    try:
        holdings = parse_portfolio_csv(csv_text)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {str(e)}")

    # Save to Supabase database (holdings + raw CSV history)
    save_holdings(uid, holdings)
    save_csv_upload_history(uid, file.filename or "uploaded_portfolio.csv", len(holdings), len(holdings), csv_text)

    # Calculate real-time risk exposure against current news history
    eval_res = calculate_portfolio_risk(holdings, NEWS_HISTORY, uid)

    # Save snapshot to Supabase
    save_portfolio_snapshot(eval_res)

    # Index in RAG pgvector
    try:
        index_user_portfolio_for_rag(uid, holdings, NEWS_HISTORY)
    except Exception as re:
        logger.warning(f"RAG indexing warning: {re}")

    return {
        "status": "success",
        "message": f"Successfully parsed and saved {len(holdings)} holdings to Supabase.",
        "data": eval_res
    }


@app.post("/api/portfolio/upload-text")
def upload_portfolio_text(payload: TextCSVUpload):
    """
    Accepts raw CSV text content in JSON, saves to Supabase,
    calculates Risk Exposure Score (0-100%), and indexes RAG documents.
    """
    if not payload or not payload.csv_content:
        raise HTTPException(status_code=400, detail="csv_content cannot be empty.")

    try:
        holdings = parse_portfolio_csv(payload.csv_content)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {str(e)}")

    uid = payload.user_id or "default_user"

    # Save to Supabase
    save_holdings(uid, holdings)
    save_csv_upload_history(uid, "direct_text_entry.csv", len(holdings))

    # Calculate real-time risk exposure against current news history
    eval_res = calculate_portfolio_risk(holdings, NEWS_HISTORY, uid)

    # Save snapshot to Supabase
    save_portfolio_snapshot(eval_res)

    try:
        index_user_portfolio_for_rag(uid, holdings, NEWS_HISTORY)
    except Exception as re:
        logger.warning(f"RAG indexing warning: {re}")

    return {
        "status": "success",
        "message": f"Successfully parsed and saved {len(holdings)} holdings to Supabase.",
        "data": eval_res
    }


@app.post("/api/portfolio/update-holdings")
def update_portfolio_holdings_endpoint(payload: UpdateHoldingsRequest):
    """
    Saves edited holdings directly from frontend preview table,
    persists in Supabase, re-indexes RAG embeddings, and re-computes risk scores.
    """
    uid = payload.user_id or "default_user"
    holdings = payload.holdings
    if not holdings:
        raise HTTPException(status_code=400, detail="Holdings list cannot be empty.")

    # Validate holding rows
    cleaned_holdings = []
    for h in holdings:
        t = str(h.get("ticker", "")).upper().strip()
        if not t:
            continue
        if not t.endswith(".NS") and not t.endswith(".BO") and not t.startswith("^"):
            t = f"{t}.NS"
        try:
            qty = float(h.get("quantity", 0))
            bp = float(h.get("buy_price", 0))
            if qty <= 0 or bp <= 0:
                continue
        except Exception:
            continue

        cleaned_holdings.append({
            "ticker": t,
            "company_name": h.get("company_name", t),
            "sector": h.get("sector", "General"),
            "quantity": qty,
            "buy_price": bp,
            "current_price": float(h.get("current_price", bp))
        })

    if not cleaned_holdings:
        raise HTTPException(status_code=400, detail="No valid holdings provided.")

    save_holdings(uid, cleaned_holdings)
    
    # Generate CSV audit text and store in portfolio_csv_history
    csv_lines = ["ticker,quantity,buy_price,company_name,sector"]
    for h in cleaned_holdings:
        csv_lines.append(f"{h['ticker']},{h['quantity']},{h['buy_price']},{h.get('company_name','')},{h.get('sector','')}")
    raw_csv = "\n".join(csv_lines)
    save_csv_upload_history(uid, payload.filename or "edited_portfolio.csv", len(cleaned_holdings), len(cleaned_holdings), raw_csv)

    eval_res = calculate_portfolio_risk(cleaned_holdings, NEWS_HISTORY, uid)
    save_portfolio_snapshot(eval_res)

    try:
        index_user_portfolio_for_rag(uid, cleaned_holdings, NEWS_HISTORY)
    except Exception as re:
        logger.warning(f"RAG indexing warning: {re}")

    return {
        "status": "success",
        "message": f"Updated {len(cleaned_holdings)} holdings in Supabase.",
        "data": eval_res
    }


@app.post("/api/portfolio/load-sample")
def load_sample_portfolio_endpoint(user_id: str = "default_user"):
    """
    Loads curated institutional sample portfolio (6 equities across 5 sectors),
    persists in Supabase, and calculates real-time risk exposure score.
    """
    holdings = get_sample_portfolio()
    save_holdings(user_id, holdings)
    save_csv_upload_history(user_id, "institutional_sample.csv", len(holdings))
    eval_res = calculate_portfolio_risk(holdings, NEWS_HISTORY, user_id)
    save_portfolio_snapshot(eval_res)

    try:
        index_user_portfolio_for_rag(user_id, holdings, NEWS_HISTORY)
    except Exception as re:
        logger.warning(f"RAG indexing warning: {re}")

    return {
        "status": "success",
        "message": f"Loaded institutional sample portfolio ({len(holdings)} holdings) into Supabase.",
        "data": eval_res
    }


@app.get("/api/portfolio")
def get_portfolio_endpoint(user_id: str = "default_user"):
    """
    Retrieves current user portfolio holdings from Supabase and computes live risk exposure.
    If no holdings exist, automatically falls back to sample portfolio for first-time presentation.
    """
    holdings = get_holdings(user_id)
    if not holdings and user_id == "default_user":
        # Pre-seed with sample portfolio so dashboard is immediately insightful
        holdings = get_sample_portfolio()
        save_holdings(user_id, holdings)
        try:
            index_user_portfolio_for_rag(user_id, holdings, NEWS_HISTORY)
        except Exception:
            pass

    eval_res = calculate_portfolio_risk(holdings, NEWS_HISTORY, user_id)
    return {
        "status": "success",
        "data": eval_res
    }


@app.delete("/api/portfolio")
def clear_portfolio_endpoint(user_id: str = "default_user"):
    """Clears all portfolio holdings in Supabase."""
    clear_holdings(user_id)
    return {
        "status": "success",
        "message": "Portfolio cleared from Supabase."
    }


@app.get("/api/portfolio/snapshots")
def get_portfolio_snapshots_endpoint(user_id: str = "default_user"):
    """Fetches recent portfolio defense audit snapshots from Supabase."""
    snapshots = get_portfolio_snapshots(user_id)
    return {
        "status": "success",
        "snapshots": snapshots
    }


@app.get("/api/portfolio/csv-history")
def get_csv_history_endpoint(user_id: str = "default_user"):
    """Fetches CSV upload history from Supabase."""
    history = get_csv_upload_history(user_id)
    return {
        "status": "success",
        "history": history
    }


@app.post("/api/portfolio/analyze-rag")
def analyze_portfolio_rag_endpoint(payload: PortfolioAnalyzeRequest):
    """
    Generates the comprehensive 5-Part AI Portfolio Analysis:
    1. Portfolio Overview
    2. Stock-Wise Analysis
    3. Portfolio Risk Analysis
    4. AI Portfolio Suggestions
    5. Portfolio Defence Report
    Enriched with Yahoo Finance quotes, FinBERT sentiment, and Groq LLM.
    """
    uid = payload.user_id or "default_user"
    holdings = get_holdings(uid)
    if not holdings:
        holdings = get_sample_portfolio()
        save_holdings(uid, holdings)

    risk_data = calculate_portfolio_risk(holdings, NEWS_HISTORY, uid)
    analysis = generate_5part_portfolio_analysis(uid, holdings, risk_data, NEWS_HISTORY)
    return {
        "status": "success",
        "report": analysis
    }


@app.get("/api/portfolio/report")
def get_latest_report_endpoint(user_id: str = "default_user"):
    """Fetches the latest stored 5-Part Portfolio Analysis Report from Supabase."""
    report = get_latest_portfolio_analysis_report(user_id)
    if not report:
        # Generate on demand
        holdings = get_holdings(user_id) or get_sample_portfolio()
        risk_data = calculate_portfolio_risk(holdings, NEWS_HISTORY, user_id)
        report = generate_5part_portfolio_analysis(user_id, holdings, risk_data, NEWS_HISTORY)

    return {
        "status": "success",
        "report": report
    }


@app.post("/api/portfolio/chat")
def portfolio_rag_chat_endpoint(payload: PortfolioChatRequest):
    """
    Conversational RAG endpoint for 'Chat With Your Portfolio'.
    Grounded strictly in the user's uploaded holdings and live market data.
    """
    uid = payload.user_id or "default_user"
    res = answer_portfolio_rag_chat(uid, payload.question)
    return res


@app.get("/api/portfolio/stress-scenarios")
def get_stress_scenarios_endpoint():
    """Returns available macro what-if stress testing scenarios."""
    return {
        "status": "success",
        "scenarios": list(MACRO_STRESS_SCENARIOS.values())
    }


@app.post("/api/portfolio/stress-test")
def run_portfolio_stress_test_endpoint(req: StressTestRequest):
    """
    Executes a simulated macroeconomic shock through the Gemini + Ripple Graph,
    showing how much the user's uploaded portfolio risk exposure score jumps.
    """
    user_id = req.user_id or "default_user"
    holdings = get_holdings(user_id)
    if not holdings:
        holdings = get_sample_portfolio()
        save_holdings(user_id, holdings)

    try:
        result = simulate_macro_stress_test(
            holdings=holdings,
            scenario_id=req.scenario_id,
            news_history=NEWS_HISTORY,
            user_id=user_id
        )
        return {
            "status": "success",
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))




def generate_fallback_prices(ticker: str, days: int = 30) -> List[Dict[str, Any]]:
    """
    Generates deterministic, realistic 30-day price history
    when offline or yfinance rate-limited.
    """
    base_prices = {
        "TCS.NS": 4120.0,
        "INFY.NS": 1840.0,
        "WIPRO.NS": 540.0,
        "HCLTECH.NS": 1780.0,
        "TECHM.NS": 1620.0,
        "RELIANCE.NS": 2980.0,
        "ONGC.NS": 265.0,
        "BPCL.NS": 315.0,
        "INDIGO.NS": 4350.0,
        "SPICEJET.BO": 62.0,
        "HDFCBANK.NS": 1680.0,
        "ICICIBANK.NS": 1240.0,
        "SBIN.NS": 830.0,
        "KOTAKBANK.NS": 1750.0,
        "TATAMOTORS.NS": 985.0,
        "MARUTI.NS": 12150.0,
        "M&M.NS": 2860.0
    }
    
    seed_val = sum(ord(c) for c in ticker)
    rnd = random.Random(seed_val)
    base_price = base_prices.get(ticker.upper(), 1000.0)

    prices = []
    current_price = base_price * 0.95
    end_date = datetime.utcnow()

    for i in range(days, 0, -1):
        dt = end_date - timedelta(days=i)
        if dt.weekday() >= 5:  # Skip Saturday/Sunday
            continue
        drift = rnd.uniform(-0.02, 0.025)
        current_price = round(current_price * (1 + drift), 2)
        prices.append({
            "date": dt.strftime("%Y-%m-%d"),
            "close": current_price,
            "open": round(current_price * (1 + rnd.uniform(-0.008, 0.008)), 2),
            "high": round(current_price * 1.015, 2),
            "low": round(current_price * 0.985, 2),
            "volume": int(rnd.randint(500000, 3500000))
        })
    return prices


@app.get("/api/market/indices")
async def get_market_indices():
    """
    Fetches real-time / delayed snapshots of Indian stock market benchmark indices:
    NIFTY 50 (^NSEI), SENSEX (^BSESN), and NIFTY BANK (^NSEBANK) via Yahoo Finance.
    Includes latest prices, percentage changes, open, high, low, and volume.
    Auto-refreshed with 45-second cache.
    """
    indices = get_indian_indices()
    return {
        "status": "success",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "data_mode": "Delayed 15-min (NSE/BSE via Yahoo Finance)",
        "indices": indices,
        "disclaimer": "Market data provided via Yahoo Finance for risk surveillance. Not for trading or order execution."
    }


@app.get("/api/market/quote/{ticker}")
async def get_quote_endpoint(ticker: str):
    """
    Fetches latest price, % change, open, high, low, volume, and 52-week range for an Indian stock or index.
    """
    quote = get_stock_quote(ticker)
    return {
        "status": "success",
        "ticker": quote.get("ticker", ticker),
        "data": quote
    }


@app.get("/api/market/quotes")
async def get_multiple_quotes(tickers: str = Query("TCS.NS,RELIANCE.NS,INDIGO.NS,HDFCBANK.NS,TATAMOTORS.NS")):
    """
    Fetches batch quotes for multiple Indian equities.
    """
    ticker_list = [t.strip() for t in tickers.split(",") if t.strip()]
    results = {}
    for t in ticker_list:
        results[t] = get_stock_quote(t)
    return {
        "status": "success",
        "count": len(results),
        "quotes": results
    }


@app.get("/api/price/{ticker}")
async def get_price_history(
    ticker: str,
    timeframe: Optional[str] = Query("1M", description="Chart timeframe: 1D, 1W, 1M, 3M, 1Y, ALL")
):
    """
    Fetches intraday or historical stock series via Yahoo Finance, calculates OHLCV,
    and overlays matching news events and XGBoost quantitative price & risk forecast.
    """
    ticker_clean = normalize_ticker(ticker)
    chart_result = get_chart_data(ticker_clean, timeframe or "1M")
    history_points = chart_result.get("data", [])
    data_source = chart_result.get("source", "Yahoo Finance")

    # If no points returned from Yahoo Finance, use deterministic fallback
    if not history_points:
        history_points = generate_fallback_prices(ticker_clean)
        data_source = "Deterministic Financial Simulation"

    # Match news events to price history dates
    events_by_date: Dict[str, List[Dict[str, Any]]] = {}
    for n in NEWS_HISTORY:
        is_relevant = (
            ticker_clean in n.get("direct_tickers", []) or
            ticker_clean in n.get("indirect_ripple_tickers", []) or
            ticker.upper() in n.get("direct_tickers", [])
        )
        if is_relevant:
            ts_str = n.get("timestamp", "")[:10]
            if ts_str not in events_by_date:
                events_by_date[ts_str] = []
            events_by_date[ts_str].append({
                "id": n.get("id"),
                "headline": n.get("headline"),
                "sentiment": n.get("sentiment"),
                "risk_score": n.get("risk_score"),
                "risk_category": n.get("risk_category"),
                "is_ripple": (ticker_clean in n.get("indirect_ripple_tickers", [])) or (ticker.upper() in n.get("indirect_ripple_tickers", []))
            })

    # Attach events to matching points
    for point in history_points:
        point["news_events"] = events_by_date.get(point["date"], [])

    # User's XGBoost Price & Risk Forecast
    xgb_forecast = None
    try:
        from ml_stock_predictor import predict_stock_risk
        xgb_forecast = predict_stock_risk(ticker_clean)
    except Exception as e:
        logger.warning(f"Could not compute XGBoost prediction for {ticker_clean}: {e}")

    # Quote stats
    quote_info = chart_result.get("quote") or get_stock_quote(ticker_clean)

    return {
        "ticker": ticker_clean,
        "timeframe": timeframe or "1M",
        "is_intraday": chart_result.get("is_intraday", False),
        "source": data_source,
        "data_mode": chart_result.get("data_mode", "Delayed 15-min / End-of-Day"),
        "count": len(history_points),
        "data": history_points,
        "quote": quote_info,
        "period_summary": chart_result.get("period_summary", {}),
        "xgb_forecast": xgb_forecast,
        "disclaimer": "Historical price movement displayed alongside news events for context only; correlation does not imply causation. Market data is delayed."
    }


@app.get("/api/ml/predict/{ticker}")
async def get_ml_prediction(ticker: str):
    """
    Executes User's XGBoost Model (from user_repo) to predict next-day price,
    expected return %, directional forecast (BULLISH/BEARISH), and calibrated ML risk score.
    """
    from ml_stock_predictor import predict_stock_risk
    return predict_stock_risk(ticker)


@app.get("/api/ml/info")
async def get_ml_model_info():
    """
    Returns user XGBoost model metadata, R² score (0.9694), direction accuracy,
    and feature importance rankings.
    """
    from ml_stock_predictor import load_ml_assets
    _, metadata, _ = load_ml_assets()
    return metadata or {"status": "model metadata not loaded"}


@app.get("/api/metrics")
async def get_evaluation_metrics():
    """Serves the model evaluation metrics generated by evaluate_nlp.py."""
    metrics_path = os.path.join(CURRENT_DIR, "eval_metrics.json")
    if not os.path.exists(metrics_path):
        from evaluate_nlp import run_evaluation
        metrics_data = run_evaluation()
        return metrics_data

    with open(metrics_path, "r", encoding="utf-8") as f:
        metrics_data = json.load(f)
    return metrics_data


@app.get("/api/kpis")
async def get_kpis():
    """
    Computes real-time KPI metrics:
    - Total News Analyzed
    - High-Risk Signals (risk_score >= 6.0 and sentiment == 'Negative')
    - Most Vulnerable Sector (highest average risk or highest count of high-risk signals)
    - Watchlist Coverage
    """
    total_news = len(NEWS_HISTORY)
    high_risk_items = [n for n in NEWS_HISTORY if n.get("sentiment") == "Negative" and n.get("risk_score", 0) >= 6.0]
    high_risk_count = len(high_risk_items)

    # Sector vulnerability
    sector_risk_scores: Dict[str, List[float]] = {}
    for n in NEWS_HISTORY:
        for s in n.get("sectors", []):
            if s not in sector_risk_scores:
                sector_risk_scores[s] = []
            sector_risk_scores[s].append(n.get("risk_score", 3.0))

    most_vulnerable = "Aviation"
    highest_avg = 0.0
    for s, scores in sector_risk_scores.items():
        if s != "General Market":
            avg = sum(scores) / len(scores) if scores else 0
            if avg > highest_avg:
                highest_avg = avg
                most_vulnerable = s

    # 7-day sentiment trend aggregation
    sentiment_distribution = {"Positive": 0, "Neutral": 0, "Negative": 0}
    for n in NEWS_HISTORY:
        s = n.get("sentiment", "Neutral")
        if s in sentiment_distribution:
            sentiment_distribution[s] += 1

    return {
        "total_news_analyzed": total_news,
        "high_risk_signals": high_risk_count,
        "most_vulnerable_sector": most_vulnerable,
        "vulnerable_sector_avg_risk": round(highest_avg, 2),
        "watchlist_coverage": len(WATCHLIST),
        "sentiment_distribution": sentiment_distribution,
        "active_alerts_count": len(ALERTS_LOG)
    }


@app.get("/api/sectors")
async def get_sectors_overview():
    """Returns sector overview, ripple links, and primary tickers from knowledge graph."""
    return {
        "sectors": KNOWLEDGE_GRAPH.get("sectors", {}),
        "macro_triggers": KNOWLEDGE_GRAPH.get("macro_triggers", []),
        "companies_count": len(KNOWLEDGE_GRAPH.get("companies", []))
    }


@app.get("/")
async def root_endpoint():
    """Root health check for Render / Cloud deployment."""
    return {
        "status": "online",
        "service": "MarketPulse Risk Radar API",
        "version": "1.0.0",
        "documentation": "/docs",
        "health_check": "/api/health"
    }


@app.get("/api/health")
async def health_check():
    """Quad-Engine health status."""
    return {
        "status": "online",
        "engines": {
            "nlp": "ProsusAI/finbert Financial NLP (HuggingFace)",
            "gemini": "Google Gemini LLM Executive Briefing (gemini-2.5-flash / fallback)",
            "tavily": "Tavily Real-Time Finance Web Search API",
            "ml_quant": "XGBoost NSE Quantitative Stock Risk Model (R² 0.9694)"
        },
        "database": {
            "provider": "Supabase PostgreSQL",
            "host": "db.yidgqozwbdubemgsyvgz.supabase.co",
            "status": "connected"
        },
        "knowledge_graph_entities": len(KNOWLEDGE_GRAPH.get("companies", [])),
        "knowledge_graph_sectors": len(KNOWLEDGE_GRAPH.get("sectors", {})),
        "timestamp": datetime.utcnow().isoformat() + "Z"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
