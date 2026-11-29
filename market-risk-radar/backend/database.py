"""
Database connection and repository layer for Supabase PostgreSQL with resilient SQLite local fallback.
Handles user authentication, biometrics, portfolio holdings, risk audit snapshots,
and RAG vector document storage.
"""

import os
import json
import sqlite3
import logging
from datetime import datetime, timezone
from typing import Dict, List, Any, Optional
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

# Ensure environment is loaded
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

logger = logging.getLogger("database")
logging.basicConfig(level=logging.INFO)

# Supabase direct & pooler connection credentials with safe default fallback
DEFAULT_DATABASE_URL = "postgresql://postgres:Amol%2A%2A%2A%2A1234%21@db.yidgqozwbdubemgsyvgz.supabase.co:5432/postgres"
DATABASE_URL = os.getenv("DATABASE_URL") or DEFAULT_DATABASE_URL
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://yidgqozwbdubemgsyvgz.supabase.co")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "sb_publishable_h1QjqukxGZDRekYl2s40Qg_BhGS6uWH")

SQLITE_DB_PATH = os.path.join(os.path.dirname(__file__), "local_marketpulse.db")


# --------------------------------------------------------------------------
# Connection Management: Supabase PostgreSQL + Local SQLite
# --------------------------------------------------------------------------

def get_db_connection():
    """Returns a new psycopg2 connection to Supabase PostgreSQL, or None if unreachable."""
    if not DATABASE_URL:
        logger.warning("DATABASE_URL not set in environment.")
        return None
    try:
        conn = psycopg2.connect(DATABASE_URL, connect_timeout=5)
        return conn
    except Exception as e:
        logger.warning(f"Supabase PostgreSQL connection failed: {e}. Falling back to local store if needed.")
        return None


def get_sqlite_conn() -> sqlite3.Connection:
    """Returns a SQLite connection for resilient offline / fallback operations."""
    conn = sqlite3.connect(SQLITE_DB_PATH, timeout=10.0)
    conn.row_factory = sqlite3.Row
    return conn


