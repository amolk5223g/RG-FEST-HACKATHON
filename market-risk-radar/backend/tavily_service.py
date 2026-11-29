"""
Tavily Live Finance Search Service for MarketPulse Risk Radar
Fetches real-time stock market context, earnings updates, and macro news
for matched direct companies and 2nd-order ripple tickers using Tavily topic='finance'.
"""

import logging
import os
from typing import Dict, List, Any, Optional
from dotenv import load_dotenv

# Load environment variables from .env
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

logger = logging.getLogger("tavily_service")

_TAVILY_CLIENT = None
_TAVILY_KEY = os.getenv("TAVILY_API_KEY", "")


def get_tavily_client():
    """Lazy-loads TavilyClient singleton."""
    global _TAVILY_CLIENT
    if _TAVILY_CLIENT is not None:
        return _TAVILY_CLIENT

    api_key = os.getenv("TAVILY_API_KEY", _TAVILY_KEY)
    if api_key:
        try:
            from tavily import TavilyClient
            _TAVILY_CLIENT = TavilyClient(api_key=api_key)
            logger.info("TavilyClient initialized successfully.")
        except Exception as e:
            logger.warning(f"Failed to initialize TavilyClient: {e}")
            _TAVILY_CLIENT = None
    else:
        logger.warning("TAVILY_API_KEY not found in environment.")
    return _TAVILY_CLIENT


def fetch_live_market_context(
    direct_companies: List[Dict[str, str]],
    indirect_ripple_tickers: List[str],
    sectors: List[str],
    headline: str,
    max_results: int = 2
) -> Dict[str, Any]:
    """
    Fetches real-time financial news and market context using Tavily API topic='finance'.
    Formulates targeted queries for matched direct entities and 2nd-order ripple companies.
    """
    client = get_tavily_client()
    if client is None:
        logger.info("Tavily client unavailable, returning empty live context.")
        return {
            "status": "disabled",
            "query": "",
            "results": [],
            "combined_market_snippet": ""
        }

    # Construct the search query
    query_parts = []
    if direct_companies:
        # e.g. "TCS.NS Tata Consultancy Services" or "INDIGO.NS InterGlobe Aviation"
        top_company = direct_companies[0]
        query_parts.append(f"{top_company.get('name', '')} {top_company.get('ticker', '')}")
    elif indirect_ripple_tickers:
        # e.g. "INDIGO.NS SPICEJET.BO crude oil fuel impact"
        query_parts.append(f"{' '.join(indirect_ripple_tickers[:2])} stock market news")
    elif sectors and sectors[0] != "General Market":
        query_parts.append(f"{sectors[0]} sector Indian stock market NSE")
    else:
        # Fallback to key terms from headline
        query_parts.append("Indian stock market NSE BSE news")

    # Add context words from headline
    if any(k in headline.lower() for k in ["crude", "oil", "fuel", "atf"]):
        query_parts.append("fuel cost oil price impact")
    elif any(k in headline.lower() for k in ["sebi", "rbi", "penalty", "probe"]):
        query_parts.append("regulatory action compliance penalty")
    elif any(k in headline.lower() for k in ["earnings", "profit", "quarterly", "revenue"]):
        query_parts.append("quarterly earnings financial results")
    elif any(k in headline.lower() for k in ["order", "deal", "contract", "win"]):
        query_parts.append("order win deal expansion")

    search_query = " ".join(query_parts).strip()
    logger.info(f"Querying Tavily (topic='finance'): '{search_query}'")

    try:
        response = client.search(
            query=search_query,
            topic="finance",
            max_results=max_results
        )

        results = response.get("results", [])
        cleaned_results = []
        snippets = []

        for r in results:
            title = r.get("title", "")
            url = r.get("url", "")
            content = r.get("content", "")
            score = r.get("score", 0.0)

            cleaned_results.append({
                "title": title,
                "url": url,
                "content": content[:350] + ("..." if len(content) > 350 else ""),
                "score": round(float(score), 4) if score else 0.0
            })
            if content:
                snippets.append(content[:250])

        combined_snippet = " ".join(snippets).strip()

        return {
            "status": "success",
            "query": search_query,
            "results_count": len(cleaned_results),
            "results": cleaned_results,
            "combined_market_snippet": combined_snippet
        }
    except Exception as e:
        logger.error(f"Tavily search failed for query '{search_query}': {e}")
        return {
            "status": "error",
            "error_message": str(e),
            "query": search_query,
            "results": [],
            "combined_market_snippet": ""
        }


def verify_headline_facts_via_tavily(headline: str, max_results: int = 4) -> Dict[str, Any]:
    """
    Executes a forensic real-time fact-checking search using Tavily API.
    Searches authoritative financial news wire services for verification of specific claims.
    """
    client = get_tavily_client()
    if client is None:
        return {
            "status": "disabled",
            "query": "",
            "results": [],
            "combined_snippet": ""
        }

    import re
    clean_h = headline.strip()
    clean_h = re.sub(r'https?://\S+', '', clean_h).strip()
    query = f"{clean_h[:120]} financial news fact check NSE BSE India"

    logger.info(f"Querying Tavily Fact-Check: '{query}'")
    try:
        response = client.search(
            query=query,
            topic="finance",
            max_results=max_results,
            include_answer=True
        )
        results = response.get("results", [])
        cleaned_results = []
        snippets = []
        for r in results:
            cleaned_results.append({
                "title": r.get("title", ""),
                "url": r.get("url", ""),
                "content": r.get("content", "")[:350],
                "score": round(float(r.get("score", 0.0)), 4)
            })
            if r.get("content"):
                snippets.append(r["content"][:250])

        return {
            "status": "success",
            "query": query,
            "answer": response.get("answer", ""),
            "results": cleaned_results,
            "combined_snippet": " ".join(snippets)
        }
    except Exception as e:
        logger.warning(f"Tavily fact-check search failed: {e}")
        return {
            "status": "error",
            "error_message": str(e),
            "query": query,
            "results": [],
            "combined_snippet": ""
        }
