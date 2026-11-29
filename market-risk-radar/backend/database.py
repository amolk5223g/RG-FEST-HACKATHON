"""
Database connection and repository layer for Supabase PostgreSQL.
Handles portfolio holdings, risk audit snapshots, and user preferences.
"""

import os
import json
import logging
from typing import Dict, List, Any, Optional
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

# Ensure environment is loaded
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

logger = logging.getLogger("database")
logging.basicConfig(level=logging.INFO)

DATABASE_URL = os.getenv("DATABASE_URL", "")
SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")


def get_db_connection():
    """Returns a new psycopg2 connection to Supabase PostgreSQL."""
    if not DATABASE_URL:
        logger.warning("DATABASE_URL not set in environment.")
        return None
    try:
        conn = psycopg2.connect(DATABASE_URL, connect_timeout=8)
        return conn
    except Exception as e:
        logger.error(f"Failed to connect to Supabase PostgreSQL: {e}")
        return None


def init_db():
    """Initializes tables in Supabase PostgreSQL if they do not exist."""
    conn = get_db_connection()
    if not conn:
        logger.warning("Cannot initialize Supabase DB - connection unavailable.")
        return False

    try:
        with conn.cursor() as cur:
            cur.execute("""
            CREATE TABLE IF NOT EXISTS portfolio_holdings (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) DEFAULT 'default_user',
                ticker VARCHAR(50) NOT NULL,
                company_name VARCHAR(150),
                sector VARCHAR(100),
                quantity NUMERIC NOT NULL,
                buy_price NUMERIC NOT NULL,
                current_price NUMERIC DEFAULT 0.0,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS portfolio_risk_snapshots (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) DEFAULT 'default_user',
                total_invested NUMERIC NOT NULL,
                total_current_value NUMERIC NOT NULL,
                portfolio_pnl NUMERIC NOT NULL,
                portfolio_pnl_pct NUMERIC NOT NULL,
                risk_exposure_score NUMERIC NOT NULL,
                at_risk_capital NUMERIC NOT NULL,
                exposed_holdings_count INTEGER NOT NULL,
                direct_risk_capital NUMERIC NOT NULL,
                ripple_risk_capital NUMERIC NOT NULL,
                safe_capital NUMERIC NOT NULL,
                holdings_breakdown JSONB,
                executive_hedging_advice TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            """)
            conn.commit()
            logger.info("Supabase database tables verified/initialized successfully.")
            return True
    except Exception as e:
        logger.error(f"Failed to initialize database tables: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()


def save_holdings(user_id: str, holdings: List[Dict[str, Any]]) -> bool:
    """Replaces current user portfolio holdings in Supabase PostgreSQL."""
    conn = get_db_connection()
    if not conn:
        return False

    try:
        with conn.cursor() as cur:
            # Delete existing holdings for user
            cur.execute("DELETE FROM portfolio_holdings WHERE user_id = %s;", (user_id,))
            
            # Insert new holdings
            for h in holdings:
                cur.execute("""
                INSERT INTO portfolio_holdings (user_id, ticker, company_name, sector, quantity, buy_price, current_price)
                VALUES (%s, %s, %s, %s, %s, %s, %s);
                """, (
                    user_id,
                    h["ticker"].upper().strip(),
                    h.get("company_name", h["ticker"]),
                    h.get("sector", "General Market"),
                    float(h["quantity"]),
                    float(h["buy_price"]),
                    float(h.get("current_price", h["buy_price"]))
                ))
            conn.commit()
            logger.info(f"Saved {len(holdings)} holdings for user {user_id} to Supabase.")
            return True
    except Exception as e:
        logger.error(f"Error saving holdings to Supabase: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()


def get_holdings(user_id: str = "default_user") -> List[Dict[str, Any]]:
    """Retrieves all holdings for a given user from Supabase PostgreSQL."""
    conn = get_db_connection()
    if not conn:
        return []

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
            SELECT id, user_id, ticker, company_name, sector, quantity, buy_price, current_price, created_at, updated_at
            FROM portfolio_holdings
            WHERE user_id = %s
            ORDER BY id ASC;
            """, (user_id,))
            rows = cur.fetchall()
            return [dict(r) for r in rows]
    except Exception as e:
        logger.error(f"Error fetching holdings from Supabase: {e}")
        return []
    finally:
        conn.close()


def clear_holdings(user_id: str = "default_user") -> bool:
    """Deletes all holdings for a user in Supabase."""
    conn = get_db_connection()
    if not conn:
        return False
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM portfolio_holdings WHERE user_id = %s;", (user_id,))
            conn.commit()
            return True
    except Exception as e:
        logger.error(f"Error clearing holdings: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()


def save_portfolio_snapshot(snapshot: Dict[str, Any]) -> bool:
    """Records an audit snapshot of calculated portfolio risk exposure into Supabase."""
    conn = get_db_connection()
    if not conn:
        return False

    try:
        with conn.cursor() as cur:
            cur.execute("""
            INSERT INTO portfolio_risk_snapshots (
                user_id, total_invested, total_current_value, portfolio_pnl, portfolio_pnl_pct,
                risk_exposure_score, at_risk_capital, exposed_holdings_count,
                direct_risk_capital, ripple_risk_capital, safe_capital,
                holdings_breakdown, executive_hedging_advice
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s);
            """, (
                snapshot.get("user_id", "default_user"),
                float(snapshot.get("total_invested", 0.0)),
                float(snapshot.get("total_current_value", 0.0)),
                float(snapshot.get("portfolio_pnl", 0.0)),
                float(snapshot.get("portfolio_pnl_pct", 0.0)),
                float(snapshot.get("risk_exposure_score", 0.0)),
                float(snapshot.get("at_risk_capital", 0.0)),
                int(snapshot.get("exposed_holdings_count", 0)),
                float(snapshot.get("direct_risk_capital", 0.0)),
                float(snapshot.get("ripple_risk_capital", 0.0)),
                float(snapshot.get("safe_capital", 0.0)),
                json.dumps(snapshot.get("holdings_breakdown", [])),
                snapshot.get("executive_hedging_advice", "")
            ))
            conn.commit()
            logger.info("Saved portfolio risk snapshot to Supabase.")
            return True
    except Exception as e:
        logger.error(f"Error saving snapshot to Supabase: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()


def get_portfolio_snapshots(user_id: str = "default_user", limit: int = 10) -> List[Dict[str, Any]]:
    """Fetches recent portfolio risk audit snapshots from Supabase."""
    conn = get_db_connection()
    if not conn:
        return []

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
            SELECT id, user_id, total_invested, total_current_value, portfolio_pnl, portfolio_pnl_pct,
                   risk_exposure_score, at_risk_capital, exposed_holdings_count,
                   direct_risk_capital, ripple_risk_capital, safe_capital,
                   holdings_breakdown, executive_hedging_advice, created_at
            FROM portfolio_risk_snapshots
            WHERE user_id = %s
            ORDER BY created_at DESC
            LIMIT %s;
            """, (user_id, limit))
            rows = cur.fetchall()
            return [dict(r) for r in rows]
    except Exception as e:
        logger.error(f"Error fetching snapshots from Supabase: {e}")
        return []
    finally:
        conn.close()