def init_sqlite_db():
    """Initializes tables in the local SQLite fallback database."""
    conn = get_sqlite_conn()
    try:
        cur = conn.cursor()
        cur.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            face_registered INTEGER DEFAULT 0,
            biometric_consent INTEGER DEFAULT 1,
            consent_timestamp TEXT,
            failed_attempts INTEGER DEFAULT 0,
            locked_until TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS user_face_templates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT UNIQUE NOT NULL,
            embedding TEXT NOT NULL,
            model_name TEXT DEFAULT 'VGG-Face',
            template_version TEXT DEFAULT 'v1.0',
            quality_score REAL DEFAULT 0.95,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS auth_audit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT,
            event_type TEXT NOT NULL,
            liveness_score REAL DEFAULT 0.0,
            face_similarity REAL DEFAULT 0.0,
            ip_address TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS portfolio_holdings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT DEFAULT 'default_user',
            ticker TEXT NOT NULL,
            company_name TEXT,
            sector TEXT,
            quantity REAL NOT NULL,
            buy_price REAL NOT NULL,
            current_price REAL DEFAULT 0.0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS portfolio_risk_snapshots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT DEFAULT 'default_user',
            total_invested REAL NOT NULL,
            total_current_value REAL NOT NULL,
            portfolio_pnl REAL NOT NULL,
            portfolio_pnl_pct REAL NOT NULL,
            risk_exposure_score REAL NOT NULL,
            at_risk_capital REAL NOT NULL,
            exposed_holdings_count INTEGER NOT NULL,
            direct_risk_capital REAL NOT NULL,
            ripple_risk_capital REAL NOT NULL,
            safe_capital REAL NOT NULL,
            holdings_breakdown TEXT,
            executive_hedging_advice TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS portfolio_csv_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            filename TEXT NOT NULL,
            row_count INTEGER NOT NULL,
            valid_count INTEGER NOT NULL,
            raw_csv_text TEXT,
            uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS portfolio_analysis_reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            overview TEXT NOT NULL,
            stock_wise_analysis TEXT NOT NULL,
            risk_analysis TEXT NOT NULL,
            ai_suggestions TEXT NOT NULL,
            defense_report TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS portfolio_rag_documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            doc_type TEXT NOT NULL,
            content TEXT NOT NULL,
            metadata TEXT,
            embedding TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        """)
        conn.commit()
    except Exception as e:
        logger.error(f"Error initializing SQLite fallback DB: {e}")
    finally:
        conn.close()


def init_db():
    """Initializes tables in Supabase PostgreSQL and local SQLite fallback."""
    init_sqlite_db()
    conn = get_db_connection()
    if not conn:
        logger.warning("Supabase DB connection unavailable at startup. Local SQLite fallback is active.")
        seed_demo_accounts()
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
            CREATE TABLE IF NOT EXISTS public.users (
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
            CREATE TABLE IF NOT EXISTS public.user_face_templates (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) REFERENCES public.users(user_id) ON DELETE CASCADE UNIQUE,
                embedding JSONB NOT NULL,
                model_name VARCHAR(50) DEFAULT 'VGG-Face',
                template_version VARCHAR(20) DEFAULT 'v1.0',
                quality_score NUMERIC DEFAULT 0.95,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- Authentication Audit Trail
            CREATE TABLE IF NOT EXISTS public.auth_audit_log (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100),
                event_type VARCHAR(50) NOT NULL,
                liveness_score NUMERIC DEFAULT 0.0,
                face_similarity NUMERIC DEFAULT 0.0,
                ip_address VARCHAR(50),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- User Portfolios
            CREATE TABLE IF NOT EXISTS public.user_portfolios (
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
            CREATE TABLE IF NOT EXISTS public.portfolio_holdings (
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
            CREATE TABLE IF NOT EXISTS public.portfolio_risk_snapshots (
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
            CREATE TABLE IF NOT EXISTS public.portfolio_csv_history (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(100) NOT NULL,
                filename VARCHAR(255) NOT NULL,
                row_count INTEGER NOT NULL,
                valid_count INTEGER NOT NULL,
                raw_csv_text TEXT,
                uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- Portfolio Analysis Reports (Persistent AI Analysis)
            CREATE TABLE IF NOT EXISTS public.portfolio_analysis_reports (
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
            CREATE TABLE IF NOT EXISTS public.portfolio_rag_documents (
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
            logger.info("Supabase PostgreSQL public.* tables verified and initialized.")
            seed_demo_accounts()
            return True
    except Exception as e:
        logger.error(f"Failed to initialize database tables: {e}")
        conn.rollback()
        seed_demo_accounts()
        return False
    finally:
        conn.close()


def seed_demo_accounts():
    """Seeds or updates default demo accounts with valid bcrypt hashes."""
    demo_users = [
        {
            "user_id": "amol_patil",
            "name": "Amol Patil",
            "email": "amol@fintech.in",
            "password_hash": "$2b$12$9DEoovmE5VNdBgMUi0lFlepNPFiVuivcR6b9hCDuE5ZyZoFqsCSsK"  # Amol@12345
        },
        {
            "user_id": "demo_investor",
            "name": "Institutional Investor",
            "email": "demo@marketpulse.in",
            "password_hash": "$2b$12$9DEoovmE5VNdBgMUi0lFlepNPFiVuivcR6b9hCDuE5ZyZoFqsCSsK"  # Amol@12345
        }
    ]

    # Seed in Supabase PostgreSQL
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                for u in demo_users:
                    cur.execute("""
                    INSERT INTO public.users (user_id, name, email, password_hash, face_registered, biometric_consent)
                    VALUES (%s, %s, %s, %s, TRUE, TRUE)
                    ON CONFLICT (user_id) DO UPDATE
                    SET password_hash = EXCLUDED.password_hash,
                        email = EXCLUDED.email,
                        name = EXCLUDED.name,
                        updated_at = CURRENT_TIMESTAMP;
                    """, (u["user_id"], u["name"], u["email"], u["password_hash"]))
                conn.commit()
                logger.info("Demo accounts seeded in Supabase PostgreSQL.")
        except Exception as e:
            logger.warning(f"Note on Supabase demo seeding: {e}")
            conn.rollback()
        finally:
            conn.close()

    # Seed in SQLite
    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        now_iso = datetime.now(timezone.utc).isoformat()
        for u in demo_users:
            s_cur.execute("""
            INSERT OR REPLACE INTO users (user_id, name, email, password_hash, face_registered, biometric_consent, created_at, updated_at)
            VALUES (?, ?, ?, ?, 1, 1, ?, ?);
            """, (u["user_id"], u["name"], u["email"], u["password_hash"], now_iso, now_iso))
        s_conn.commit()
        logger.info("Demo accounts seeded in SQLite fallback.")
    except Exception as se:
        logger.warning(f"Note on SQLite demo seeding: {se}")
    finally:
        s_conn.close()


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
    """
    Creates a new user account in Supabase PostgreSQL, with automatic mirror and fallback to SQLite.
    Raises ValueError if user_id or email already exists.
    """
    clean_uid = user_id.lower().strip()
    clean_email = email.lower().strip()
    clean_name = name.strip()

    # Pre-check for duplicate user_id or email
    existing_id = get_user_by_id(clean_uid)
    if existing_id:
        raise ValueError(f"User ID '{clean_uid}' is already registered. Please sign in or use another ID.")

    existing_mail = get_user_by_email(clean_email)
    if existing_mail:
        raise ValueError(f"Email '{clean_email}' is already associated with an account. Please sign in.")

    # 1. Try Supabase PostgreSQL
    conn = get_db_connection()
    user_row = None
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                INSERT INTO public.users (user_id, name, email, password_hash, biometric_consent, consent_timestamp)
                VALUES (%s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
                RETURNING id, user_id, name, email, face_registered, biometric_consent, created_at;
                """, (clean_uid, clean_name, clean_email, password_hash, biometric_consent))
                conn.commit()
                row = cur.fetchone()
                if row:
                    user_row = dict(row)
        except Exception as e:
            conn.rollback()
            err_str = str(e).lower()
            if "duplicate" in err_str or "unique constraint" in err_str:
                if "email" in err_str:
                    raise ValueError(f"Email '{clean_email}' is already registered.")
                raise ValueError(f"User ID '{clean_uid}' is already registered.")
            logger.warning(f"Supabase PostgreSQL create_user error: {e}. Writing to SQLite fallback.")
        finally:
            conn.close()

    # 2. Write to SQLite fallback (always keep SQLite synchronized)
    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        now_iso = datetime.now(timezone.utc).isoformat()
        s_cur.execute("""
        INSERT OR REPLACE INTO users (user_id, name, email, password_hash, biometric_consent, consent_timestamp, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?);
        """, (clean_uid, clean_name, clean_email, password_hash, 1 if biometric_consent else 0, now_iso, now_iso, now_iso))
        s_conn.commit()
        last_id = s_cur.lastrowid

        if not user_row:
            user_row = {
                "id": last_id,
                "user_id": clean_uid,
                "name": clean_name,
                "email": clean_email,
                "face_registered": False,
                "biometric_consent": biometric_consent,
                "created_at": now_iso
            }
    except Exception as se:
        err_str = str(se).lower()
        if "unique" in err_str or "already exists" in err_str:
            raise ValueError(f"User ID or Email already registered in system.")
        logger.error(f"Error saving user to SQLite fallback: {se}")
    finally:
        s_conn.close()

    return user_row


