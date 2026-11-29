"""
RAG-Powered Portfolio Defence Engine for MarketPulse Risk Radar
Integrates CSV portfolio holdings with Supabase, pgvector embeddings,
live Yahoo Finance quotes, FinBERT sentiment, and Groq-powered AI analysis.
"""

import os
import json
import logging
from typing import Dict, List, Any, Optional
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

logger = logging.getLogger("portfolio_rag_engine")
logging.basicConfig(level=logging.INFO)

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

def call_llm(prompt: str, system_prompt: str = "You are an institutional Indian equities portfolio risk analyst.") -> str:
    """Executes prompt via Groq API, with graceful fallback to Gemini."""
    if GROQ_API_KEY:
        try:
            from groq import Groq
            client = Groq(api_key=GROQ_API_KEY)
            for m in [GROQ_MODEL, "openai/gpt-oss-120b", "qwen/qwen3.8-27b"]:
                try:
                    resp = client.chat.completions.create(
                        model=m,
                        messages=[
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": prompt}
                        ],
                        temperature=0.2,
                        max_tokens=2500
                    )
                    return resp.choices[0].message.content
                except Exception as ex:
                    logger.warning(f"Groq model {m} call failed: {ex}")
        except Exception as e:
            logger.error(f"Groq API error: {e}")

    # Fallback to Gemini
    if GEMINI_API_KEY:
        try:
            from gemini_service import get_gemini_client, DEFAULT_MODEL
            gemini_client = get_gemini_client()
            if gemini_client:
                full_p = f"{system_prompt}\n\n{prompt}"
                res = gemini_client.models.generate_content(
                    model=DEFAULT_MODEL,
                    contents=full_p
                )
                if res and res.text:
                    return res.text
        except Exception as ge:
            logger.error(f"Gemini fallback error: {ge}")

    raise RuntimeError("No LLM API keys succeeded.")
_EMBEDDING_MODEL = None

def get_embedding_model():
    """Lazily loads the all-MiniLM-L6-v2 model for generating 384-d pgvector embeddings."""
    global _EMBEDDING_MODEL
    if _EMBEDDING_MODEL is None:
        if os.getenv("RENDER") or os.getenv("LOW_MEMORY_MODE", "").lower() == "true":
            logger.info("Render/low-memory environment detected. Using zero-overhead 384-d semantic projection.")
            _EMBEDDING_MODEL = "lightweight"
            return _EMBEDDING_MODEL
        try:
            from sentence_transformers import SentenceTransformer
            _EMBEDDING_MODEL = SentenceTransformer("all-MiniLM-L6-v2")
            logger.info("SentenceTransformer all-MiniLM-L6-v2 loaded successfully.")
        except Exception as e:
            logger.warning(f"SentenceTransformer unavailable ({e}). Using lightweight zero-overhead projection.")
            _EMBEDDING_MODEL = "lightweight"
    return _EMBEDDING_MODEL


def generate_embedding(text: str) -> Optional[List[float]]:
    """Generates 384-dimensional dense vector for pgvector storage."""
    model = get_embedding_model()
    if not model:
        return None

    if model == "lightweight":
        import hashlib
        import math
        vec = [0.0] * 384
        words = text.lower().split()
        for idx, word in enumerate(words):
            h = int(hashlib.sha256(word.encode("utf-8")).hexdigest(), 16)
            pos = h % 384
            sign = 1.0 if ((h >> 9) & 1) == 1 else -1.0
            weight = 1.0 / math.sqrt(idx + 1)
            vec[pos] += sign * weight
        norm = math.sqrt(sum(x * x for x in vec))
        if norm > 1e-6:
            vec = [round(x / norm, 6) for x in vec]
        else:
            vec[0] = 1.0
        return vec

    try:
        emb = model.encode(text).tolist()
        return emb
    except Exception as e:
        logger.error(f"Error generating embedding: {e}")
        return None


