"""
Database connection and repository layer for Supabase PostgreSQL.
Handles user authentication, biometrics, portfolio holdings, risk audit snapshots,
and RAG vector document storage.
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
            # Enable pgvector if available
            try:
                cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")
            except Exception as ve:
                logger.info(f"pgvector extension check: {ve}")

            cur.execute("""
            -- Users Table (User ID + Password + Face Auth)
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) UNIQUE NOT NULL,
                name VARCHAR(150) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                face_registered BOOLEAN DEFAULT FALSE,
                biometric_consent BOOLEAN DEFAULT FALSE,
                consent_timestamp TIMESTAMP WITH TIME ZONE,
                failed_attempts INTEGER DEFAULT 0,
                locked_until TIMESTAMP WITH TIME ZONE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- User Face Templates (Biometric Embeddings)
            CREATE TABLE IF NOT EXISTS user_face_templates (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) REFERENCES users(user_id) ON DELETE CASCADE UNIQUE,
                embedding JSONB NOT NULL,
                model_name VARCHAR(50) DEFAULT 'VGG-Face',
                template_version VARCHAR(20) DEFAULT 'v1.0',
                quality_score NUMERIC DEFAULT 0.95,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- Authentication Audit Trail
            CREATE TABLE IF NOT EXISTS auth_audit_log (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100),
                event_type VARCHAR(50) NOT NULL,
                liveness_score NUMERIC DEFAULT 0.0,
                face_similarity NUMERIC DEFAULT 0.0,
                ip_address VARCHAR(50),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- User Portfolios
            CREATE TABLE IF NOT EXISTS user_portfolios (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) NOT NULL,
                portfolio_name VARCHAR(150) DEFAULT 'Primary Portfolio',
                is_active BOOLEAN DEFAULT TRUE,
                total_invested NUMERIC DEFAULT 0.0,
                current_value NUMERIC DEFAULT 0.0,
                total_pnl NUMERIC DEFAULT 0.0,
                total_pnl_pct NUMERIC DEFAULT 0.0,
                risk_exposure_score NUMERIC DEFAULT 0.0,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- Portfolio Holdings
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

            -- Portfolio Risk Snapshots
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

            -- Portfolio CSV Upload History
            CREATE TABLE IF NOT EXISTS portfolio_csv_history (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) NOT NULL,
                filename VARCHAR(255) NOT NULL,
                row_count INTEGER NOT NULL,
                valid_count INTEGER NOT NULL,
                raw_csv_text TEXT,
                uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- Portfolio Analysis Reports (Persistent AI Analysis)
            CREATE TABLE IF NOT EXISTS portfolio_analysis_reports (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) NOT NULL,
                overview JSONB NOT NULL,
                stock_wise_analysis JSONB NOT NULL,
                risk_analysis JSONB NOT NULL,
                ai_suggestions JSONB NOT NULL,
                defense_report JSONB NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- Portfolio RAG Documents (Context Store for Vector Search)
            CREATE TABLE IF NOT EXISTS portfolio_rag_documents (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) NOT NULL,
                doc_type VARCHAR(50) NOT NULL,
                content TEXT NOT NULL,
                metadata JSONB,
                embedding vector(384),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            """)
            conn.commit()
            logger.info("Supabase database tables verified and initialized.")
            return True
    except Exception as e:
        logger.error(f"Failed to initialize database tables: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()


# --------------------------------------------------------------------------
# User Authentication & Biometrics Repository Layer
# --------------------------------------------------------------------------

def create_user(
    user_id: str,
    name: str,
    email: str,
    password_hash: str,
    biometric_consent: bool = True
) -> Optional[Dict[str, Any]]:
    """Creates a new user account in Supabase."""
    conn = get_db_connection()
    if not conn:
        return None
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
            INSERT INTO users (user_id, name, email, password_hash, biometric_consent, consent_timestamp)
            VALUES (%s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
            RETURNING id, user_id, name, email, face_registered, biometric_consent, created_at;
            """, (user_id.lower().strip(), name.strip(), email.lower().strip(), password_hash, biometric_consent))
            conn.commit()
            row = cur.fetchone()
            return dict(row) if row else None
    except Exception as e:
        logger.error(f"Error creating user: {e}")
        conn.rollback()
        return None
    finally:
        conn.close()