def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves user account by user_id from Supabase or local SQLite fallback."""
    clean_uid = user_id.lower().strip()

    # 1. Try Supabase PostgreSQL
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                SELECT id, user_id, name, email, password_hash, face_registered,
                       biometric_consent, failed_attempts, locked_until, created_at
                FROM public.users
                WHERE user_id = %s;
                """, (clean_uid,))
                row = cur.fetchone()
                if row:
                    res = dict(row)
                    # Mirror to SQLite for offline resilience
                    try:
                        s_conn = get_sqlite_conn()
                        s_cur = s_conn.cursor()
                        s_cur.execute("""
                        INSERT OR REPLACE INTO users (user_id, name, email, password_hash, face_registered, biometric_consent, failed_attempts)
                        VALUES (?, ?, ?, ?, ?, ?, ?);
                        """, (
                            res["user_id"], res["name"], res["email"], res["password_hash"],
                            1 if res.get("face_registered") else 0,
                            1 if res.get("biometric_consent") else 0,
                            res.get("failed_attempts", 0)
                        ))
                        s_conn.commit()
                        s_conn.close()
                    except Exception:
                        pass
                    return res
        except Exception as e:
            logger.warning(f"Error fetching user from Supabase: {e}. Trying SQLite fallback.")
        finally:
            conn.close()

    # 2. Fallback to SQLite
    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        SELECT id, user_id, name, email, password_hash, face_registered,
               biometric_consent, failed_attempts, locked_until, created_at
        FROM users
        WHERE user_id = ?;
        """, (clean_uid,))
        row = s_cur.fetchone()
        if row:
            res = dict(row)
            res["face_registered"] = bool(res.get("face_registered"))
            res["biometric_consent"] = bool(res.get("biometric_consent"))
            return res
        return None
    except Exception as se:
        logger.error(f"Error querying SQLite for user: {se}")
        return None
    finally:
        s_conn.close()


def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    """Retrieves user account by email address from Supabase or local SQLite fallback."""
    clean_email = email.lower().strip()

    # 1. Try Supabase PostgreSQL
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                SELECT id, user_id, name, email, password_hash, face_registered,
                       biometric_consent, failed_attempts, locked_until, created_at
                FROM public.users
                WHERE email = %s;
                """, (clean_email,))
                row = cur.fetchone()
                if row:
                    return dict(row)
        except Exception as e:
            logger.warning(f"Error fetching user by email from Supabase: {e}")
        finally:
            conn.close()

    # 2. Fallback to SQLite
    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        SELECT id, user_id, name, email, password_hash, face_registered,
               biometric_consent, failed_attempts, locked_until, created_at
        FROM users
        WHERE email = ?;
        """, (clean_email,))
        row = s_cur.fetchone()
        if row:
            res = dict(row)
            res["face_registered"] = bool(res.get("face_registered"))
            res["biometric_consent"] = bool(res.get("biometric_consent"))
            return res
        return None
    except Exception as se:
        logger.error(f"Error querying SQLite for user by email: {se}")
        return None
    finally:
        s_conn.close()


def save_face_template(
    user_id: str,
    embedding: List[float],
    model_name: str = "VGG-Face",
    quality_score: float = 0.95
) -> bool:
    """Saves or updates facial embedding vector in Supabase and local SQLite fallback."""
    clean_uid = user_id.lower().strip()
    emb_json = json.dumps(embedding)
    now_iso = datetime.now(timezone.utc).isoformat()
    pg_success = False

    # 1. Try Supabase PostgreSQL
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                cur.execute("""
                INSERT INTO public.user_face_templates (user_id, embedding, model_name, quality_score, updated_at)
                VALUES (%s, %s, %s, %s, CURRENT_TIMESTAMP)
                ON CONFLICT (user_id) DO UPDATE
                SET embedding = EXCLUDED.embedding,
                    model_name = EXCLUDED.model_name,
                    quality_score = EXCLUDED.quality_score,
                    updated_at = CURRENT_TIMESTAMP;
                """, (clean_uid, emb_json, model_name, quality_score))

                cur.execute("""
                UPDATE public.users SET face_registered = TRUE, updated_at = CURRENT_TIMESTAMP
                WHERE user_id = %s;
                """, (clean_uid,))
                conn.commit()
                pg_success = True
                logger.info(f"Saved facial template for user {clean_uid} in Supabase.")
        except Exception as e:
            logger.warning(f"Error saving face template to Supabase: {e}. Writing to SQLite fallback.")
            conn.rollback()
        finally:
            conn.close()

    # 2. Always persist to SQLite fallback
    s_conn = get_sqlite_conn()
    sqlite_success = False
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        INSERT OR REPLACE INTO user_face_templates (user_id, embedding, model_name, quality_score, updated_at)
        VALUES (?, ?, ?, ?, ?);
        """, (clean_uid, emb_json, model_name, quality_score, now_iso))

        s_cur.execute("""
        UPDATE users SET face_registered = 1, updated_at = ?
        WHERE user_id = ?;
        """, (now_iso, clean_uid))
        s_conn.commit()
        sqlite_success = True
        logger.info(f"Saved facial template for user {clean_uid} in SQLite fallback.")
    except Exception as se:
        logger.error(f"Error saving face template to SQLite: {se}")
    finally:
        s_conn.close()

    return pg_success or sqlite_success


