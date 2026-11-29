"""
Portfolio Risk Exposure Engine for MarketPulse Risk Radar
Parses CSV holdings, calculates total valuation, P&L, and computes
the personal Portfolio Risk Exposure Score (0–100%) against active
negative news and 2nd-order sector ripple cascades.
"""

import csv
import io
import json
import logging
import os
import re
from typing import Dict, List, Any, Optional

logger = logging.getLogger("portfolio_engine")
logging.basicConfig(level=logging.INFO)

ENTITIES_FILE = os.path.join(os.path.dirname(__file__), "entities.json")
FEATURES_FILE = os.path.join(os.path.dirname(__file__), "latest_stock_features.json")

# Load entities knowledge graph for company metadata
with open(ENTITIES_FILE, "r", encoding="utf-8") as f:
    KNOWLEDGE_GRAPH = json.load(f)

# Load cached stock features for latest closing prices
LATEST_PRICES = {}
if os.path.exists(FEATURES_FILE):
    try:
        with open(FEATURES_FILE, "r", encoding="utf-8") as f:
            stock_data = json.load(f)
            for ticker, feat in stock_data.items():
                LATEST_PRICES[ticker] = feat.get("Close", 0.0)
    except Exception as e:
        logger.warning(f"Could not load latest stock prices: {e}")

# Static fallback reference prices if offline
FALLBACK_PRICES = {
    "RELIANCE.NS": 2987.25,
    "TCS.NS": 3912.40,
    "INDIGO.NS": 4380.00,
    "HDFCBANK.NS": 1682.50,
    "TATAMOTORS.NS": 1015.30,
    "INFY.NS": 1745.80,
    "WIPRO.NS": 542.10,
    "ONGC.NS": 274.60,
    "BPCL.NS": 318.20,
    "ICICIBANK.NS": 1245.00,
    "SBIN.NS": 815.40,
    "MARUTI.NS": 12450.00,
    "SPICEJET.BO": 58.20
}


def get_company_meta(ticker: str) -> Dict[str, str]:
    """Resolves company name and sector from knowledge graph."""
    ticker_clean = ticker.upper().strip()
    for comp in KNOWLEDGE_GRAPH.get("companies", []):
        if comp["ticker"].upper() == ticker_clean:
            return {
                "name": comp["name"],
                "sector": comp["sector"]
            }
    # Heuristic guess from ticker symbol
    base = ticker_clean.split(".")[0]
    return {
        "name": f"{base} Corp",
        "sector": "General Market"
    }


def get_current_price(ticker: str, fallback_buy_price: float = 0.0) -> float:
    """Returns latest closing / live price for a ticker via Yahoo Finance, with caching and fallback."""
    t = ticker.upper().strip()
    try:
        from market_data_service import get_stock_quote
        quote = get_stock_quote(t)
        if quote and quote.get("last_price", 0) > 0:
            return round(float(quote["last_price"]), 2)
    except Exception as e:
        logger.debug(f"Live quote fetch fallback for {t}: {e}")

    if t in LATEST_PRICES and LATEST_PRICES[t] > 0:
        return round(float(LATEST_PRICES[t]), 2)
    if t in FALLBACK_PRICES:
        return round(float(FALLBACK_PRICES[t]), 2)
    return round(float(fallback_buy_price * 1.02), 2) if fallback_buy_price > 0 else 100.0