def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves user account by user_id."""
    conn = get_db_connection()
    if not conn:
        return None
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
            SELECT id, user_id, name, email, password_hash, face_registered,
                   biometric_consent, failed_attempts, locked_until, created_at
            FROM users
            WHERE user_id = %s;
            """, (user_id.lower().strip(),))
            row = cur.fetchone()
            return dict(row) if row else None
    except Exception as e:
        logger.error(f"Error fetching user by user_id: {e}")
        return None
    finally:
        conn.close()


def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    """Retrieves user account by email address."""
    conn = get_db_connection()
    if not conn:
        return None
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
            SELECT id, user_id, name, email, password_hash, face_registered,
                   biometric_consent, failed_attempts, locked_until, created_at
            FROM users
            WHERE email = %s;
            """, (email.lower().strip(),))
            row = cur.fetchone()
            return dict(row) if row else None
    except Exception as e:
        logger.error(f"Error fetching user by email: {e}")
        return None
    finally:
        conn.close()


def save_face_template(
    user_id: str,
    embedding: List[float],
    model_name: str = "VGG-Face",
    quality_score: float = 0.95
) -> bool:
    """Saves or updates facial embedding vector in Supabase."""
    conn = get_db_connection()
    if not conn:
        return False
    try:
        with conn.cursor() as cur:
            cur.execute("""
            INSERT INTO user_face_templates (user_id, embedding, model_name, quality_score, updated_at)
            VALUES (%s, %s, %s, %s, CURRENT_TIMESTAMP)
            ON CONFLICT (user_id) DO UPDATE
            SET embedding = EXCLUDED.embedding,
                model_name = EXCLUDED.model_name,
                quality_score = EXCLUDED.quality_score,
                updated_at = CURRENT_TIMESTAMP;
            """, (user_id.lower().strip(), json.dumps(embedding), model_name, quality_score))

            cur.execute("""
            UPDATE users SET face_registered = TRUE, updated_at = CURRENT_TIMESTAMP
            WHERE user_id = %s;
            """, (user_id.lower().strip(),))
            conn.commit()
            logger.info(f"Saved facial template for user {user_id}.")
            return True
    except Exception as e:
        logger.error(f"Error saving face template: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()


def get_face_template(user_id: str) -> Optional[List[float]]:
    """Retrieves stored facial embedding vector for a user."""
    conn = get_db_connection()
    if not conn:
        return None
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
            SELECT embedding FROM user_face_templates
            WHERE user_id = %s;
            """, (user_id.lower().strip(),))
            row = cur.fetchone()
            if row and row.get("embedding"):
                emb_val = row["embedding"]
                if isinstance(emb_val, str):
                    return json.loads(emb_val)
                return emb_val
            return None
    except Exception as e:
        logger.error(f"Error fetching face template: {e}")
        return None
    finally:
        conn.close()