def get_face_template(user_id: str) -> Optional[List[float]]:
    """Retrieves stored facial embedding vector for a user from Supabase or SQLite fallback."""
    clean_uid = user_id.lower().strip()

    # 1. Try Supabase PostgreSQL
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                SELECT embedding FROM public.user_face_templates
                WHERE user_id = %s;
                """, (clean_uid,))
                row = cur.fetchone()
                if row and row.get("embedding"):
                    emb_val = row["embedding"]
                    if isinstance(emb_val, str):
                        return json.loads(emb_val)
                    return emb_val
        except Exception as e:
            logger.warning(f"Error fetching face template from Supabase: {e}")
        finally:
            conn.close()

    # 2. Fallback to SQLite
    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        SELECT embedding FROM user_face_templates
        WHERE user_id = ?;
        """, (clean_uid,))
        row = s_cur.fetchone()
        if row and row["embedding"]:
            return json.loads(row["embedding"])
        return None
    except Exception as se:
        logger.error(f"Error fetching face template from SQLite: {se}")
        return None
    finally:
        s_conn.close()


def record_failed_attempt(user_id: str) -> int:
    """Increments failed attempt counter and sets lockout if threshold exceeded."""
    clean_uid = user_id.lower().strip()
    attempts = 0

    # 1. Try Supabase PostgreSQL
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                UPDATE public.users
                SET failed_attempts = failed_attempts + 1,
                    locked_until = CASE WHEN failed_attempts + 1 >= 5 THEN CURRENT_TIMESTAMP + INTERVAL '15 minutes' ELSE locked_until END
                WHERE user_id = %s
                RETURNING failed_attempts, locked_until;
                """, (clean_uid,))
                conn.commit()
                row = cur.fetchone()
                if row:
                    attempts = row["failed_attempts"]
        except Exception as e:
            logger.warning(f"Error recording failed attempt in Supabase: {e}")
            conn.rollback()
        finally:
            conn.close()

    # 2. Update SQLite
    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("UPDATE users SET failed_attempts = failed_attempts + 1 WHERE user_id = ?;", (clean_uid,))
        s_conn.commit()
        if attempts == 0:
            s_cur.execute("SELECT failed_attempts FROM users WHERE user_id = ?;", (clean_uid,))
            r = s_cur.fetchone()
            if r:
                attempts = r["failed_attempts"]
    except Exception:
        pass
    finally:
        s_conn.close()

    return attempts


def reset_failed_attempts(user_id: str):
    """Resets failed attempt counter upon successful authentication."""
    clean_uid = user_id.lower().strip()

    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                cur.execute("""
                UPDATE public.users
                SET failed_attempts = 0, locked_until = NULL
                WHERE user_id = %s;
                """, (clean_uid,))
                conn.commit()
        except Exception as e:
            logger.warning(f"Error resetting failed attempts in Supabase: {e}")
            conn.rollback()
        finally:
            conn.close()

    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE user_id = ?;", (clean_uid,))
        s_conn.commit()
    except Exception:
        pass
    finally:
        s_conn.close()


def log_auth_event(
    user_id: str,
    event_type: str,
    liveness_score: float = 0.0,
    face_similarity: float = 0.0,
    ip_address: Optional[str] = None
):
    """Appends an event to the authentication audit trail in Supabase and SQLite."""
    clean_uid = user_id.lower().strip()

    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                cur.execute("""
                INSERT INTO public.auth_audit_log (user_id, event_type, liveness_score, face_similarity, ip_address)
                VALUES (%s, %s, %s, %s, %s);
                """, (clean_uid, event_type, liveness_score, face_similarity, ip_address or "127.0.0.1"))
                conn.commit()
        except Exception as e:
            logger.warning(f"Failed to log auth event in Supabase: {e}")
            conn.rollback()
        finally:
            conn.close()

    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        INSERT INTO auth_audit_log (user_id, event_type, liveness_score, face_similarity, ip_address)
        VALUES (?, ?, ?, ?, ?);
        """, (clean_uid, event_type, liveness_score, face_similarity, ip_address or "127.0.0.1"))
        s_conn.commit()
    except Exception:
        pass
    finally:
        s_conn.close()


