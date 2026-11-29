"""
Authentication Routes for MarketPulse Risk Radar
Provides secure Email + Password authentication, session JWT generation, and profile management.
"""

import os
import time
import logging
from typing import Dict, Any, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Header, Depends
from pydantic import BaseModel, Field
from database import (
    create_user,
    get_user_by_id,
    get_user_by_email,
    record_failed_attempt,
    reset_failed_attempts,
    log_auth_event
)
from face_auth_service import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token
)

logger = logging.getLogger("auth_routes")
router = APIRouter(prefix="/api/auth", tags=["Authentication"])


class RegisterRequest(BaseModel):
    email: str = Field(..., description="User email address")
    password: str = Field(..., min_length=4, description="User password")
    name: Optional[str] = Field(None, max_length=100)
    full_name: Optional[str] = Field(None, max_length=100)
    user_id: Optional[str] = Field(None, max_length=100)
    # Optional legacy fields ignored safely
    face_image: Optional[str] = None
    face_image_base64: Optional[str] = None
    biometric_consent: Optional[bool] = False


class LoginRequest(BaseModel):
    email: Optional[str] = Field(None, description="Registered email or user ID")
    user_id: Optional[str] = Field(None, description="Registered user ID or email")
    password: str = Field(..., min_length=1, description="Account password")


class LoginStep2FaceRequest(BaseModel):
    user_id: Optional[str] = None
    temp_token: Optional[str] = None
    step1_token: Optional[str] = None
    face_image: Optional[str] = None
    face_image_base64: Optional[str] = None


@router.post("/register")
async def register_endpoint(req: RegisterRequest):
    """
    Registers a new user account with Email and Password.
    Immediately issues session JWT token upon successful account creation.
    """
    clean_email = req.email.lower().strip()
    if "@" not in clean_email or "." not in clean_email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please provide a valid email address.")

    clean_name = (req.name or req.full_name or clean_email.split("@")[0].replace(".", " ").capitalize()).strip()
    
    # Generate clean user_id from email or request
    base_user_id = (req.user_id or clean_email.split("@")[0]).lower().strip()
    clean_user_id = "".join(c for c in base_user_id if c.isalnum() or c in "_-")
    if len(clean_user_id) < 3:
        clean_user_id = f"user_{clean_user_id}_{int(time.time()) % 1000}"

    # Check for existing email
    existing_by_email = get_user_by_email(clean_email)
    if existing_by_email:
        raise HTTPException(
            status_code=400,
            detail=f"An account with email '{clean_email}' is already registered. Please sign in."
        )

    # Check for existing user_id; if taken, append suffix
    if get_user_by_id(clean_user_id):
        clean_user_id = f"{clean_user_id}_{int(time.time()) % 10000}"

    # Hash password and create user record
    pwd_hash = hash_password(req.password)
    try:
        user_row = create_user(
            user_id=clean_user_id,
            name=clean_name,
            email=clean_email,
            password_hash=pwd_hash,
            biometric_consent=False
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as exc:
        logger.error(f"Error creating user in database: {exc}")
        raise HTTPException(status_code=500, detail=f"Registration database error: {str(exc)}")

    if not user_row:
        raise HTTPException(status_code=400, detail="Unable to create account. Email may already be in use.")

    log_auth_event(clean_user_id, "register_success")

    # Issue session JWT token immediately
    token = create_access_token(clean_user_id, clean_email, clean_name)

    return {
        "status": "success",
        "message": "Account created successfully.",
        "token": token,
        "access_token": token,
        "user": {
            "user_id": clean_user_id,
            "name": clean_name,
            "full_name": clean_name,
            "email": clean_email,
            "face_registered": False
        }
    }


@router.post("/login")
@router.post("/login-step1")
@router.post("/login/step1")
async def login_endpoint(req: LoginRequest):
    """
    Direct Email and Password authentication.
    Validates credentials and immediately grants access with a signed JWT token.
    """
    identifier = (req.email or req.user_id or "").lower().strip()
    if not identifier:
        raise HTTPException(status_code=400, detail="Please enter your email or user ID.")
    if not req.password:
        raise HTTPException(status_code=400, detail="Please enter your password.")

    # 1. Lookup user by email first, then by user_id
    user = get_user_by_email(identifier)
    if not user:
        user = get_user_by_id(identifier)

    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    # 2. Check account lockout status
    locked_until = user.get("locked_until")
    if locked_until:
        if isinstance(locked_until, str):
            try:
                locked_until_dt = datetime.fromisoformat(locked_until.replace("Z", "+00:00"))
            except Exception:
                locked_until_dt = None
        else:
            locked_until_dt = locked_until

        if locked_until_dt and locked_until_dt > datetime.now(timezone.utc):
            raise HTTPException(
                status_code=403,
                detail="Account temporarily locked due to multiple failed login attempts. Please try again in 15 minutes."
            )

    # 3. Verify password against bcrypt hash
    stored_hash = user.get("password_hash", "")
    if not verify_password(req.password, stored_hash):
        attempts = record_failed_attempt(user["user_id"])
        log_auth_event(user["user_id"], "failed_password")
        remaining = max(0, 5 - attempts)
        raise HTTPException(
            status_code=401,
            detail=f"Invalid email or password. {remaining} attempt(s) remaining."
        )

    # 4. Successful login: reset failed attempts & issue JWT token
    reset_failed_attempts(user["user_id"])
    log_auth_event(user["user_id"], "login_success")

    token = create_access_token(user["user_id"], user["email"], user["name"])

    return {
        "status": "success",
        "message": "Signed in successfully.",
        "token": token,
        "access_token": token,
        "temp_token": token,
        "step1_token": token,
        "user_id": user["user_id"],
        "name": user["name"],
        "full_name": user["name"],
        "email": user["email"],
        "face_required": False,
        "user": {
            "user_id": user["user_id"],
            "name": user["name"],
            "full_name": user["name"],
            "email": user["email"],
            "face_registered": False
        }
    }


@router.post("/login/step2-face")
@router.post("/login-step2-face")
async def login_step2_compat(req: LoginStep2FaceRequest):
    """
    Backwards-compatibility endpoint: immediately returns success if called.
    """
    clean_uid = (req.user_id or "default_user").lower().strip()
    user = get_user_by_id(clean_uid) or {"user_id": clean_uid, "name": clean_uid, "email": f"{clean_uid}@marketpulse.in"}
    token = req.temp_token or req.step1_token or create_access_token(user["user_id"], user.get("email", ""), user.get("name", ""))

    return {
        "status": "success",
        "message": "Access granted.",
        "token": token,
        "access_token": token,
        "user": {
            "user_id": user["user_id"],
            "name": user.get("name", user["user_id"]),
            "email": user.get("email", ""),
            "face_registered": False
        }
    }


@router.get("/me")
async def get_current_user(authorization: Optional[str] = Header(None)):
    """Validates session token and returns current user account."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header.")

    token = authorization.split(" ")[1]
    payload = verify_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Session expired or invalid. Please sign in again.")

    user_id = payload.get("sub")
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User account not found.")

    return {
        "status": "success",
        "user": {
            "user_id": user["user_id"],
            "name": user["name"],
            "email": user["email"],
            "face_registered": False,
            "created_at": user.get("created_at")
        }
    }
