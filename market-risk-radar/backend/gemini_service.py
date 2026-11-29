"""
Gemini Risk Synthesis Service for MarketPulse Risk Radar
Provides institutional executive risk intelligence, transmission domino analysis,
and actionable portfolio hedging recommendations using Google Gemini LLM API.
"""

import os
import json
import logging
from typing import Dict, List, Any, Optional
from dotenv import load_dotenv

# Ensure environment variables are loaded
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

logger = logging.getLogger("gemini_service")
logging.basicConfig(level=logging.INFO)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
DEFAULT_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

# Candidate models in priority order
MODEL_FALLBACKS = [
    DEFAULT_MODEL,
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-2.5-flash",
    "gemini-1.5-flash"
]

_GENAI_CLIENT = None
_WORKING_MODEL = None

def get_gemini_client():
    """Initializes and caches the Google GenAI client."""
    global _GENAI_CLIENT
    if _GENAI_CLIENT is not None:
        return _GENAI_CLIENT

    if not GEMINI_API_KEY:
        logger.warning("GEMINI_API_KEY not configured in environment.")
        return None

    try:
        from google import genai
        _GENAI_CLIENT = genai.Client(api_key=GEMINI_API_KEY)
        logger.info("Google GenAI client initialized successfully.")
        return _GENAI_CLIENT
    except Exception as e:
        logger.error(f"Failed to initialize google.genai Client: {e}")
        return None


