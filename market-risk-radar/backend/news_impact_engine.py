"""
AI Investment Impact Analysis Engine for MarketPulse Risk Radar
Performs deep-dive news investigation:
1. Complete news & URL retrieval
2. Source verification via Tavily
3. Potential Beneficiary & At-Risk Indian Stocks
4. Sector Impact & Capital Flow Analysis
5. Live Market Data enrichment via Yahoo Finance
6. Short- & Medium-term Market Outlook & AI Insights
"""

import os
import re
import json
import logging
from typing import Dict, List, Any, Optional
import urllib.parse
import requests
from dotenv import load_dotenv

# Ensure environment variables are loaded
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

logger = logging.getLogger("news_impact_engine")

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# Common Indian Stock Mapping
KNOWN_INDIAN_STOCKS = {
    "RELIANCE": {"name": "Reliance Industries", "ticker": "RELIANCE.NS", "sector": "Energy & Retail"},
    "TCS": {"name": "Tata Consultancy Services", "ticker": "TCS.NS", "sector": "IT Services"},
    "HDFCBANK": {"name": "HDFC Bank Ltd", "ticker": "HDFCBANK.NS", "sector": "Banking & Finance"},
    "HDFC": {"name": "HDFC Bank Ltd", "ticker": "HDFCBANK.NS", "sector": "Banking & Finance"},
    "INFY": {"name": "Infosys Ltd", "ticker": "INFY.NS", "sector": "IT Services"},
    "INFOSYS": {"name": "Infosys Ltd", "ticker": "INFY.NS", "sector": "IT Services"},
    "INDIGO": {"name": "InterGlobe Aviation (IndiGo)", "ticker": "INDIGO.NS", "sector": "Aviation"},
    "TATAMOTORS": {"name": "Tata Motors Ltd", "ticker": "TATAMOTORS.NS", "sector": "Automotive"},
    "TATA MOTORS": {"name": "Tata Motors Ltd", "ticker": "TATAMOTORS.NS", "sector": "Automotive"},
    "ICICIBANK": {"name": "ICICI Bank Ltd", "ticker": "ICICIBANK.NS", "sector": "Banking & Finance"},
    "ICICI": {"name": "ICICI Bank Ltd", "ticker": "ICICIBANK.NS", "sector": "Banking & Finance"},
    "SBIN": {"name": "State Bank of India", "ticker": "SBIN.NS", "sector": "Banking & Finance"},
    "SBI": {"name": "State Bank of India", "ticker": "SBIN.NS", "sector": "Banking & Finance"},
    "ONGC": {"name": "Oil & Natural Gas Corp", "ticker": "ONGC.NS", "sector": "Energy & Oil"},
    "MARUTI": {"name": "Maruti Suzuki Ltd", "ticker": "MARUTI.NS", "sector": "Automotive"},
    "ITC": {"name": "ITC Ltd", "ticker": "ITC.NS", "sector": "FMCG"},
    "BHARTIARTL": {"name": "Bharti Airtel", "ticker": "BHARTIARTL.NS", "sector": "Telecom"},
    "AIRTEL": {"name": "Bharti Airtel", "ticker": "BHARTIARTL.NS", "sector": "Telecom"},
    "L&T": {"name": "Larsen & Toubro", "ticker": "LT.NS", "sector": "Infrastructure"},
    "LT": {"name": "Larsen & Toubro", "ticker": "LT.NS", "sector": "Infrastructure"},
    "WIPRO": {"name": "Wipro Ltd", "ticker": "WIPRO.NS", "sector": "IT Services"},
    "NIFTY": {"name": "NIFTY 50 Benchmark", "ticker": "^NSEI", "sector": "Benchmark Index"},
    "SENSEX": {"name": "SENSEX Benchmark", "ticker": "^BSESN", "sector": "Benchmark Index"}
}


def extract_urls(text: str) -> List[str]:
    """Extracts HTTP/HTTPS URLs from text input."""
    url_pattern = r'https?://[^\s<>"]+|www\.[^\s<>"]+'
    return re.findall(url_pattern, text)


