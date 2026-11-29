"""
Market Data Service for MarketPulse Risk Radar
Fetches Indian stock market data (NIFTY 50, SENSEX, NSE equities) via Yahoo Finance (yfinance).
Features:
- In-memory thread-safe caching (TTL 45 seconds) to minimize external requests and prevent rate-limiting.
- Real-time and delayed snapshots for NIFTY 50, SENSEX, and NSE stocks.
- OHLCV (Open, High, Low, Close, Volume) + 52-week High/Low.
- Intraday (5m, 15m intervals) and historical (1mo, 3mo, 1y, 2y) series for interactive Recharts components.
- Zero API keys or tokens required.
- Clear data transparency disclosures (distinguishing delayed/intraday data from guaranteed real-time; no order placement).
"""

import logging
import os
import time
import threading
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
import yfinance as yf

logger = logging.getLogger("market_data_service")
logging.basicConfig(level=logging.INFO)

# Caching Configuration
CACHE_TTL_SECONDS = 45  # 45 seconds TTL
_CACHE: Dict[str, Dict[str, Any]] = {}
_CACHE_LOCK = threading.Lock()

# Key Indian Indices
INDIAN_INDICES = {
    "^NSEI": {
        "symbol": "^NSEI",
        "short_name": "NIFTY 50",
        "exchange": "NSE",
        "benchmark": True
    },
    "^BSESN": {
        "symbol": "^BSESN",
        "short_name": "SENSEX",
        "exchange": "BSE",
        "benchmark": True
    },
    "^NSEBANK": {
        "symbol": "^NSEBANK",
        "short_name": "NIFTY BANK",
        "exchange": "NSE",
        "benchmark": False
    }
}

# Standard Ticker Aliases
TICKER_ALIASES = {
    "NIFTY": "^NSEI",
    "NIFTY50": "^NSEI",
    "NIFTY 50": "^NSEI",
    "SENSEX": "^BSESN",
    "BSE SENSEX": "^BSESN",
    "BANKNIFTY": "^NSEBANK",
    "NIFTYBANK": "^NSEBANK"
}

DISCLAIMER_TEXT = (
    "Market data is provided via Yahoo Finance and is subject to exchange delays (typically 15 minutes for NSE/BSE intraday "
    "or end-of-day settlement values). Data is strictly intended for financial sentiment analysis, quantitative risk monitoring, "
    "and educational stress testing. MarketPulse does not execute trades, place orders, or act as an execution broker."
)


def normalize_ticker(ticker: str) -> str:
    """Normalizes Indian equity tickers (appends .NS if needed, maps indices)."""
    t = ticker.upper().strip()
    if t in TICKER_ALIASES:
        return TICKER_ALIASES[t]
    if t.startswith("^"):
        return t
    if "." in t:
        return t
    # Default to NSE extension for Indian stocks
    return f"{t}.NS"


def _get_cached(cache_key: str) -> Optional[Any]:
    with _CACHE_LOCK:
        if cache_key in _CACHE:
            entry = _CACHE[cache_key]
            if time.time() - entry["timestamp"] < CACHE_TTL_SECONDS:
                return entry["data"]
    return None


def _set_cached(cache_key: str, data: Any):
    with _CACHE_LOCK:
        _CACHE[cache_key] = {
            "timestamp": time.time(),
            "data": data
        }


def get_stock_quote(ticker: str) -> Dict[str, Any]:
    """
    Fetches latest available price, % change, open, high, low, volume, and 52w range.
    Uses in-memory cache (45s TTL).
    """
    sym = normalize_ticker(ticker)
    cache_key = f"quote_{sym}"
    cached = _get_cached(cache_key)
    if cached is not None:
        return cached

    quote_data: Dict[str, Any] = {
        "symbol": sym,
        "ticker": sym,
        "name": sym,
        "currency": "INR",
        "last_price": 0.0,
        "previous_close": 0.0,
        "change": 0.0,
        "percent_change": 0.0,
        "open": 0.0,
        "day_high": 0.0,
        "day_low": 0.0,
        "volume": 0,
        "year_high": 0.0,
        "year_low": 0.0,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "data_source": "Yahoo Finance (NSE/BSE)",
        "data_mode": "Delayed 15-min / End-of-Day",
        "status": "success",
        "disclaimer": DISCLAIMER_TEXT
    }

    try:
        yf_t = yf.Ticker(sym)
        fi = yf_t.fast_info

        last_p = getattr(fi, "last_price", None) or getattr(fi, "lastPrice", None)
        prev_c = getattr(fi, "previous_close", None) or getattr(fi, "previousClose", None)
        opn = getattr(fi, "open", None)
        d_high = getattr(fi, "day_high", None) or getattr(fi, "dayHigh", None)
        d_low = getattr(fi, "day_low", None) or getattr(fi, "dayLow", None)
        vol = getattr(fi, "last_volume", None) or getattr(fi, "lastVolume", None) or 0
        y_high = getattr(fi, "year_high", None) or getattr(fi, "yearHigh", None)
        y_low = getattr(fi, "year_low", None) or getattr(fi, "yearLow", None)
        curr = getattr(fi, "currency", "INR") or "INR"

        # If fast_info didn't populate last_price, fallback to history
        if last_p is None or last_p <= 0:
            df = yf_t.history(period="2d", interval="1d")
            if df is not None and not df.empty:
                last_row = df.iloc[-1]
                last_p = float(last_row["Close"])
                opn = float(last_row["Open"])
                d_high = float(last_row["High"])
                d_low = float(last_row["Low"])
                vol = int(last_row["Volume"])
                if len(df) > 1:
                    prev_c = float(df.iloc[-2]["Close"])
                else:
                    prev_c = opn

        last_p = round(float(last_p or 0.0), 2)
        prev_c = round(float(prev_c or last_p), 2)
        change = round(last_p - prev_c, 2)
        pct_chg = round((change / prev_c * 100), 2) if prev_c > 0 else 0.0

        quote_data.update({
            "last_price": last_p,
            "previous_close": prev_c,
            "change": change,
            "percent_change": pct_chg,
            "open": round(float(opn or last_p), 2),
            "day_high": round(float(d_high or last_p), 2),
            "day_low": round(float(d_low or last_p), 2),
            "volume": int(vol or 0),
            "year_high": round(float(y_high or last_p * 1.2), 2),
            "year_low": round(float(y_low or last_p * 0.8), 2),
            "currency": curr,
            "status": "success"
        })

        _set_cached(cache_key, quote_data)
        return quote_data

    except Exception as e:
        logger.warning(f"Error fetching quote for {sym}: {e}")
        quote_data["status"] = "fallback"
        quote_data["error"] = str(e)
        return quote_data