def get_sample_portfolio() -> List[Dict[str, Any]]:
    """
    Returns a realistic institutional sample portfolio of 6 Indian equities across 5 sectors.
    """
    sample_data = [
        {"ticker": "RELIANCE.NS", "quantity": 50, "buy_price": 2920.00},
        {"ticker": "TCS.NS", "quantity": 40, "buy_price": 3850.00},
        {"ticker": "INDIGO.NS", "quantity": 60, "buy_price": 4400.00},
        {"ticker": "HDFCBANK.NS", "quantity": 80, "buy_price": 1650.00},
        {"ticker": "TATAMOTORS.NS", "quantity": 100, "buy_price": 980.00},
        {"ticker": "INFY.NS", "quantity": 50, "buy_price": 1720.00}
    ]

    holdings = []
    for item in sample_data:
        meta = get_company_meta(item["ticker"])
        cur_p = get_current_price(item["ticker"], item["buy_price"])
        holdings.append({
            "ticker": item["ticker"],
            "company_name": meta["name"],
            "sector": meta["sector"],
            "quantity": float(item["quantity"]),
            "buy_price": float(item["buy_price"]),
            "current_price": cur_p
        })
    return holdings


def parse_portfolio_csv(csv_content: str) -> List[Dict[str, Any]]:
    """
    Parses a CSV string with flexible columns (ticker/symbol, quantity/qty/shares, buy_price/price).
    """
    lines = [line.strip() for line in csv_content.strip().splitlines() if line.strip()]
    if not lines:
        raise ValueError("CSV content is empty.")

    reader = csv.reader(lines)
    header = [h.lower().strip() for h in next(reader, [])]

    # Map headers
    ticker_idx = -1
    qty_idx = -1
    price_idx = -1

    for i, col in enumerate(header):
        if col in ["ticker", "symbol", "stock", "code"]:
            ticker_idx = i
        elif col in ["quantity", "qty", "shares", "units", "count"]:
            qty_idx = i
        elif col in ["buy_price", "buyprice", "price", "avg_price", "cost", "cost_price"]:
            price_idx = i

    # Fallback to positional columns if header wasn't matched
    if ticker_idx == -1 or qty_idx == -1 or price_idx == -1:
        if len(header) >= 3:
            ticker_idx = 0
            qty_idx = 1
            price_idx = 2
        else:
            raise ValueError("CSV must contain at least 3 columns: ticker, quantity, buy_price.")

    holdings = []
    for row_num, row in enumerate(reader, start=2):
        if not row or len(row) <= max(ticker_idx, qty_idx, price_idx):
            continue
        raw_ticker = row[ticker_idx].strip()
        if not raw_ticker:
            continue

        # Clean ticker format
        ticker = raw_ticker.upper()
        if not ticker.endswith(".NS") and not ticker.endswith(".BO") and not ticker.startswith("^"):
            ticker = f"{ticker}.NS"

        # Clean quantity & price numbers
        try:
            qty_str = re.sub(r"[^\d.]", "", row[qty_idx])
            price_str = re.sub(r"[^\d.]", "", row[price_idx])
            qty = float(qty_str)
            buy_price = float(price_str)
            if qty <= 0 or buy_price <= 0:
                continue
        except Exception:
            continue

        meta = get_company_meta(ticker)
        cur_p = get_current_price(ticker, buy_price)

        holdings.append({
            "ticker": ticker,
            "company_name": meta["name"],
            "sector": meta["sector"],
            "quantity": qty,
            "buy_price": buy_price,
            "current_price": cur_p
        })

    if not holdings:
        raise ValueError("No valid stock holding records found in CSV.")

    return holdings