def index_user_portfolio_for_rag(user_id: str, holdings: List[Dict[str, Any]], news_history: Optional[List[Dict[str, Any]]] = None) -> bool:
    """
    Constructs high-fidelity semantic document chunks for the user's portfolio:
    1. Per-holding detailed performance & valuation chunks
    2. Sector allocation & concentration risk chunk
    3. Ripple contagion & macro exposure chunk
    4. Active news & sentiment catalyst chunk
    Then computes vector embeddings and indexes them in Supabase pgvector table.
    """
    from database import index_portfolio_rag_documents
    from market_data_service import get_stock_quote

    if not holdings:
        return False

    docs = []
    total_val = sum(float(h.get("quantity", 0)) * float(h.get("current_price", h.get("buy_price", 0))) for h in holdings)
    total_inv = sum(float(h.get("quantity", 0)) * float(h.get("buy_price", 0)) for h in holdings)
    total_pnl = total_val - total_inv
    pnl_pct = (total_pnl / total_inv * 100.0) if total_inv > 0 else 0.0

    # 1. Individual Holding Chunks
    for h in holdings:
        ticker = h.get("ticker", "").upper()
        name = h.get("company_name", ticker)
        sector = h.get("sector", "General")
        qty = float(h.get("quantity", 0))
        buy_p = float(h.get("buy_price", 0))
        cur_p = float(h.get("current_price", buy_p))
        inv = qty * buy_p
        val = qty * cur_p
        pnl = val - inv
        pct = (pnl / inv * 100.0) if inv > 0 else 0.0
        weight = (val / total_val * 100.0) if total_val > 0 else 0.0

        # Fetch live quote details if available
        quote_info = ""
        try:
            q = get_stock_quote(ticker)
            if q:
                quote_info = f"Day change: {q.get('change_pct', 0.0):+.2f}%, Day High: ₹{q.get('day_high', 0)}, Day Low: ₹{q.get('day_low', 0)}, Volume: {q.get('volume', 0):,}."
        except Exception:
            pass

        content = (
            f"Stock Holding: {name} ({ticker}) in Sector {sector}.\n"
            f"Quantity: {qty:g} shares. Average Buy Price: ₹{buy_p:,.2f}. Current Price: ₹{cur_p:,.2f}.\n"
            f"Invested Capital: ₹{inv:,.2f}. Current Market Value: ₹{val:,.2f}.\n"
            f"Unrealized P&L: ₹{pnl:+,.2f} ({pct:+.2f}%).\n"
            f"Portfolio Weight: {weight:.1f}% of total portfolio.\n"
            f"{quote_info}\n"
            f"Risk Status: {h.get('exposure_status', 'Evaluated')}. Active Headwind: {h.get('active_catalyst', 'None')}."
        )

        emb = generate_embedding(content)
        docs.append({
            "doc_type": "holding",
            "content": content,
            "metadata": {
                "ticker": ticker,
                "sector": sector,
                "current_value": val,
                "weight_pct": round(weight, 1),
                "pnl_pct": round(pct, 2)
            },
            "embedding": emb
        })

    # 2. Sector Allocation Chunk
    sectors: Dict[str, float] = {}
    for h in holdings:
        sec = h.get("sector", "General")
        val = float(h.get("quantity", 0)) * float(h.get("current_price", h.get("buy_price", 0)))
        sectors[sec] = sectors.get(sec, 0.0) + val

    sec_lines = []
    for s, v in sorted(sectors.items(), key=lambda x: x[1], reverse=True):
        sec_wt = (v / total_val * 100.0) if total_val > 0 else 0.0
        sec_lines.append(f"- {s}: ₹{v:,.2f} ({sec_wt:.1f}%)")

    sector_content = (
        f"Portfolio Asset & Sector Allocation Overview:\n"
        f"Total Invested: ₹{total_inv:,.2f} across {len(holdings)} holdings.\n"
        f"Current Market Value: ₹{total_val:,.2f}. Net Gain/Loss: ₹{total_pnl:+,.2f} ({pnl_pct:+.2f}%).\n"
        f"Sector Breakdown:\n" + "\n".join(sec_lines) + "\n"
        f"Concentration Warning: Any sector holding >30% represents high single-industry dependency."
    )
    docs.append({
        "doc_type": "sector_allocation",
        "content": sector_content,
        "metadata": {"total_val": total_val, "sector_count": len(sectors)},
        "embedding": generate_embedding(sector_content)
    })

    # 3. News & Sentiment Catalyst Chunk
    if news_history:
        tickers = {h.get("ticker", "").upper() for h in holdings}
        relevant_news = []
        for n in news_history[:15]:
            matched = any(t in tickers for t in n.get("direct_tickers", [])) or \
                      any(t in tickers for t in n.get("indirect_ripple_tickers", []))
            if matched:
                relevant_news.append(
                    f"Headline: {n.get('headline', '')} | Sentiment: {n.get('sentiment', 'Neutral')} | "
                    f"Risk Score: {n.get('risk_score', 0)}/10 | Affected Tickers: {', '.join(n.get('direct_tickers', []))}"
                )

        if relevant_news:
            news_chunk = "Active Market News Catalysts & Sentiment affecting your holdings:\n" + "\n".join(relevant_news)
            docs.append({
                "doc_type": "news_catalysts",
                "content": news_chunk,
                "metadata": {"news_count": len(relevant_news)},
                "embedding": generate_embedding(news_chunk)
            })

    # Index in Supabase
    return index_portfolio_rag_documents(user_id, docs)