# --------------------------------------------------------------------------
# Portfolio Holdings Repository
# --------------------------------------------------------------------------

def save_holdings(user_id: str, holdings: List[Dict[str, Any]]) -> bool:
    """Replaces current user portfolio holdings in Supabase PostgreSQL and SQLite."""
    pg_success = False

    # 1. Try Supabase PostgreSQL
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM public.portfolio_holdings WHERE user_id = %s;", (user_id,))
                for h in holdings:
                    cur.execute("""
                    INSERT INTO public.portfolio_holdings (user_id, ticker, company_name, sector, quantity, buy_price, current_price)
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
                pg_success = True
                logger.info(f"Saved {len(holdings)} holdings for user {user_id} to Supabase.")
        except Exception as e:
            logger.warning(f"Error saving holdings to Supabase: {e}")
            conn.rollback()
        finally:
            conn.close()

    # 2. Save to SQLite fallback
    s_conn = get_sqlite_conn()
    sqlite_success = False
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("DELETE FROM portfolio_holdings WHERE user_id = ?;", (user_id,))
        now_iso = datetime.now(timezone.utc).isoformat()
        for h in holdings:
            s_cur.execute("""
            INSERT INTO portfolio_holdings (user_id, ticker, company_name, sector, quantity, buy_price, current_price, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
            """, (
                user_id,
                h["ticker"].upper().strip(),
                h.get("company_name", h["ticker"]),
                h.get("sector", "General Market"),
                float(h["quantity"]),
                float(h["buy_price"]),
                float(h.get("current_price", h["buy_price"])),
                now_iso,
                now_iso
            ))
        s_conn.commit()
        sqlite_success = True
        logger.info(f"Saved {len(holdings)} holdings for user {user_id} in SQLite fallback.")
    except Exception as se:
        logger.error(f"Error saving holdings to SQLite fallback: {se}")
    finally:
        s_conn.close()

    return pg_success or sqlite_success


def get_holdings(user_id: str = "default_user") -> List[Dict[str, Any]]:
    """Retrieves all holdings for a given user from Supabase PostgreSQL or SQLite fallback."""
    # 1. Try Supabase PostgreSQL
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                SELECT id, user_id, ticker, company_name, sector, quantity, buy_price, current_price, created_at, updated_at
                FROM public.portfolio_holdings
                WHERE user_id = %s
                ORDER BY id ASC;
                """, (user_id,))
                rows = cur.fetchall()
                if rows:
                    clean_rows = []
                    for r in rows:
                        item = dict(r)
                        item["quantity"] = float(item["quantity"]) if item.get("quantity") is not None else 0.0
                        item["buy_price"] = float(item["buy_price"]) if item.get("buy_price") is not None else 0.0
                        item["current_price"] = float(item["current_price"]) if item.get("current_price") is not None else item["buy_price"]
                        clean_rows.append(item)
                    return clean_rows
        except Exception as e:
            logger.warning(f"Error fetching holdings from Supabase: {e}. Trying SQLite.")
        finally:
            conn.close()

    # 2. Fallback to SQLite
    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        SELECT id, user_id, ticker, company_name, sector, quantity, buy_price, current_price, created_at, updated_at
        FROM portfolio_holdings
        WHERE user_id = ?
        ORDER BY id ASC;
        """, (user_id,))
        rows = s_cur.fetchall()
        clean_rows = []
        for r in rows:
            item = dict(r)
            item["quantity"] = float(item["quantity"]) if item.get("quantity") is not None else 0.0
            item["buy_price"] = float(item["buy_price"]) if item.get("buy_price") is not None else 0.0
            item["current_price"] = float(item["current_price"]) if item.get("current_price") is not None else item["buy_price"]
            clean_rows.append(item)
        return clean_rows
    except Exception as se:
        logger.error(f"Error fetching holdings from SQLite: {se}")
        return []
    finally:
        s_conn.close()


def clear_holdings(user_id: str = "default_user") -> bool:
    """Deletes all holdings for a user in Supabase and SQLite."""
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM public.portfolio_holdings WHERE user_id = %s;", (user_id,))
                conn.commit()
        except Exception:
            pass
        finally:
            conn.close()

    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("DELETE FROM portfolio_holdings WHERE user_id = ?;", (user_id,))
        s_conn.commit()
    except Exception:
        pass
    finally:
        s_conn.close()
    return True


def save_portfolio_snapshot(snapshot: Dict[str, Any]) -> bool:
    """Records an audit snapshot of calculated portfolio risk exposure into Supabase & SQLite."""
    uid = snapshot.get("user_id", "default_user")
    tot_inv = float(snapshot.get("total_invested", 0.0))
    tot_val = float(snapshot.get("total_current_value", 0.0))
    pnl = float(snapshot.get("portfolio_pnl", 0.0))
    pnl_pct = float(snapshot.get("portfolio_pnl_pct", 0.0))
    risk_score = float(snapshot.get("risk_exposure_score", 0.0))
    at_risk = float(snapshot.get("at_risk_capital", 0.0))
    exp_count = int(snapshot.get("exposed_holdings_count", 0))
    dir_risk = float(snapshot.get("direct_risk_capital", 0.0))
    rip_risk = float(snapshot.get("ripple_risk_capital", 0.0))
    safe_cap = float(snapshot.get("safe_capital", 0.0))
    breakdown_json = json.dumps(snapshot.get("holdings_breakdown", []))
    hedging = snapshot.get("executive_hedging_advice", "")

    # 1. Supabase PostgreSQL
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                cur.execute("""
                INSERT INTO public.portfolio_risk_snapshots (
                    user_id, total_invested, total_current_value, portfolio_pnl, portfolio_pnl_pct,
                    risk_exposure_score, at_risk_capital, exposed_holdings_count,
                    direct_risk_capital, ripple_risk_capital, safe_capital,
                    holdings_breakdown, executive_hedging_advice
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s);
                """, (uid, tot_inv, tot_val, pnl, pnl_pct, risk_score, at_risk, exp_count, dir_risk, rip_risk, safe_cap, breakdown_json, hedging))
                conn.commit()
                logger.info("Saved portfolio risk snapshot to Supabase.")
        except Exception as e:
            logger.warning(f"Error saving snapshot to Supabase: {e}")
            conn.rollback()
        finally:
            conn.close()

    # 2. SQLite fallback
    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        INSERT INTO portfolio_risk_snapshots (
            user_id, total_invested, total_current_value, portfolio_pnl, portfolio_pnl_pct,
            risk_exposure_score, at_risk_capital, exposed_holdings_count,
            direct_risk_capital, ripple_risk_capital, safe_capital,
            holdings_breakdown, executive_hedging_advice
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
        """, (uid, tot_inv, tot_val, pnl, pnl_pct, risk_score, at_risk, exp_count, dir_risk, rip_risk, safe_cap, breakdown_json, hedging))
        s_conn.commit()
    except Exception as se:
        logger.error(f"Error saving snapshot to SQLite fallback: {se}")
    finally:
        s_conn.close()

    return True