def calculate_portfolio_risk(
    holdings: List[Dict[str, Any]],
    news_history: List[Dict[str, Any]],
    user_id: str = "default_user"
) -> Dict[str, Any]:
    """
    Computes portfolio valuation, P&L, and the Personal Portfolio Risk Exposure Score (0–100%).
    Cross-checks every holding against active negative signals and 2nd-order ripple cascades.
    """
    if not holdings:
        return {
            "total_invested": 0.0,
            "total_current_value": 0.0,
            "portfolio_pnl": 0.0,
            "portfolio_pnl_pct": 0.0,
            "risk_exposure_score": 0.0,
            "exposure_tier": "LOW",
            "at_risk_capital": 0.0,
            "safe_capital": 0.0,
            "direct_risk_capital": 0.0,
            "ripple_risk_capital": 0.0,
            "holdings": [],
            "sector_allocation": {},
            "executive_hedging_advice": "No active holdings in portfolio."
        }

    total_invested = 0.0
    total_current_value = 0.0

    # Build active risk maps from news history
    # 1. Direct Negative Signals: ticker -> max risk_score, headlines
    # 2. Ripple Negative Signals: ticker -> max risk_score, headlines
    direct_risk_map: Dict[str, Dict[str, Any]] = {}
    ripple_risk_map: Dict[str, Dict[str, Any]] = {}

    for news in news_history:
        sentiment = news.get("sentiment", "Neutral")
        risk_score = float(news.get("risk_score", 0.0))
        headline = news.get("headline", "")

        # Only evaluate adverse/high-risk events
        if sentiment == "Negative" and risk_score >= 5.0:
            for dt in news.get("direct_tickers", []):
                t_up = dt.upper()
                if t_up not in direct_risk_map or risk_score > direct_risk_map[t_up]["risk_score"]:
                    direct_risk_map[t_up] = {
                        "risk_score": risk_score,
                        "headline": headline,
                        "category": news.get("risk_category", "Market Signal")
                    }

            for rt in news.get("indirect_ripple_tickers", []):
                r_up = rt.upper()
                if r_up not in ripple_risk_map or risk_score > ripple_risk_map[r_up]["risk_score"]:
                    ripple_risk_map[r_up] = {
                        "risk_score": risk_score,
                        "headline": headline,
                        "category": news.get("risk_category", "Ripple Contagion")
                    }

    evaluated_holdings = []
    total_at_risk_capital = 0.0
    direct_risk_capital = 0.0
    ripple_risk_capital = 0.0

    sector_exposure_stats: Dict[str, Dict[str, float]] = {}

    for h in holdings:
        ticker = h["ticker"].upper()
        qty = float(h["quantity"])
        buy_p = float(h["buy_price"])
        cur_p = get_current_price(ticker, buy_p)
        invested = qty * buy_p
        current_val = qty * cur_p
        pnl = current_val - invested
        pnl_pct = (pnl / invested * 100.0) if invested > 0 else 0.0

        total_invested += invested
        total_current_value += current_val

        sector = h.get("sector") or get_company_meta(ticker)["sector"]
        if sector not in sector_exposure_stats:
            sector_exposure_stats[sector] = {"invested": 0.0, "at_risk": 0.0}
        sector_exposure_stats[sector]["invested"] += invested

        # Check exposure status
        exposure_status = "SAFE"
        exposure_factor = 0.0
        active_catalyst = "No active high-risk headwind detected."
        holding_risk_score = 1.0

        if ticker in direct_risk_map:
            d_info = direct_risk_map[ticker]
            holding_risk_score = d_info["risk_score"]
            # Direct exposure: weight scaled by severity
            exposure_factor = round(holding_risk_score / 10.0, 2)
            exposure_status = "DIRECT_HIGH_RISK"
            active_catalyst = f"Direct Shock ({d_info['category']}): {d_info['headline']}"
            direct_risk_capital += (invested * exposure_factor)
        elif ticker in ripple_risk_map:
            r_info = ripple_risk_map[ticker]
            holding_risk_score = r_info["risk_score"]
            # Ripple domino exposure: discount factor 0.65
            exposure_factor = round(0.65 * (holding_risk_score / 10.0), 2)
            exposure_status = "RIPPLE_CONTAGION"
            active_catalyst = f"2nd-Order Ripple ({r_info['category']}): {r_info['headline']}"
            ripple_risk_capital += (invested * exposure_factor)

        holding_at_risk = invested * exposure_factor
        total_at_risk_capital += holding_at_risk
        sector_exposure_stats[sector]["at_risk"] += holding_at_risk

        evaluated_holdings.append({
            "ticker": ticker,
            "company_name": h.get("company_name") or get_company_meta(ticker)["name"],
            "sector": sector,
            "quantity": qty,
            "buy_price": round(buy_p, 2),
            "current_price": round(cur_p, 2),
            "invested_amount": round(invested, 2),
            "current_value": round(current_val, 2),
            "pnl": round(pnl, 2),
            "pnl_pct": round(pnl_pct, 2),
            "exposure_status": exposure_status,
            "exposure_factor": exposure_factor,
            "holding_risk_score": round(holding_risk_score, 1),
            "at_risk_capital": round(holding_at_risk, 2),
            "active_catalyst": active_catalyst
        })

    portfolio_pnl = total_current_value - total_invested
    portfolio_pnl_pct = (portfolio_pnl / total_invested * 100.0) if total_invested > 0 else 0.0

    # Portfolio Risk Exposure Score (0.0 to 100.0%)
    risk_exposure_score = round((total_at_risk_capital / total_invested * 100.0), 1) if total_invested > 0 else 0.0
    safe_capital = max(0.0, total_invested - (direct_risk_capital + ripple_risk_capital))

    # Determine Tier
    if risk_exposure_score >= 60.0:
        exposure_tier = "CRITICAL"
    elif risk_exposure_score >= 35.0:
        exposure_tier = "HIGH"
    elif risk_exposure_score >= 15.0:
        exposure_tier = "MODERATE"
    else:
        exposure_tier = "LOW"

    # Generate tailored executive hedging advice
    hedging_advice = _generate_portfolio_defense_advice(
        total_invested=total_invested,
        risk_score=risk_exposure_score,
        tier=exposure_tier,
        direct_cap=direct_risk_capital,
        ripple_cap=ripple_risk_capital,
        holdings=evaluated_holdings
    )

    return {
        "user_id": user_id,
        "total_invested": round(total_invested, 2),
        "total_current_value": round(total_current_value, 2),
        "portfolio_pnl": round(portfolio_pnl, 2),
        "portfolio_pnl_pct": round(portfolio_pnl_pct, 2),
        "risk_exposure_score": risk_exposure_score,
        "exposure_tier": exposure_tier,
        "at_risk_capital": round(total_at_risk_capital, 2),
        "direct_risk_capital": round(direct_risk_capital, 2),
        "ripple_risk_capital": round(ripple_risk_capital, 2),
        "safe_capital": round(safe_capital, 2),
        "total_holdings_count": len(evaluated_holdings),
        "exposed_holdings_count": sum(1 for h in evaluated_holdings if h["exposure_status"] != "SAFE"),
        "holdings": evaluated_holdings,
        "sector_allocation": sector_exposure_stats,
        "executive_hedging_advice": hedging_advice
    }


