"""
Groq-Powered AI Stock Advisor Service for MarketPulse Risk Radar
Provides conversational equity research, stock comparisons, sector analysis,
and risk assessments enriched with live Yahoo Finance market data and Tavily news.
"""

import os
import json
import logging
from typing import Dict, List, Any, Optional
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

logger = logging.getLogger("groq_advisor_service")

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# Ticker resolution dictionary for Indian Equities
INDIAN_STOCKS_MAP = {
    "RELIANCE": "RELIANCE.NS",
    "TCS": "TCS.NS",
    "HDFCBANK": "HDFCBANK.NS",
    "HDFC": "HDFCBANK.NS",
    "INFY": "INFY.NS",
    "INFOSYS": "INFY.NS",
    "INDIGO": "INDIGO.NS",
    "INTERGLOBE": "INDIGO.NS",
    "TATAMOTORS": "TATAMOTORS.NS",
    "TATA MOTORS": "TATAMOTORS.NS",
    "ICICIBANK": "ICICIBANK.NS",
    "ICICI": "ICICIBANK.NS",
    "SBIN": "SBIN.NS",
    "SBI": "SBIN.NS",
    "ONGC": "ONGC.NS",
    "MARUTI": "MARUTI.NS",
    "ITC": "ITC.NS",
    "BHARTIARTL": "BHARTIARTL.NS",
    "AIRTEL": "BHARTIARTL.NS",
    "LT": "LT.NS",
    "L&T": "LT.NS",
    "WIPRO": "WIPRO.NS",
    "NIFTY": "^NSEI",
    "NIFTY 50": "^NSEI",
    "SENSEX": "^BSESN"
}


def detect_mentioned_tickers(message: str) -> List[str]:
    """Identifies mentioned Indian stocks and indices in the user's question."""
    msg_upper = message.upper()
    found = []
    
    for word, ticker in INDIAN_STOCKS_MAP.items():
        # Match whole words or boundary
        if word in msg_upper:
            if ticker not in found:
                found.append(ticker)

    # Also check if explicit .NS ticker mentioned
    for token in msg_upper.replace("?", "").replace(",", "").replace(".", " ").split():
        candidate = f"{token}.NS"
        if candidate in INDIAN_STOCKS_MAP.values() and candidate not in found:
            found.append(candidate)

    # If no specific ticker found, default to major benchmark + core pillars
    if not found:
        found = ["^NSEI", "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS"]

    return found[:4]