def get_indian_indices() -> List[Dict[str, Any]]:
    """
    Fetches snapshot quotes for NIFTY 50 and SENSEX with caching.
    """
    cache_key = "indian_indices_snapshot"
    cached = _get_cached(cache_key)
    if cached is not None:
        return cached

    results: List[Dict[str, Any]] = []
    for sym, meta in INDIAN_INDICES.items():
        q = get_stock_quote(sym)
        results.append({
            "symbol": sym,
            "short_name": meta["short_name"],
            "exchange": meta["exchange"],
            "benchmark": meta["benchmark"],
            "last_price": q.get("last_price", 0.0),
            "change": q.get("change", 0.0),
            "percent_change": q.get("percent_change", 0.0),
            "open": q.get("open", 0.0),
            "day_high": q.get("day_high", 0.0),
            "day_low": q.get("day_low", 0.0),
            "volume": q.get("volume", 0),
            "timestamp": q.get("timestamp"),
            "data_mode": "Delayed 15-min (NSE/BSE)"
        })

    _set_cached(cache_key, results)
    return results


def get_chart_data(ticker: str, timeframe: str = "1M") -> Dict[str, Any]:
    """
    Fetches intraday or historical stock series for Recharts.
    Supported timeframes:
      - '1D': 1 day, 5-minute candles (Intraday)
      - '1W': 5 days, 15-minute candles (Intraday)
      - '1M': 1 month, daily candles (Historical)
      - '3M': 3 months, daily candles (Historical)
      - '1Y': 1 year, daily candles (Historical)
      - 'ALL': 2 years, weekly candles (Historical)
    """
    sym = normalize_ticker(ticker)
    tf = timeframe.upper().strip()
    cache_key = f"chart_{sym}_{tf}"
    cached = _get_cached(cache_key)
    if cached is not None:
        return cached

    # Configure period and interval based on timeframe
    is_intraday = tf in ["1D", "1W", "5D"]
    if tf == "1D":
        period, interval = "1d", "5m"
    elif tf in ["1W", "5D"]:
        period, interval = "5d", "15m"
    elif tf == "3M":
        period, interval = "3mo", "1d"
    elif tf == "1Y":
        period, interval = "1y", "1d"
    elif tf in ["ALL", "MAX"]:
        period, interval = "2y", "1wk"
    else:  # Default to 1M
        period, interval = "1mo", "1d"

    points: List[Dict[str, Any]] = []
    source = f"Yahoo Finance ({'Intraday' if is_intraday else 'Historical'})"

    try:
        yf_t = yf.Ticker(sym)
        df = yf_t.history(period=period, interval=interval)

        if df is not None and not df.empty:
            for idx, row in df.iterrows():
                # Formats
                point_date = idx.strftime("%Y-%m-%d")
                point_time = idx.strftime("%H:%M") if is_intraday else ""
                display_label = idx.strftime("%I:%M %p") if tf == "1D" else (idx.strftime("%d %b, %H:%M") if tf in ["1W", "5D"] else idx.strftime("%d %b"))

                points.append({
                    "date": point_date,
                    "time": point_time,
                    "label": display_label,
                    "close": round(float(row["Close"]), 2),
                    "open": round(float(row["Open"]), 2),
                    "high": round(float(row["High"]), 2),
                    "low": round(float(row["Low"]), 2),
                    "volume": int(row["Volume"]) if "Volume" in row else 0
                })

    except Exception as e:
        logger.warning(f"Error fetching chart series for {sym} ({period}/{interval}): {e}")

    # Compute summary stats
    latest_quote = get_stock_quote(sym)
    first_close = points[0]["close"] if points else latest_quote.get("previous_close", 0.0)
    last_close = points[-1]["close"] if points else latest_quote.get("last_price", 0.0)
    period_change = round(last_close - first_close, 2)
    period_pct_change = round((period_change / first_close * 100), 2) if first_close > 0 else 0.0

    result = {
        "ticker": sym,
        "timeframe": tf,
        "is_intraday": is_intraday,
        "source": source,
        "data_mode": "Intraday (Delayed 15-min)" if is_intraday else "Historical Daily Close",
        "disclaimer": DISCLAIMER_TEXT,
        "points_count": len(points),
        "data": points,
        "quote": latest_quote,
        "period_summary": {
            "first_close": first_close,
            "last_close": last_close,
            "change": period_change,
            "percent_change": period_pct_change
        }
    }

    _set_cached(cache_key, result)
    return result