def _generate_portfolio_defense_advice(
    total_invested: float,
    risk_score: float,
    tier: str,
    direct_cap: float,
    ripple_cap: float,
    holdings: List[Dict[str, Any]]
) -> str:
    """Generates plain-English portfolio defense and options hedging strategy."""
    exposed_direct = [h["ticker"] for h in holdings if h["exposure_status"] == "DIRECT_HIGH_RISK"]
    exposed_ripple = [h["ticker"] for h in holdings if h["exposure_status"] == "RIPPLE_CONTAGION"]

    direct_str = ", ".join(exposed_direct) if exposed_direct else "None"
    ripple_str = ", ".join(exposed_ripple) if exposed_ripple else "None"

    if tier in ["CRITICAL", "HIGH"]:
        return (
            f"ALERT: {risk_score}% of invested capital (₹{direct_cap + ripple_cap:,.0f} of ₹{total_invested:,.0f}) "
            f"is currently vulnerable to active market shocks. Direct headline pressure threatens {direct_str}, while "
            f"sector supply-chain contagion cascades into {ripple_str}. Tactical Defense: Recommend purchasing protective put spreads "
            f"on high-beta exposed positions or hedging 15–20% of net equity delta via Nifty Index Put options."
        )
    elif tier == "MODERATE":
        return (
            f"MODERATE EXPOSURE: {risk_score}% of portfolio capital (₹{direct_cap + ripple_cap:,.0f}) is subject to ripple contagion. "
            f"Primary exposure stems from downstream sector links in {ripple_str}. Tactical Defense: Establish trailing stop-losses "
            f"at -3.5% and write out-of-the-money covered calls to harvest volatility premium while maintaining long equity positions."
        )
    else:
        return (
            f"PORTFOLIO RESILIENT: Your holdings maintain a conservative {risk_score}% risk exposure score. No critical regulatory, "
            f"cost-push, or earnings shocks directly impair your capital. Maintain current sector allocation weights with standard rebalancing."
        )