def record_failed_attempt(user_id: str) -> int:
    """Increments failed attempt counter and sets lockout if threshold exceeded."""
    conn = get_db_connection()
    if not conn:
        return 0
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
            UPDATE users
            SET failed_attempts = failed_attempts + 1,
                locked_until = CASE WHEN failed_attempts + 1 >= 5 THEN CURRENT_TIMESTAMP + INTERVAL '15 minutes' ELSE locked_until END
            WHERE user_id = %s
            RETURNING failed_attempts, locked_until;
            """, (user_id.lower().strip(),))
            conn.commit()
            row = cur.fetchone()
            return row["failed_attempts"] if row else 0
    except Exception as e:
        logger.error(f"Error recording failed attempt: {e}")
        conn.rollback()
        return 0
    finally:
        conn.close()


def reset_failed_attempts(user_id: str):
    """Resets failed attempt counter upon successful authentication."""
    conn = get_db_connection()
    if not conn:
        return
    try:
        with conn.cursor() as cur:
            cur.execute("""
            UPDATE users
            SET failed_attempts = 0, locked_until = NULL
            WHERE user_id = %s;
            """, (user_id.lower().strip(),))
            conn.commit()
    except Exception as e:
        logger.error(f"Error resetting failed attempts: {e}")
        conn.rollback()
    finally:
        conn.close()


def log_auth_event(
    user_id: str,
    event_type: str,
    liveness_score: float = 0.0,
    face_similarity: float = 0.0,
    ip_address: Optional[str] = None
):
    """Appends an event to the authentication audit trail."""
    conn = get_db_connection()
    if not conn:
        return
    try:
        with conn.cursor() as cur:
            cur.execute("""
            INSERT INTO auth_audit_log (user_id, event_type, liveness_score, face_similarity, ip_address)
            VALUES (%s, %s, %s, %s, %s);
            """, (user_id.lower().strip(), event_type, liveness_score, face_similarity, ip_address or "127.0.0.1"))
            conn.commit()
    except Exception as e:
        logger.warning(f"Failed to log auth event: {e}")
        conn.rollback()
    finally:
        conn.close()


# --------------------------------------------------------------------------
# Portfolio Holdings Repository
# --------------------------------------------------------------------------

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
            clean_rows = []
            for r in rows:
                item = dict(r)
                item["quantity"] = float(item["quantity"]) if item.get("quantity") is not None else 0.0
                item["buy_price"] = float(item["buy_price"]) if item.get("buy_price") is not None else 0.0
                item["current_price"] = float(item["current_price"]) if item.get("current_price") is not None else item["buy_price"]
                clean_rows.append(item)
            return clean_rows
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
            clean_rows = []
            for r in rows:
                item = dict(r)
                item["quantity"] = float(item["quantity"]) if item.get("quantity") is not None else 0.0
                item["buy_price"] = float(item["buy_price"]) if item.get("buy_price") is not None else 0.0
                item["current_price"] = float(item["current_price"]) if item.get("current_price") is not None else item["buy_price"]
                clean_rows.append(item)
            return clean_rows
    except Exception as e:
        logger.error(f"Error fetching snapshots from Supabase: {e}")
        return []
    finally:
        conn.close()


# --------------------------------------------------------------------------
# CSV Upload History, Analysis Reports, and RAG Store
# --------------------------------------------------------------------------

def save_csv_upload_history(
    user_id: str,
    filename: str,
    row_count: int,
    valid_count: Optional[int] = None,
    raw_csv_text: str = ""
) -> int:
    """Logs CSV upload file metadata and returns history id."""
    conn = get_db_connection()
    if not conn:
        return 0
    try:
        val_count = valid_count if valid_count is not None else row_count
        with conn.cursor() as cur:
            cur.execute("""
            INSERT INTO portfolio_csv_history (user_id, filename, row_count, valid_count, raw_csv_text)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING id;
            """, (user_id, filename, row_count, val_count, raw_csv_text[:20000]))
            conn.commit()
            row = cur.fetchone()
            return row[0] if row else 0
    except Exception as e:
        logger.error(f"Error logging CSV history: {e}")
        conn.rollback()
        return 0
    finally:
        conn.close()


def get_csv_upload_history(user_id: str = "default_user", limit: int = 5) -> List[Dict[str, Any]]:
    """Retrieves recent CSV uploads for a user."""
    conn = get_db_connection()
    if not conn:
        return []
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
            SELECT id, user_id, filename, row_count, valid_count, uploaded_at
            FROM portfolio_csv_history
            WHERE user_id = %s
            ORDER BY uploaded_at DESC
            LIMIT %s;
            """, (user_id, limit))
            return [dict(r) for r in cur.fetchall()]
    except Exception as e:
        logger.error(f"Error fetching CSV history: {e}")
        return []
    finally:
        conn.close()