def generate_executive_risk_brief(
    headline: str,
    sentiment: str,
    risk_category: str,
    risk_score: float,
    direct_companies: List[Dict[str, Any]],
    ripple_tickers: List[Dict[str, Any]],
    tavily_context: Optional[Dict[str, Any]] = None,
    xgb_forecast: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Generates an institutional executive risk brief synthesizing:
      1. FinBERT sentiment & classification
      2. 2nd-order ripple transmission
      3. Tavily real-time web finance context
      4. XGBoost Quantitative next-day price forecast
    """
    global _WORKING_MODEL
    direct_str = ", ".join([f"{c.get('name', c.get('ticker', ''))} ({c.get('ticker', '')})" for c in direct_companies]) or "Macro / Broad Market"
    ripple_str = ", ".join([
        f"{r.get('ticker', '')} ({r.get('relationship', r.get('reason', 'Contagion link'))})"
        for r in ripple_tickers
    ]) or "None identified"
    
    tavily_summary = ""
    articles = (tavily_context or {}).get("results") or (tavily_context or {}).get("articles") or []
    if articles:
        headlines = [f"- {a.get('title', '')} ({a.get('url', 'Web')})" for a in articles[:3]]
        tavily_summary = "\n".join(headlines)
    
    xgb_summary = ""
    predictions = (xgb_forecast or {}).get("predictions") or []
    if predictions:
        preds = []
        for p in predictions[:3]:
            cur = p.get('current_close', p.get('current_price', 0.0))
            tgt = p.get('predicted_next_close', p.get('predicted_price', 0.0))
            ret = p.get('predicted_return_pct', p.get('predicted_change_pct', 0.0))
            lbl = p.get('ml_risk_label', p.get('forecast_direction', 'NEUTRAL'))
            sc = p.get('ml_risk_score', 5.0)
            preds.append(f"- {p.get('ticker')}: Current ₹{cur}, ML Target ₹{tgt} ({ret:+.2f}%), ML Risk: {lbl} ({sc}/10)")
        xgb_summary = "\n".join(preds)

    prompt = f"""You are the Chief Risk Officer and Senior Quantitative Strategist at an institutional hedge fund.
Analyze this financial market event and synthesize an executive-level risk intelligence brief.

[EVENT DETAILS]
- Headline: "{headline}"
- FinBERT Sentiment: {sentiment} (Risk Category: {risk_category}, Severity: {risk_score}/10)
- Directly Impacted Entities: {direct_str}
- 2nd-Order Ripple Domino Tickers: {ripple_str}

[LIVE WEB CONTEXT (Tavily Finance)]
{tavily_summary or "No real-time web articles found."}

[QUANTITATIVE ML FORECAST (XGBoost Stock Engine)]
{xgb_summary or "No quant predictions computed."}

Please output a strictly valid JSON response with these exact keys:
{{
  "executive_summary": "2-3 sentences concise strategic overview of the market event and its core business impact.",
  "ripple_transmission": "1-2 sentences explaining how this event transmits to indirect/ripple companies or broader sector.",
  "hedging_strategy": "1-2 sentences with concrete hedging/portfolio action (e.g. options collars, sector rebalancing, volatility hedge).",
  "institutional_risk_level": "LOW" | "MODERATE" | "HIGH" | "CRITICAL",
  "key_drivers": ["bullet 1", "bullet 2", "bullet 3"]
}}
Return ONLY JSON. Do not wrap in markdown backticks or add any other text.
"""

    client = get_gemini_client()
    if client:
        models_to_try = [_WORKING_MODEL] if _WORKING_MODEL else MODEL_FALLBACKS
        for model_name in models_to_try:
            try:
                logger.info(f"Invoking Gemini with model: {model_name}...")
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt
                )
                raw_text = response.text.strip()
                # Clean any markdown code blocks
                if raw_text.startswith("```json"):
                    raw_text = raw_text[7:]
                if raw_text.startswith("```"):
                    raw_text = raw_text[3:]
                if raw_text.endswith("```"):
                    raw_text = raw_text[:-3]
                raw_text = raw_text.strip()
                
                parsed = json.loads(raw_text)
                parsed["model_used"] = model_name
                parsed["status"] = "success"
                _WORKING_MODEL = model_name
                return parsed
            except Exception as e:
                logger.warning(f"Gemini call with {model_name} failed: {e}")
                if _WORKING_MODEL == model_name:
                    _WORKING_MODEL = None
                continue

    # Heuristic / deterministic institutional fallback
    logger.info("Using institutional heuristic fallback for Gemini executive brief.")
    return _generate_fallback_brief(
        headline=headline,
        sentiment=sentiment,
        risk_category=risk_category,
        risk_score=risk_score,
        direct_companies=direct_companies,
        ripple_tickers=ripple_tickers,
        xgb_forecast=xgb_forecast
    )


def _generate_fallback_brief(
    headline: str,
    sentiment: str,
    risk_category: str,
    risk_score: float,
    direct_companies: List[Dict[str, Any]],
    ripple_tickers: List[Dict[str, Any]],
    xgb_forecast: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """Provides high-quality deterministic fallback if Gemini is offline or rate-limited."""
    primary_entity = direct_companies[0].get("name", direct_companies[0].get("ticker", "Equities")) if direct_companies else "Broader Indian Equities"
    ripple_names = [r.get("ticker", "") for r in ripple_tickers[:2]]
    ripple_clause = f" Domino risk extends to {', '.join(ripple_names)} via supply chain and sectoral linkages." if ripple_names else ""

    if sentiment == "Negative":
        risk_lvl = "CRITICAL" if risk_score >= 8.0 else ("HIGH" if risk_score >= 6.0 else "MODERATE")
        exec_sum = f"Adverse regulatory and operational headwind detected for {primary_entity}. FinBERT rates severity at {risk_score:.1f}/10 under '{risk_category}'.{ripple_clause}"
        trans = f"Negative cashflow sensitivity cascades through sector peers and downstream counterparties, elevating short-term implied volatility."
        hedge = f"Recommend delta-hedging long equity positions, buying protective put spreads or shorting related sector index futures."
        drivers = [
            f"Adverse market headline impacting {primary_entity}",
            f"FinBERT negative probability skew of {risk_score:.1f}/10",
            f"Ripple exposure across {len(ripple_tickers)} correlated entities"
        ]
    elif sentiment == "Positive":
        risk_lvl = "LOW"
        exec_sum = f"Constructive growth catalyst announced for {primary_entity}. Sentiment and margin expansion projections support near-term earnings acceleration.{ripple_clause}"
        trans = f"Positive demand signals create favorable spillover across supply chain vendors and sector peers."
        hedge = f"Capitalize via bull call spreads or increasing tactical portfolio weights while maintaining trailing stop-losses."
        drivers = [
            f"Positive growth milestone for {primary_entity}",
            "Favorable risk-reward profile across sector peers",
            "Sustained order book and operational momentum"
        ]
    else:
        risk_lvl = "MODERATE"
        exec_sum = f"Neutral corporate update for {primary_entity} with limited immediate asymmetric risk. Model calibrates neutral risk score at {risk_score:.1f}/10."
        trans = f"Sector ripple propagation remains contained with minimal second-order volatility expected."
        hedge = f"Maintain neutral gamma exposure and monitor incoming macro disclosures for directional confirmation."
        drivers = [
            f"Routine operational or governance announcement",
            "Balanced risk metrics across peer group",
            "No immediate supply chain disruption identified"
        ]

    return {
        "executive_summary": exec_sum,
        "ripple_transmission": trans,
        "hedging_strategy": hedge,
        "institutional_risk_level": risk_lvl,
        "key_drivers": drivers,
        "model_used": "Deterministic Institutional Heuristic",
        "status": "fallback"
    }