# ==========================================================================
# Interactive Macro "What-If" Stress Testing Scenarios
# ==========================================================================

MACRO_STRESS_SCENARIOS = {
    "crude_oil_spike": {
        "id": "crude_oil_spike",
        "title": "Crude Oil +15% Supply Shock ($95/bbl)",
        "short_label": "Crude Oil +15%",
        "headline": "Brent crude surges 15% past $95 per barrel following severe supply disruption and geopolitical escalation in key transit straits",
        "severity": 8.8,
        "risk_category": "Supply Chain / Cost",
        "direct_tickers": ["RELIANCE.NS", "ONGC.NS", "BPCL.NS"],
        "indirect_ripple_tickers": ["INDIGO.NS", "SPICEJET.BO", "TATAMOTORS.NS", "MARUTI.NS"],
        "shock_narrative": "Crude oil surge inflicts direct margin compression on downstream refiners and triggers acute 2nd-order fuel contagion on airlines (IndiGo) and petroleum input costs for auto manufacturers.",
        "hedging_tactics": "Purchase out-of-the-money put spreads on INDIGO.NS and TATAMOTORS.NS; sell calls on downstream refiners to harvest volatility skew."
    },
    "rbi_rate_hike": {
        "id": "rbi_rate_hike",
        "title": "RBI Repo Rate +50 bps Surprise Hike",
        "short_label": "RBI Rate Hike (+50 bps)",
        "headline": "RBI Monetary Policy Committee announces surprise 50 bps repo rate hike to 7.00% amid persistent food and core inflation pressures",
        "severity": 8.2,
        "risk_category": "Regulatory / Legal",
        "direct_tickers": ["HDFCBANK.NS", "ICICIBANK.NS", "SBIN.NS"],
        "indirect_ripple_tickers": ["TATAMOTORS.NS", "MARUTI.NS", "RELIANCE.NS"],
        "shock_narrative": "Surprise monetary tightening compresses Net Interest Margins (NIM) for commercial banks and triggers 2nd-order retail financing contraction across auto loans and corporate capital expenditure.",
        "hedging_tactics": "Underweight rate-sensitive auto equities; establish long interest-rate swap hedges or collar large-cap banking positions."
    },
    "usd_surge": {
        "id": "usd_surge",
        "title": "USD/INR Depreciates Beyond ₹86.20 (FII Outflows)",
        "short_label": "USD Surge (Rupee > 86)",
        "headline": "US Dollar Index surges to 106 as foreign institutional investors pull ₹12,000 Cr from Indian equities; Rupee weakens past 86.20 per dollar",
        "severity": 7.9,
        "risk_category": "General Market Signal",
        "direct_tickers": ["HDFCBANK.NS", "RELIANCE.NS"],
        "indirect_ripple_tickers": ["TCS.NS", "INFY.NS", "INDIGO.NS", "ONGC.NS"],
        "shock_narrative": "Currency depreciation triggers aggressive FII portfolio rebalancing and liquidation of domestic benchmark constituents, while benefiting dollar-earning IT exporters as an offset.",
        "hedging_tactics": "Rotate tactical capital into dollar-denominated export tech (TCS, Infosys) as natural currency hedge; buy Nifty index puts to shield rupee-denominated domestic beta."
    },
    "it_crackdown": {
        "id": "it_crackdown",
        "title": "IT Spending Freeze & Onsite Visa Restrictions",
        "short_label": "IT Spending Freeze",
        "headline": "US enterprise clients freeze discretionary tech budgets and mandate strict offshore staffing audits amid macroeconomic slowdown",
        "severity": 8.6,
        "risk_category": "Earnings / Demand",
        "direct_tickers": ["TCS.NS", "INFY.NS", "WIPRO.NS"],
        "indirect_ripple_tickers": ["HDFCBANK.NS", "TATAMOTORS.NS"],
        "shock_narrative": "Tech deal cancellations and billing rate cuts impair top-line IT revenue growth, transmitting 2nd-order consumption drag into corporate banking payroll flows and urban auto demand.",
        "hedging_tactics": "Initiate bear put spreads on Tier-1 IT services (TCS, INFY); hedge tech concentration with long defensive energy or consumer staples."
    }
}