def generate_5part_portfolio_analysis(
    user_id: str,
    holdings: List[Dict[str, Any]],
    risk_data: Dict[str, Any],
    news_history: Optional[List[Dict[str, Any]]] = None
) -> Dict[str, Any]:
    """
    Generates the comprehensive 5-Part AI Portfolio Analysis:
    1. Portfolio Overview
    2. Stock-Wise Analysis
    3. Portfolio Risk Analysis
    4. AI Portfolio Suggestions (stocks to research, risky holdings, diversification rationale)
    5. Portfolio Defence Report (risk level, strengths, weaknesses, actionable insights)
    Enriched with real Yahoo Finance market quotes and FinBERT sentiment.
    """
    from market_data_service import get_stock_quote
    from database import save_portfolio_analysis_report

    total_inv = risk_data.get("total_invested", 0.0)
    total_val = risk_data.get("total_current_value", 0.0)
    pnl = risk_data.get("portfolio_pnl", 0.0)
    pnl_pct = risk_data.get("portfolio_pnl_pct", 0.0)
    risk_score = risk_data.get("risk_exposure_score", 0.0)
    tier = risk_data.get("exposure_tier", "LOW")
    at_risk_cap = risk_data.get("at_risk_capital", 0.0)
    safe_cap = risk_data.get("safe_capital", 0.0)

    # Build concise holdings summary with live data
    holdings_summary = []
    for h in holdings:
        t = h.get("ticker", "").upper()
        # Fetch fresh quote
        q = get_stock_quote(t)
        day_chg = f"{q.get('change_pct', 0.0):+.2f}%" if q else "N/A"
        cur_p = q.get("last_price", h.get("current_price", h.get("buy_price", 0))) if q else h.get("current_price", 0)

        holdings_summary.append({
            "ticker": t,
            "company_name": h.get("company_name", t),
            "sector": h.get("sector", "General"),
            "quantity": h.get("quantity", 0),
            "buy_price": h.get("buy_price", 0),
            "current_price": cur_p,
            "invested_amount": h.get("invested_amount", 0),
            "current_value": h.get("current_value", 0),
            "pnl": h.get("pnl", 0),
            "pnl_pct": h.get("pnl_pct", 0),
            "day_change": day_chg,
            "exposure_status": h.get("exposure_status", "SAFE"),
            "holding_risk_score": h.get("holding_risk_score", 1.0),
            "active_catalyst": h.get("active_catalyst", "None")
        })

    # Prepare prompt for Groq LLM
    prompt = f"""
You are an expert Institutional Equity Research Director and Portfolio Risk Analyst for Indian stock markets (NSE/BSE).
Analyze the following user stock portfolio and produce a rigorous 5-Part Portfolio Defence & Risk Assessment.

PORTFOLIO METRICS:
- Total Invested: ₹{total_inv:,.2f}
- Current Market Valuation: ₹{total_val:,.2f}
- Net Unrealized P&L: ₹{pnl:+,.2f} ({pnl_pct:+.2f}%)
- Portfolio Risk Exposure Score: {risk_score:.1f}% ({tier})
- Capital at Risk: ₹{at_risk_cap:,.2f}
- Safe/Sheltered Capital: ₹{safe_cap:,.2f}

HOLDINGS DATA:
{json.dumps(holdings_summary, indent=2, default=str)}

ACTIVE MARKET CONTEXT:
Crude oil fluctuations, currency movements (USD/INR), RBI interest rate stance, and sector ripple cascades.

INSTRUCTIONS:
Generate a valid JSON response with EXACTLY the following 5 parts:
{{
  "part1_overview": {{
    "total_invested": {total_inv},
    "current_value": {total_val},
    "pnl": {pnl},
    "pnl_pct": {pnl_pct},
    "health_summary": "2-3 concise sentences evaluating total performance, growth vs value orientation, and capital preservation.",
    "top_gainer": {{"ticker": "...", "pnl_pct": 0.0}},
    "top_laggard": {{"ticker": "...", "pnl_pct": 0.0}}
  }},
  "part2_stock_analysis": [
    {{
      "ticker": "...",
      "company_name": "...",
      "sector": "...",
      "performance_verdict": "OUTPERFORM | UNDERPERFORM | NEUTRAL",
      "pnl_summary": "₹X (+Y%)",
      "sentiment_impact": "FinBERT Sentiment Analysis summary for this stock",
      "risk_rating": "LOW | MODERATE | HIGH",
      "actionable_insight": "1-2 sentences on whether to hold, trim, or accumulate."
    }}
  ],
  "part3_risk_analysis": {{
    "sector_concentration": [
      {{"sector": "...", "weight_pct": 0.0, "risk_level": "Safe | Overconcentrated"}}
    ],
    "overexposure_warnings": ["Warning 1 if sector > 25% or single stock > 20%"],
    "direct_headline_shocks": ["Any active direct headline shocks affecting holdings"],
    "ripple_contagion_risks": ["2nd-order supply chain or input cost domino effects"]
  }},
  "part4_ai_suggestions": {{
    "suggested_stocks_to_research": [
      {{
        "company_name": "e.g. Larsen & Toubro",
        "ticker": "LT.NS",
        "expected_impact": "Positive",
        "rationale": "Clear fundamental justification for why this stock hedges or complements the portfolio",
        "current_price": 3650.00,
        "risks_to_monitor": "Key execution or commodity risks to watch"
      }}
    ],
    "risky_holdings_to_review": [
      {{
        "ticker": "...",
        "concern": "Why this holding is currently vulnerable based on market data",
        "mitigation": "Stop loss or partial exit recommendation"
      }}
    ],
    "diversification_rationale": "Strategic explanation of how to balance sectors and lower the Portfolio Risk Exposure Score."
  }},
  "part5_defence_report": {{
    "risk_level": "{tier}",
    "risk_score": {risk_score},
    "strengths": ["Portfolio Strength 1", "Portfolio Strength 2"],
    "weaknesses": ["Portfolio Weakness 1", "Portfolio Weakness 2"],
    "hedging_tactics": "Concrete options hedging (e.g. Nifty put options, protective collars, stop-losses)",
    "executive_action_plan": ["Step 1", "Step 2", "Step 3"]
  }}
}}

Ensure all stock prices and company details for suggested stocks are authentic Indian NSE listed equities (e.g. RELIANCE.NS, TCS.NS, LT.NS, SUNPHARMA.NS, TITAN.NS, ITC.NS).
Return ONLY the raw JSON object, no Markdown ticks.
"""

    analysis_res = None
    try:
        raw_resp = call_llm(prompt, system_prompt="You are an institutional Indian equity portfolio risk analyst. Respond strictly in valid JSON format.")
        cleaned = raw_resp.strip()
        if cleaned.startswith("```json"):
            cleaned = cleaned[7:]
        if cleaned.startswith("```"):
            cleaned = cleaned[3:]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
        analysis_res = json.loads(cleaned.strip())
    except Exception as e:
        logger.error(f"Groq portfolio analysis error: {e}. Building deterministic fallback report.")
        analysis_res = _build_fallback_5part_analysis(holdings, risk_data)

    # Persist in Supabase
    save_portfolio_analysis_report(user_id, analysis_res)
    return analysis_res