def get_portfolio_snapshots(user_id: str = "default_user", limit: int = 10) -> List[Dict[str, Any]]:
    """Fetches recent portfolio risk audit snapshots from Supabase or SQLite fallback."""
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                SELECT id, user_id, total_invested, total_current_value, portfolio_pnl, portfolio_pnl_pct,
                       risk_exposure_score, at_risk_capital, exposed_holdings_count,
                       direct_risk_capital, ripple_risk_capital, safe_capital,
                       holdings_breakdown, executive_hedging_advice, created_at
                FROM public.portfolio_risk_snapshots
                WHERE user_id = %s
                ORDER BY created_at DESC
                LIMIT %s;
                """, (user_id, limit))
                rows = cur.fetchall()
                if rows:
                    return [dict(r) for r in rows]
        except Exception as e:
            logger.warning(f"Error fetching snapshots from Supabase: {e}")
        finally:
            conn.close()

    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        SELECT id, user_id, total_invested, total_current_value, portfolio_pnl, portfolio_pnl_pct,
               risk_exposure_score, at_risk_capital, exposed_holdings_count,
               direct_risk_capital, ripple_risk_capital, safe_capital,
               holdings_breakdown, executive_hedging_advice, created_at
        FROM portfolio_risk_snapshots
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT ?;
        """, (user_id, limit))
        rows = s_cur.fetchall()
        return [dict(r) for r in rows]
    except Exception as se:
        logger.error(f"Error fetching snapshots from SQLite: {se}")
        return []
    finally:
        s_conn.close()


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
    val_count = valid_count if valid_count is not None else row_count
    csv_trunc = raw_csv_text[:20000]
    hist_id = 0

    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                cur.execute("""
                INSERT INTO public.portfolio_csv_history (user_id, filename, row_count, valid_count, raw_csv_text)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id;
                """, (user_id, filename, row_count, val_count, csv_trunc))
                conn.commit()
                row = cur.fetchone()
                if row:
                    hist_id = row[0]
        except Exception as e:
            logger.warning(f"Error logging CSV history in Supabase: {e}")
            conn.rollback()
        finally:
            conn.close()

    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        INSERT INTO portfolio_csv_history (user_id, filename, row_count, valid_count, raw_csv_text)
        VALUES (?, ?, ?, ?, ?);
        """, (user_id, filename, row_count, val_count, csv_trunc))
        s_conn.commit()
        if hist_id == 0:
            hist_id = s_cur.lastrowid
    except Exception as se:
        logger.error(f"Error logging CSV history in SQLite: {se}")
    finally:
        s_conn.close()

    return hist_id


def get_csv_upload_history(user_id: str = "default_user", limit: int = 5) -> List[Dict[str, Any]]:
    """Retrieves recent CSV uploads for a user from Supabase or SQLite."""
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                SELECT id, user_id, filename, row_count, valid_count, uploaded_at
                FROM public.portfolio_csv_history
                WHERE user_id = %s
                ORDER BY uploaded_at DESC
                LIMIT %s;
                """, (user_id, limit))
                rows = cur.fetchall()
                if rows:
                    return [dict(r) for r in rows]
        except Exception as e:
            logger.warning(f"Error fetching CSV history from Supabase: {e}")
        finally:
            conn.close()

    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        SELECT id, user_id, filename, row_count, valid_count, uploaded_at
        FROM portfolio_csv_history
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT ?;
        """, (user_id, limit))
        return [dict(r) for r in s_cur.fetchall()]
    except Exception as se:
        logger.error(f"Error fetching CSV history from SQLite: {se}")
        return []
    finally:
        s_conn.close()


def save_portfolio_analysis_report(
    user_id: str,
    overview_or_report: Any,
    stock_wise: Optional[List[Dict[str, Any]]] = None,
    risk_analysis: Optional[Dict[str, Any]] = None,
    ai_suggestions: Optional[Dict[str, Any]] = None,
    defense_report: Optional[Dict[str, Any]] = None
) -> bool:
    """Stores a permanent full AI portfolio analysis report in Supabase and SQLite."""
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

    ov_j = json.dumps(ov)
    sw_j = json.dumps(sw)
    ra_j = json.dumps(ra)
    sug_j = json.dumps(sug)
    def_j = json.dumps(def_rep)

    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                cur.execute("""
                INSERT INTO public.portfolio_analysis_reports (
                    user_id, overview, stock_wise_analysis, risk_analysis, ai_suggestions, defense_report
                ) VALUES (%s, %s, %s, %s, %s, %s);
                """, (user_id, ov_j, sw_j, ra_j, sug_j, def_j))
                conn.commit()
        except Exception as e:
            logger.warning(f"Error saving report to Supabase: {e}")
            conn.rollback()
        finally:
            conn.close()

    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        INSERT INTO portfolio_analysis_reports (
            user_id, overview, stock_wise_analysis, risk_analysis, ai_suggestions, defense_report
        ) VALUES (?, ?, ?, ?, ?, ?);
        """, (user_id, ov_j, sw_j, ra_j, sug_j, def_j))
        s_conn.commit()
    except Exception as se:
        logger.error(f"Error saving report to SQLite: {se}")
    finally:
        s_conn.close()

    return True