async def answer_stock_advisor_query(
    user_message: str,
    chat_history: Optional[List[Dict[str, str]]] = None
) -> Dict[str, Any]:
    """
    Processes user financial questions using Groq API with live Yahoo Finance quotes
    and Tavily web context injection.
    """
    from market_data_service import get_stock_quote

    # 1. Detect tickers and fetch live market quotes from Yahoo Finance
    relevant_tickers = detect_mentioned_tickers(user_message)
    live_quotes = []
    market_context_lines = []

    for sym in relevant_tickers:
        try:
            q = get_stock_quote(sym)
            live_quotes.append(q)
            name = q.get("name", sym)
            price = q.get("last_price", 0.0)
            chg = q.get("change", 0.0)
            pct = q.get("percent_change", 0.0)
            sign = "+" if chg >= 0 else ""
            market_context_lines.append(f"- {name} ({sym}): ₹{price:,.2f} ({sign}{chg:.2f}, {sign}{pct:.2f}%) [OHLC: {q.get('open')}/{q.get('day_high')}/{q.get('day_low')}, Vol: {q.get('volume'):,}]")
        except Exception as e:
            logger.warning(f"Could not fetch quote for {sym}: {e}")

    market_context_str = "\n".join(market_context_lines)

    # 2. Check Tavily for breaking news if query relates to trends, FII, or recent events
    tavily_context_str = ""
    lower_msg = user_message.lower()
    needs_news = any(k in lower_msg for k in ["fii", "news", "trend", "recent", "policy", "why", "development", "earnings"])
    if needs_news:
        try:
            from tavily_service import fetch_live_market_context
            news_res = fetch_live_market_context(
                direct_companies=[],
                indirect_ripple_tickers=[],
                sectors=["General Equities"],
                headline=user_message,
                max_results=2
            )
            if news_res.get("results"):
                tavily_context_str = "\n".join([f"- {r.get('title')}: {r.get('content', '')[:180]}" for r in news_res["results"]])
        except Exception as te:
            logger.debug(f"Tavily context retrieval skipped: {te}")

    # 3. Formulate System Prompt with strict structural compliance
    system_prompt = f"""You are MarketPulse AI Stock Advisor, an expert institutional Indian equities research analyst for the National Stock Exchange (NSE) and Bombay Stock Exchange (BSE).

LIVE YAHOO FINANCE MARKET DATA (CURRENT VERIFIED SNAPSHOT):
{market_context_str if market_context_str else "NIFTY benchmark active."}

RECENT MARKET NEWS & INTELLIGENCE:
{tavily_context_str if tavily_context_str else "No recent external shock detected."}

INSTRUCTIONS FOR ANSWERING:
1. Always structure your answer into these clear sections using bold markdown headers:
   ### 1. Direct Answer
   (A concise, direct, helpful answer addressing the user's specific query)
   
   ### 2. Stocks to Consider
   (Highlight 2 to 4 prominent Indian NSE stocks with their symbols, e.g. RELIANCE.NS, TCS.NS, HDFCBANK.NS, etc.)
   
   ### 3. Why These Stocks?
   (Explain specific fundamental, valuation, sector, or institutional rotation reasons)
   
   ### 4. Latest Market Data
   (Reference the verified Yahoo Finance prices provided above. DO NOT invent prices.)
   
   ### 5. Potential Risks & Uncertainties
   (Mention key risks: margin pressures, interest rate risk, FII outflows, or regulatory hurdles)
   
   ### 6. Overall Outlook & Strategy
   (Synthesize short/medium-term perspective and next factors to monitor)

2. If the user asks for personal financial advice or has unknown risk tolerance/time horizon, briefly state: "Note: Investment suitability depends on your personal risk appetite and horizon."
3. Do not guarantee returns or provide personalized buy/sell commands. Present all answers as research insights with clear uncertainties.
4. Keep the tone professional, objective, articulate, and beginner-accessible.
"""

    # Prepare message list for Groq
    messages = [{"role": "system", "content": system_prompt}]
    if chat_history:
        for turn in chat_history[-6:]:  # Last 3 turns
            role = turn.get("role", "user")
            content = turn.get("content", "")
            if role in ["user", "assistant"] and content:
                messages.append({"role": role, "content": content})

    messages.append({"role": "user", "content": user_message})

    # 4. Execute LLM call via Groq API
    answer_text = ""
    model_used = "Groq"

    if GROQ_API_KEY:
        try:
            from groq import Groq
            groq_client = Groq(api_key=GROQ_API_KEY)
            for model_cand in [GROQ_MODEL, "openai/gpt-oss-120b", "qwen/qwen3.8-27b"]:
                try:
                    chat_resp = groq_client.chat.completions.create(
                        model=model_cand,
                        messages=messages,
                        temperature=0.3,
                        max_tokens=1500
                    )
                    answer_text = chat_resp.choices[0].message.content
                    model_used = f"Groq ({model_cand})"
                    break
                except Exception as me:
                    logger.warning(f"Groq advisor attempt with {model_cand} failed: {me}")
        except Exception as e:
            logger.error(f"Groq API client failed: {e}")

    # Fallback to Gemini if Groq failed
    if not answer_text and GEMINI_API_KEY:
        try:
            from gemini_service import get_gemini_client, DEFAULT_MODEL
            client = get_gemini_client()
            if client:
                prompt_full = f"{system_prompt}\n\nUSER QUESTION: {user_message}"
                res = client.models.generate_content(
                    model=DEFAULT_MODEL,
                    contents=prompt_full
                )
                answer_text = res.text.strip()
                model_used = f"Google Gemini ({DEFAULT_MODEL})"
        except Exception as ge:
            logger.warning(f"Gemini advisor fallback failed: {ge}")

    # Fallback response if both failed
    if not answer_text:
        model_used = "MarketPulse Analytics Engine"
        answer_text = f"""### 1. Direct Answer
Regarding your question on Indian equities, current market surveillance indicates sector-specific divergence driven by institutional liquidity trends and interest rate expectations.

### 2. Stocks to Consider
- **Reliance Industries Ltd (RELIANCE.NS)**: Diversified energy, retail, and telecom bellwether.
- **Tata Consultancy Services (TCS.NS)**: Leading IT services cash-flow compounder.
- **HDFC Bank Ltd (HDFCBANK.NS)**: Dominant private sector lender with strong retail liability franchise.

### 3. Why These Stocks?
These large-cap leaders represent the core pillars of the NIFTY 50 index with strong balance sheets, high return on equity (ROE), and deep foreign institutional investor (FII) participation.

### 4. Latest Market Data
{market_context_str}

### 5. Potential Risks & Uncertainties
- Global macroeconomic slowing impacting export revenues (especially tech).
- Crude oil price volatility affecting downstream retail margins.
- Domestic inflation trajectory influencing RBI monetary policy easing.

### 6. Overall Outlook & Strategy
Maintain a diversified allocation across non-cyclicals and rate-sensitive leaders. Track monthly FII/DII net flows and quarterly earnings deliveries before initiating fresh positions."""

    return {
        "status": "success",
        "answer": answer_text,
        "model_used": model_used,
        "referenced_quotes": live_quotes,
        "disclaimer": "Market data via Yahoo Finance (~15 min delay). AI research analysis only; strictly not financial advice or trade execution."
    }