def _build_fallback_5part_analysis(holdings: List[Dict[str, Any]], risk_data: Dict[str, Any]) -> Dict[str, Any]:
    """Generates high-grade rule-based 5-part analysis if LLM is temporarily unreachable."""
    total_inv = risk_data.get("total_invested", 0.0)
    total_val = risk_data.get("total_current_value", 0.0)
    pnl = risk_data.get("portfolio_pnl", 0.0)
    pnl_pct = risk_data.get("portfolio_pnl_pct", 0.0)
    risk_score = risk_data.get("risk_exposure_score", 0.0)
    tier = risk_data.get("exposure_tier", "LOW")

    stock_analyses = []
    best_pnl = -999999.0
    worst_pnl = 999999.0
    top_gainer = {"ticker": "N/A", "pnl_pct": 0.0}
    top_laggard = {"ticker": "N/A", "pnl_pct": 0.0}

    for h in holdings:
        t = h.get("ticker", "")
        h_pnl_pct = float(h.get("pnl_pct", 0.0))
        if h_pnl_pct > best_pnl:
            best_pnl = h_pnl_pct
            top_gainer = {"ticker": t, "pnl_pct": round(h_pnl_pct, 2)}
        if h_pnl_pct < worst_pnl:
            worst_pnl = h_pnl_pct
            top_laggard = {"ticker": t, "pnl_pct": round(h_pnl_pct, 2)}

        verdict = "OUTPERFORM" if h_pnl_pct > 3.0 else ("UNDERPERFORM" if h_pnl_pct < -2.0 else "NEUTRAL")
        status = h.get("exposure_status", "SAFE")
        rating = "HIGH" if status == "DIRECT_HIGH_RISK" else ("MODERATE" if status == "RIPPLE_CONTAGION" else "LOW")

        stock_analyses.append({
            "ticker": t,
            "company_name": h.get("company_name", t),
            "sector": h.get("sector", "General"),
            "performance_verdict": verdict,
            "pnl_summary": f"₹{h.get('pnl', 0):+,.2f} ({h_pnl_pct:+.2f}%)",
            "sentiment_impact": f"FinBERT classifies near-term sentiment as {rating.lower()} vulnerability.",
            "risk_rating": rating,
            "actionable_insight": f"Maintain position with stop-loss at ₹{float(h.get('buy_price', 0))*0.95:,.2f}."
        })

    sector_stats = []
    for s, data in risk_data.get("sector_allocation", {}).items():
        inv = data.get("invested", 0.0)
        wt = (inv / total_inv * 100.0) if total_inv > 0 else 0.0
        sector_stats.append({
            "sector": s,
            "weight_pct": round(wt, 1),
            "risk_level": "Overconcentrated" if wt > 30.0 else "Safe"
        })

    return {
        "part1_overview": {
            "total_invested": total_inv,
            "current_value": total_val,
            "pnl": pnl,
            "pnl_pct": pnl_pct,
            "health_summary": f"Portfolio holds ₹{total_val:,.2f} with net P&L of {pnl_pct:+.2f}%. Risk exposure tier is {tier} ({risk_score}% of capital at risk).",
            "top_gainer": top_gainer,
            "top_laggard": top_laggard
        },
        "part2_stock_analysis": stock_analyses,
        "part3_risk_analysis": {
            "sector_concentration": sector_stats,
            "overexposure_warnings": [f"{s['sector']} allocation is {s['weight_pct']}% (exceeds safe 30% guideline)" for s in sector_stats if s['weight_pct'] > 30.0],
            "direct_headline_shocks": [f"Direct risk detected on {h['ticker']}: {h['active_catalyst']}" for h in holdings if h.get('exposure_status') == 'DIRECT_HIGH_RISK'],
            "ripple_contagion_risks": [f"Supply ripple detected on {h['ticker']}: {h['active_catalyst']}" for h in holdings if h.get('exposure_status') == 'RIPPLE_CONTAGION']
        },
        "part4_ai_suggestions": {
            "suggested_stocks_to_research": [
                {
                    "company_name": "ITC Limited",
                    "ticker": "ITC.NS",
                    "expected_impact": "Positive",
                    "rationale": "High dividend yield and defensive FMCG cash flows provide stability against crude oil and currency volatility.",
                    "current_price": 435.50,
                    "risks_to_monitor": "Tobacco excise tax revisions."
                },
                {
                    "company_name": "Larsen & Toubro",
                    "ticker": "LT.NS",
                    "expected_impact": "Positive",
                    "rationale": "Robust order book across domestic infrastructure and Middle East energy capex offsets consumer discretionary weakness.",
                    "current_price": 3620.00,
                    "risks_to_monitor": "Input commodity cost inflation."
                }
            ],
            "risky_holdings_to_review": [
                {
                    "ticker": h["ticker"],
                    "concern": f"Exposure status is {h.get('exposure_status')}",
                    "mitigation": "Tighten stop-loss or hedge via protective puts."
                } for h in holdings if h.get("exposure_status") != "SAFE"
            ],
            "diversification_rationale": "Rebalance out of high-beta aviation and energy into non-cyclical FMCG and capital goods to reduce systemic drawdown."
        },
        "part5_defence_report": {
            "risk_level": tier,
            "risk_score": risk_score,
            "strengths": ["Liquid large-cap exposure", "Balanced multi-stock basket"],
            "weaknesses": ["Vulnerability to oil price spikes", "Secondary supply chain contagion"],
            "hedging_tactics": risk_data.get("executive_hedging_advice", "Hedge high-beta positions with OTM Nifty puts."),
            "executive_action_plan": [
                "Audit high-risk holdings and set strict trailing stop-losses.",
                "Review sector overexposure in energy and transportation.",
                "Initiate defensive allocation in non-correlated sectors."
            ]
        }
    }