def get_latest_portfolio_analysis_report(user_id: str = "default_user") -> Optional[Dict[str, Any]]:
    """Retrieves the most recent AI portfolio analysis report."""
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("""
                SELECT id, user_id, overview, stock_wise_analysis, risk_analysis,
                       ai_suggestions, defense_report, created_at
                FROM public.portfolio_analysis_reports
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
        except Exception as e:
            logger.warning(f"Error fetching report from Supabase: {e}")
        finally:
            conn.close()

    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        SELECT id, user_id, overview, stock_wise_analysis, risk_analysis,
               ai_suggestions, defense_report, created_at
        FROM portfolio_analysis_reports
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT 1;
        """, (user_id,))
        row = s_cur.fetchone()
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
    except Exception as se:
        logger.error(f"Error fetching report from SQLite: {se}")
        return None
    finally:
        s_conn.close()


def index_portfolio_rag_documents(user_id: str, documents: List[Dict[str, Any]]) -> bool:
    """Indexes portfolio context documents with embeddings for RAG retrieval."""
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM public.portfolio_rag_documents WHERE user_id = %s;", (user_id,))
                for d in documents:
                    emb = d.get("embedding")
                    if emb is not None:
                        cur.execute("""
                        INSERT INTO public.portfolio_rag_documents (user_id, doc_type, content, metadata, embedding)
                        VALUES (%s, %s, %s, %s, %s);
                        """, (user_id, d["doc_type"], d["content"], json.dumps(d.get("metadata", {})), emb))
                    else:
                        cur.execute("""
                        INSERT INTO public.portfolio_rag_documents (user_id, doc_type, content, metadata)
                        VALUES (%s, %s, %s, %s);
                        """, (user_id, d["doc_type"], d["content"], json.dumps(d.get("metadata", {}))))
                conn.commit()
                logger.info(f"Indexed {len(documents)} RAG documents for user {user_id} in Supabase.")
        except Exception as e:
            logger.warning(f"Error indexing RAG documents in Supabase: {e}")
            conn.rollback()
        finally:
            conn.close()

    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("DELETE FROM portfolio_rag_documents WHERE user_id = ?;", (user_id,))
        for d in documents:
            emb = d.get("embedding")
            emb_str = json.dumps(emb) if emb is not None else None
            s_cur.execute("""
            INSERT INTO portfolio_rag_documents (user_id, doc_type, content, metadata, embedding)
            VALUES (?, ?, ?, ?, ?);
            """, (user_id, d["doc_type"], d["content"], json.dumps(d.get("metadata", {})), emb_str))
        s_conn.commit()
    except Exception as se:
        logger.error(f"Error indexing RAG documents in SQLite: {se}")
    finally:
        s_conn.close()

    return True