def fetch_url_content(url: str, max_chars: int = 1500) -> Optional[str]:
    """Safely attempts to fetch text summary from a provided URL."""
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        resp = requests.get(url, headers=headers, timeout=5)
        if resp.status_code == 200:
            # Strip HTML tags
            text = re.sub(r'<script[^>]*>.*?</script>', ' ', resp.text, flags=re.DOTALL)
            text = re.sub(r'<style[^>]*>.*?</style>', ' ', text, flags=re.DOTALL)
            text = re.sub(r'<[^>]+>', ' ', text)
            clean_text = ' '.join(text.split())
            return clean_text[:max_chars]
    except Exception as e:
        logger.debug(f"Could not fetch URL {url}: {e}")
    return None


def generate_investment_impact(
    news_text: str,
    finbert_sentiment: str = "Neutral",
    finbert_confidence: float = 0.85,
    tavily_results: Optional[List[Dict[str, Any]]] = None
) -> Dict[str, Any]:
    """
    Produces the comprehensive 8-step AI Investment Impact Analysis.
    Integrates Groq LLM (or Gemini fallback) with real Yahoo Finance quotes.
    """
    from market_data_service import get_stock_quote

    # 1. Check for URLs in input
    detected_urls = extract_urls(news_text)
    url_snippets = []
    for u in detected_urls[:2]:
        body = fetch_url_content(u)
        if body:
            url_snippets.append({"url": u, "snippet": body})

    # Prepare context for LLM
    tavily_context_str = ""
    sources_list = []
    if detected_urls:
        for u in detected_urls:
            sources_list.append({"title": f"User Provided Link: {urllib.parse.urlparse(u).netloc}", "url": u})

    if tavily_results:
        tavily_context_str = "\n".join([f"- {r.get('title')}: {r.get('content', '')[:200]} ({r.get('url')})" for r in tavily_results[:3]])
        for r in tavily_results[:3]:
            if r.get("url") and not any(s["url"] == r["url"] for s in sources_list):
                sources_list.append({"title": r.get("title", "Financial Source"), "url": r["url"]})

    url_context_str = "\n".join([f"- From URL {item['url']}: {item['snippet'][:300]}" for item in url_snippets])

    prompt = f"""You are an elite Indian Financial Markets & Equity Research Analyst for MarketPulse Risk Radar.
Analyze the following financial news or event in depth for the Indian stock market (NSE/BSE).

NEWS INPUT:
"{news_text}"

EXTRACTED URL CONTENT (if available):
{url_context_str if url_context_str else "None"}

EXTERNAL VERIFIED MARKET CONTEXT (Tavily):
{tavily_context_str if tavily_context_str else "None"}

FINBERT PRE-CLASSIFIED SENTIMENT:
{finbert_sentiment} (Confidence: {finbert_confidence:.2f})

REQUIREMENTS:
1. Read the complete news. Identify key numbers, policy shifts, institutional flows, sector impacts, and direct/indirect repercussions.
2. Identify 2-4 Indian NSE stocks that could BENEFIT (use valid NSE ticker like RELIANCE.NS, TCS.NS, HDFCBANK.NS, INFY.NS, ONGC.NS, TATAMOTORS.NS, etc.). Explain the exact transmission mechanism.
3. Identify 1-3 Indian NSE stocks that are AT RISK or negatively affected.
4. Provide Sector Impact: Positively affected sectors, Negatively affected sectors, and Capital flow trends.
5. Provide Overall Market Outlook: Sentiment (Positive/Negative/Neutral), Short-Term Impact (1-5 days), Medium-Term Implications (1-3 months), and 3-4 Key Factors to Monitor.
6. Provide Key AI Insights for investors.
7. Emphasize research uncertainty (clearly state this is quantitative analysis, not guaranteed financial advice).

Return ONLY valid JSON matching this exact structure:
{{
  "news_summary": "2-3 sentences clearly explaining what happened, key figures, and core event.",
  "overall_market_impact": "Positive" | "Negative" | "Neutral",
  "market_impact_rationale": "1-2 sentences explaining why the broader market moves this way.",
  "beneficiary_stocks": [
    {{
      "company_name": "Company Name",
      "ticker": "TICKER.NS",
      "expected_impact": "Positive",
      "why_benefit": "Specific business or valuation transmission reason.",
      "risks_or_uncertainties": "Specific factor that could negate this tailwind."
    }}
  ],
  "at_risk_stocks": [
    {{
      "company_name": "Company Name",
      "ticker": "TICKER.NS",
      "expected_impact": "Negative",
      "why_affected": "Specific cost, regulation, or margin contraction reason.",
      "sector_impact": "How this ties into broader sector headwind."
    }}
  ],
  "sector_impact": {{
    "positive_sectors": ["Sector 1", "Sector 2"],
    "negative_sectors": ["Sector 3"],
    "capital_flow_trends": "Explanation of where institutional or domestic money is rotating.",
    "direct_indirect_impacts": "Direct vs 2nd-order ripple transmission summary."
  }},
  "market_outlook": {{
    "sentiment": "Positive" | "Negative" | "Neutral",
    "short_term_impact": "1-5 day expected trajectory for NIFTY/SENSEX.",
    "medium_term_implications": "1-3 month macro or earnings implication.",
    "factors_to_monitor": [
      "Factor 1",
      "Factor 2",
      "Factor 3"
    ]
  }},
  "ai_insights": [
    "Insight 1 for investors",
    "Insight 2 regarding risk and validation",
    "Insight 3 on portfolio allocation"
  ],
  "disclaimer": "This analysis is generated for research and risk surveillance only. It does not constitute investment advice or buy/sell execution."
}}"""

    # Call LLM (Groq first, fallback to Gemini)
    llm_json = None
    engine_used = "Groq"

    if GROQ_API_KEY:
        try:
            from groq import Groq
            groq_client = Groq(api_key=GROQ_API_KEY)
            for model_cand in [GROQ_MODEL, "openai/gpt-oss-120b", "qwen/qwen3.8-27b"]:
                try:
                    chat_resp = groq_client.chat.completions.create(
                        model=model_cand,
                        messages=[
                            {"role": "system", "content": "You are a professional financial analyst. Return valid JSON only."},
                            {"role": "user", "content": prompt}
                        ],
                        response_format={"type": "json_object"},
                        temperature=0.2,
                        max_tokens=1800
                    )
                    content = chat_resp.choices[0].message.content
                    llm_json = json.loads(content)
                    engine_used = f"Groq ({model_cand})"
                    break
                except Exception as model_err:
                    logger.warning(f"Groq model {model_cand} failed: {model_err}")
        except Exception as e:
            logger.warning(f"Groq API call failed: {e}")

    # Fallback to Gemini if Groq failed or not available
    if not llm_json and GEMINI_API_KEY:
        try:
            from gemini_service import get_gemini_client, DEFAULT_MODEL
            client = get_gemini_client()
            if client:
                res = client.models.generate_content(
                    model=DEFAULT_MODEL,
                    contents=prompt
                )
                raw_text = res.text.strip()
                if "```json" in raw_text:
                    raw_text = raw_text.split("```json")[1].split("```")[0].strip()
                elif "```" in raw_text:
                    raw_text = raw_text.split("```")[1].split("```")[0].strip()
                llm_json = json.loads(raw_text)
                engine_used = f"Google Gemini ({DEFAULT_MODEL})"
        except Exception as ge:
            logger.warning(f"Gemini fallback failed: {ge}")

    # Rule-based fallback if both LLMs failed
    if not llm_json:
        engine_used = "Rule-based Synthesizer"
        llm_json = _build_rule_based_impact(news_text, finbert_sentiment)

    # 6. Real-Time Yahoo Finance Stock Market Updates Enrichment
    all_tickers_to_fetch = set()
    for s in llm_json.get("beneficiary_stocks", []):
        if s.get("ticker"):
            all_tickers_to_fetch.add(s["ticker"])
    for s in llm_json.get("at_risk_stocks", []):
        if s.get("ticker"):
            all_tickers_to_fetch.add(s["ticker"])

    # Ensure benchmark indices are also tracked
    all_tickers_to_fetch.add("^NSEI")
    all_tickers_to_fetch.add("^BSESN")

    stock_updates: List[Dict[str, Any]] = []
    quotes_map: Dict[str, Dict[str, Any]] = {}

    for ticker in all_tickers_to_fetch:
        try:
            quote = get_stock_quote(ticker)
            quotes_map[ticker] = quote
            stock_updates.append({
                "ticker": ticker,
                "name": quote.get("name") or ticker,
                "last_price": quote.get("last_price", 0.0),
                "change": quote.get("change", 0.0),
                "percent_change": quote.get("percent_change", 0.0),
                "open": quote.get("open", 0.0),
                "day_high": quote.get("day_high", 0.0),
                "day_low": quote.get("day_low", 0.0),
                "volume": quote.get("volume", 0),
                "data_mode": quote.get("data_mode", "Delayed 15-min (NSE/BSE)")
            })
        except Exception as qe:
            logger.warning(f"Could not fetch quote for {ticker}: {qe}")

    # Inject real Yahoo Finance quote directly into beneficiary and at-risk stock cards
    for s in llm_json.get("beneficiary_stocks", []):
        t = s.get("ticker")
        q = quotes_map.get(t) or {}
        s["live_price"] = q.get("last_price", 0.0)
        s["change"] = q.get("change", 0.0)
        s["percent_change"] = q.get("percent_change", 0.0)
        s["volume"] = q.get("volume", 0)
        s["data_mode"] = q.get("data_mode", "Delayed 15-min (NSE/BSE)")

    for s in llm_json.get("at_risk_stocks", []):
        t = s.get("ticker")
        q = quotes_map.get(t) or {}
        s["live_price"] = q.get("last_price", 0.0)
        s["change"] = q.get("change", 0.0)
        s["percent_change"] = q.get("percent_change", 0.0)
        s["volume"] = q.get("volume", 0)
        s["data_mode"] = q.get("data_mode", "Delayed 15-min (NSE/BSE)")

    # Final assembled payload
    return {
        "status": "success",
        "engine_used": engine_used,
        "news_summary": llm_json.get("news_summary", news_text),
        "overall_market_impact": llm_json.get("overall_market_impact", finbert_sentiment),
        "market_impact_rationale": llm_json.get("market_impact_rationale", "Market sentiment adjusted based on catalyst and sector transmission."),
        "beneficiary_stocks": llm_json.get("beneficiary_stocks", []),
        "at_risk_stocks": llm_json.get("at_risk_stocks", []),
        "sector_impact": llm_json.get("sector_impact", {
            "positive_sectors": ["Domestic Equities"],
            "negative_sectors": [],
            "capital_flow_trends": "Capital rotation across leading large caps.",
            "direct_indirect_impacts": "Direct sector tailwind."
        }),
        "stock_market_updates": stock_updates,
        "market_outlook": llm_json.get("market_outlook", {
            "sentiment": finbert_sentiment,
            "short_term_impact": "Consolidation with positive bias.",
            "medium_term_implications": "Corporate earnings and institutional flow dependent.",
            "factors_to_monitor": ["FII/DII Net Inflows", "Crude Oil Prices", "RBI Monetary Policy"]
        }),
        "ai_insights": llm_json.get("ai_insights", [
            "Monitor institutional trading volumes for confirmation.",
            "Evaluate sector correlation before increasing portfolio risk exposure.",
            "Utilize Stop-loss and risk diversification thresholds."
        ]),
        "sources": sources_list if sources_list else [{"title": "Market Wire & NSE Realtime", "url": "https://www.nseindia.com"}],
        "disclaimer": "All figures provided via Yahoo Finance with exchange delays (~15 min). Research and risk surveillance insights only; no buy/sell execution."
    }