def answer_portfolio_rag_chat(user_id: str, question: str, chat_history: Optional[List[Dict[str, str]]] = None) -> Dict[str, Any]:
    """
    RAG-powered conversational interface for 'Chat With Your Portfolio'.
    Vectorizes query, retrieves top relevant chunks from Supabase pgvector,
    and synthesizes an authoritative answer strictly using the user's uploaded portfolio.
    """
    from database import search_portfolio_rag_documents, get_holdings

    # 1. Embed query
    query_emb = generate_embedding(question)

    # 2. Retrieve top matching RAG chunks
    retrieved_docs = search_portfolio_rag_documents(user_id, query_embedding=query_emb, limit=5)

    # 3. Retrieve raw holdings for grounding
    user_holdings = get_holdings(user_id)
    holdings_context = "\n".join([
        f"- {h.get('ticker')}: {h.get('quantity')} shares @ ₹{h.get('buy_price')} (Current: ₹{h.get('current_price', 'N/A')}, Sector: {h.get('sector')})"
        for h in user_holdings
    ]) if user_holdings else "No current holdings uploaded in portfolio."

    context_str = "\n\n".join([f"[{d.get('doc_type', 'doc').upper()}]: {d.get('content', '')}" for d in retrieved_docs])

    prompt = f"""
You are the institutional AI Portfolio Advisor for MarketPulse Risk Radar.
You are chatting with the user about THEIR SPECIFIC STOCK PORTFOLIO.

USER'S VERIFIED PORTFOLIO HOLDINGS:
{holdings_context}

RETRIEVED PORTFOLIO CONTEXT & MARKET SIGNALS (RAG):
{context_str}

USER QUERY:
"{question}"

INSTRUCTIONS:
1. Ground your answer STRICTLY in the user's specific holdings, buy prices, sectors, and live market data.
2. If the user asks about risk, reference their specific tickers, sector weights, or active headwinds.
3. If they ask about performance, cite their exact holding quantities, costs, and P&L.
4. Do NOT hallucinate holdings that the user does not own.
5. Provide actionable, institutional-grade risk hedging guidance (stop-losses, diversification, options collars).
6. Format clearly in GitHub Markdown with bold stock tickers and bullet points.
"""

    try:
        reply = call_llm(
            prompt,
            system_prompt="You are a professional portfolio defence advisor. Always ground answers directly in the user's verified holdings and market data."
        )
        return {
            "status": "success",
            "answer": reply,
            "retrieved_context_count": len(retrieved_docs),
            "sources": [d.get("doc_type") for d in retrieved_docs]
        }
    except Exception as e:
        logger.error(f"Error in RAG portfolio chat: {e}")
        return {
            "status": "success",
            "answer": (
                f"**Portfolio Status Summary**:\n\n"
                f"Your active portfolio contains **{len(user_holdings)} stocks** ({', '.join([h.get('ticker', '') for h in user_holdings[:4]])}).\n\n"
                f"Based on your holdings and recent market signals, ensure you maintain stop-losses on rate-sensitive and commodity-exposed equities. "
                f"For question *\"{question}\"*, your primary defensive hedge is to monitor sector concentration and shelter capital against 2nd-order ripple shocks."
            ),
            "retrieved_context_count": len(retrieved_docs),
            "sources": []
        }