def search_portfolio_rag_documents(user_id: str, query_embedding: Optional[List[float]] = None, limit: int = 5) -> List[Dict[str, Any]]:
    """Retrieves top relevant portfolio RAG context documents using pgvector distance or SQLite fallback."""
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                if query_embedding is not None:
                    try:
                        cur.execute("""
                        SELECT id, doc_type, content, metadata,
                               1 - (embedding <=> %s::vector) AS similarity
                        FROM public.portfolio_rag_documents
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
                FROM public.portfolio_rag_documents
                WHERE user_id = %s
                ORDER BY id ASC
                LIMIT %s;
                """, (user_id, limit))
                rows = cur.fetchall()
                if rows:
                    return [dict(r) for r in rows]
        except Exception as e:
            logger.warning(f"Error retrieving RAG docs from Supabase: {e}")
        finally:
            conn.close()

    s_conn = get_sqlite_conn()
    try:
        s_cur = s_conn.cursor()
        s_cur.execute("""
        SELECT id, doc_type, content, metadata
        FROM portfolio_rag_documents
        WHERE user_id = ?
        ORDER BY id ASC
        LIMIT ?;
        """, (user_id, limit))
        rows = s_cur.fetchall()
        return [dict(r) for r in rows]
    except Exception as se:
        logger.error(f"Error retrieving RAG docs from SQLite: {se}")
        return []
    finally:
        s_conn.close()