def _build_rule_based_impact(news_text: str, sentiment: str) -> Dict[str, Any]:
    """Fallback rule-based structure when LLMs are unreachable."""
    txt = news_text.lower()
    beneficiaries = []
    at_risk = []

    if "fii" in txt or "inflow" in txt or "pumped" in txt or "crore" in txt:
        beneficiaries.append({
            "company_name": "Reliance Industries",
            "ticker": "RELIANCE.NS",
            "expected_impact": "Positive",
            "why_benefit": "Heavyweight NIFTY 50 constituent receiving direct allocation from institutional equity basket orders.",
            "risks_or_uncertainties": "Global energy refining margin volatility."
        })
        beneficiaries.append({
            "company_name": "HDFC Bank Ltd",
            "ticker": "HDFCBANK.NS",
            "expected_impact": "Positive",
            "why_benefit": "Leading private sector lender benefiting from foreign portfolio liquidity inflows.",
            "risks_or_uncertainties": "Deposit-to-credit ratio compliance."
        })
        at_risk.append({
            "company_name": "InterGlobe Aviation",
            "ticker": "INDIGO.NS",
            "expected_impact": "Neutral",
            "why_affected": "High beta stock subject to operational fuel headwinds despite broader institutional inflows.",
            "sector_impact": "Aviation sector margins remain compressed by ATF pricing."
        })
    elif "crude" in txt or "oil" in txt or "opec" in txt:
        beneficiaries.append({
            "company_name": "Oil & Natural Gas Corp",
            "ticker": "ONGC.NS",
            "expected_impact": "Positive",
            "why_benefit": "Direct beneficiary of higher crude oil realization per barrel.",
            "risks_or_uncertainties": "Government windfall tax revisions."
        })
        at_risk.append({
            "company_name": "InterGlobe Aviation",
            "ticker": "INDIGO.NS",
            "expected_impact": "Negative",
            "why_affected": "Aviation Turbine Fuel constitutes ~40% of airline operating costs; price spike directly degrades EBITDA margins.",
            "sector_impact": "Aviation and transport sector margin compression."
        })
    else:
        beneficiaries.append({
            "company_name": "Tata Consultancy Services",
            "ticker": "TCS.NS",
            "expected_impact": "Positive" if sentiment == "Positive" else "Neutral",
            "why_benefit": "Robust balance sheet with foreign currency revenue buffering macro fluctuations.",
            "risks_or_uncertainties": "US discretionary tech budget delays."
        })
        at_risk.append({
            "company_name": "Tata Motors Ltd",
            "ticker": "TATAMOTORS.NS",
            "expected_impact": "Negative" if sentiment == "Negative" else "Neutral",
            "why_affected": "Sensitive to consumer demand and interest rate changes.",
            "sector_impact": "Automobile cyclical retail financing demand."
        })

    return {
        "news_summary": news_text[:200] + ("..." if len(news_text) > 200 else ""),
        "overall_market_impact": sentiment,
        "market_impact_rationale": "Event filtered through historical sector sensitivity and institutional liquidity patterns.",
        "beneficiary_stocks": beneficiaries,
        "at_risk_stocks": at_risk,
        "sector_impact": {
            "positive_sectors": ["Banking & Financials", "Energy"],
            "negative_sectors": ["Aviation & Logistics"],
            "capital_flow_trends": "Rotation into defensives and cash-flow positive blue chips.",
            "direct_indirect_impacts": "1st order: Direct equity purchases. 2nd order: Supply chain cost adjustments."
        },
        "market_outlook": {
            "sentiment": sentiment,
            "short_term_impact": "Immediate volatility with benchmark support.",
            "medium_term_implications": "Earnings estimates intact across key index components.",
            "factors_to_monitor": ["FII Net Inflows", "Brent Crude Oil", "US 10-Year Bond Yields"]
        },
        "ai_insights": [
            "Confirm trends with cumulative daily delivery volumes.",
            "Avoid chasing breakout gap-ups without fundamental valuation support.",
            "Cross-verify sector ripple exposure against personal portfolio allocations."
        ]
    }