def simulate_macro_stress_test(
    holdings: List[Dict[str, Any]],
    scenario_id: str,
    news_history: List[Dict[str, Any]],
    user_id: str = "default_user"
) -> Dict[str, Any]:
    """
    Simulates a macroeconomic shock through the Gemini + 2nd-order ripple graph
    and calculates exact delta jumps in portfolio risk exposure.
    """
    if scenario_id not in MACRO_STRESS_SCENARIOS:
        raise ValueError(f"Unknown stress scenario: '{scenario_id}'. Available: {list(MACRO_STRESS_SCENARIOS.keys())}")

    scenario = MACRO_STRESS_SCENARIOS[scenario_id]

    # 1. Calculate unshocked baseline risk
    baseline = calculate_portfolio_risk(holdings, news_history, user_id)

    # 2. Inject simulated macro shock into news feed
    simulated_news = {
        "headline": scenario["headline"],
        "sentiment": "Negative",
        "risk_score": scenario["severity"],
        "risk_category": scenario["risk_category"],
        "direct_tickers": scenario["direct_tickers"],
        "indirect_ripple_tickers": scenario["indirect_ripple_tickers"]
    }
    stressed_news_stream = [simulated_news] + news_history

    # 3. Calculate post-shock portfolio risk
    stressed = calculate_portfolio_risk(holdings, stressed_news_stream, user_id)

    # 4. Compute delta impact
    delta_score = round(stressed["risk_exposure_score"] - baseline["risk_exposure_score"], 1)
    delta_at_risk_capital = round(stressed["at_risk_capital"] - baseline["at_risk_capital"], 2)

    # Detect newly exposed holdings
    baseline_statuses = {h["ticker"]: h["exposure_status"] for h in baseline["holdings"]}
    newly_exposed = []
    for h in stressed["holdings"]:
        t = h["ticker"]
        prev_status = baseline_statuses.get(t, "SAFE")
        if prev_status == "SAFE" and h["exposure_status"] != "SAFE":
            newly_exposed.append({
                "ticker": t,
                "company_name": h["company_name"],
                "new_status": h["exposure_status"],
                "at_risk_capital": h["at_risk_capital"]
            })

    # Estimate value-at-risk drawdown
    drawdown_pct = round(min(15.0, stressed["risk_exposure_score"] * 0.058), 2)
    drawdown_amount = round(stressed["total_invested"] * (drawdown_pct / 100.0), 2)

    return {
        "scenario_id": scenario_id,
        "scenario_info": scenario,
        "baseline_risk_score": baseline["risk_exposure_score"],
        "stressed_risk_score": stressed["risk_exposure_score"],
        "delta_risk_score": delta_score,
        "baseline_at_risk_capital": baseline["at_risk_capital"],
        "stressed_at_risk_capital": stressed["at_risk_capital"],
        "delta_at_risk_capital": delta_at_risk_capital,
        "newly_exposed_tickers": newly_exposed,
        "estimated_drawdown_pct": drawdown_pct,
        "estimated_drawdown_amount": drawdown_amount,
        "stressed_portfolio_data": stressed
    }