def save_portfolio_analysis_report(
    user_id: str,
    overview_or_report: Any,
    stock_wise: Optional[List[Dict[str, Any]]] = None,
    risk_analysis: Optional[Dict[str, Any]] = None,
    ai_suggestions: Optional[Dict[str, Any]] = None,
    defense_report: Optional[Dict[str, Any]] = None
) -> bool:
    """Stores a permanent full AI portfolio analysis report in Supabase."""
    conn = get_db_connection()
    if not conn:
        return False
    try:
        # Check if single report object was passed
        if isinstance(overview_or_report, dict) and "part1_overview" in overview_or_report:
            rep = overview_or_report
            ov = rep.get("part1_overview", {})
            sw = rep.get("part2_stock_analysis", [])
            ra = rep.get("part3_risk_analysis", {})
            sug = rep.get("part4_ai_suggestions", {})
            def_rep = rep.get("part5_defence_report", {})
        else:
            ov = overview_or_report if isinstance(overview_or_report, dict) else {}
            sw = stock_wise or []
            ra = risk_analysis or {}
            sug = ai_suggestions or {}
            def_rep = defense_report or {}

        with conn.cursor() as cur:
            cur.execute("""
            INSERT INTO portfolio_analysis_reports (
                user_id, overview, stock_wise_analysis, risk_analysis, ai_suggestions, defense_report
            ) VALUES (%s, %s, %s, %s, %s, %s);
            """, (
                user_id,
                json.dumps(ov),
                json.dumps(sw),
                json.dumps(ra),
                json.dumps(sug),
                json.dumps(def_rep)
            ))
            conn.commit()
            return True
    except Exception as e:
        logger.error(f"Error saving portfolio report: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()


def get_latest_portfolio_analysis_report(user_id: str = "default_user") -> Optional[Dict[str, Any]]:
    """Retrieves the most recent AI portfolio analysis report."""
    conn = get_db_connection()
    if not conn:
        return None
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
            SELECT id, user_id, overview, stock_wise_analysis, risk_analysis,
                   ai_suggestions, defense_report, created_at
            FROM portfolio_analysis_reports
            WHERE user_id = %s
            ORDER BY created_at DESC
            LIMIT 1;
            """, (user_id,))
            row = cur.fetchone()
            if row:
                res = dict(row)
                for k in ["overview", "stock_wise_analysis", "risk_analysis", "ai_suggestions", "defense_report"]:
                    if isinstance(res.get(k), str):
                        try:
                            res[k] = json.loads(res[k])
                        except Exception:
                            pass
                return {
                    "part1_overview": res.get("overview", {}),
                    "part2_stock_analysis": res.get("stock_wise_analysis", []),
                    "part3_risk_analysis": res.get("risk_analysis", {}),
                    "part4_ai_suggestions": res.get("ai_suggestions", {}),
                    "part5_defence_report": res.get("defense_report", {}),
                    "created_at": str(res.get("created_at"))
                }
            return None
    except Exception as e:
        logger.error(f"Error fetching latest portfolio report: {e}")
        return None
    finally:
        conn.close()


def index_portfolio_rag_documents(user_id: str, documents: List[Dict[str, Any]]) -> bool:
    """
    Indexes portfolio context documents with embeddings for RAG retrieval.
    """
    conn = get_db_connection()
    if not conn:
        return False
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM portfolio_rag_documents WHERE user_id = %s;", (user_id,))
            for d in documents:
                emb = d.get("embedding")
                if emb is not None:
                    cur.execute("""
                    INSERT INTO portfolio_rag_documents (user_id, doc_type, content, metadata, embedding)
                    VALUES (%s, %s, %s, %s, %s);
                    """, (user_id, d["doc_type"], d["content"], json.dumps(d.get("metadata", {})), emb))
                else:
                    cur.execute("""
                    INSERT INTO portfolio_rag_documents (user_id, doc_type, content, metadata)
                    VALUES (%s, %s, %s, %s);
                    """, (user_id, d["doc_type"], d["content"], json.dumps(d.get("metadata", {}))))
            conn.commit()
            logger.info(f"Indexed {len(documents)} RAG documents for user {user_id}.")
            return True
    except Exception as e:
        logger.error(f"Error indexing RAG documents: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()


def search_portfolio_rag_documents(user_id: str, query_embedding: Optional[List[float]] = None, limit: int = 5) -> List[Dict[str, Any]]:
    """
    Retrieves top relevant portfolio RAG context documents using pgvector distance
    or recency fallback.
    """
    conn = get_db_connection()
    if not conn:
        return []
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            if query_embedding is not None:
                try:
                    cur.execute("""
                    SELECT id, doc_type, content, metadata,
                           1 - (embedding <=> %s::vector) AS similarity
                    FROM portfolio_rag_documents
                    WHERE user_id = %s AND embedding IS NOT NULL
                    ORDER BY embedding <=> %s::vector
                    LIMIT %s;
                    """, (query_embedding, user_id, query_embedding, limit))
                    rows = cur.fetchall()
                    if rows:
                        return [dict(r) for r in rows]
                except Exception as ve:
                    logger.debug(f"pgvector query fallback: {ve}")
                    conn.rollback()

            cur.execute("""
            SELECT id, doc_type, content, metadata
            FROM portfolio_rag_documents
            WHERE user_id = %s
            ORDER BY id ASC
            LIMIT %s;
            """, (user_id, limit))
            rows = cur.fetchall()
            clean_rows = []
            for r in rows:
                item = dict(r)
                item["quantity"] = float(item["quantity"]) if item.get("quantity") is not None else 0.0
                item["buy_price"] = float(item["buy_price"]) if item.get("buy_price") is not None else 0.0
                item["current_price"] = float(item["current_price"]) if item.get("current_price") is not None else item["buy_price"]
                clean_rows.append(item)
            return clean_rows
    except Exception as e:
        logger.error(f"Error retrieving RAG documents: {e}")
        return []
    finally:
        conn.close()
