import random
from datetime import datetime, timedelta
from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from models.user import User
from app.schemas import (
    UserRegisterRequest, 
    UserLoginRequest, 
    TokenResponse,
    OTPLoginRequest,
    OTPVerifyRequest,
    OTPResendRequest,
    OTPResponse
)
from app.security import hash_password, verify_password, create_access_token
from services.email_service import send_real_otp_email

router = APIRouter(prefix="/auth", tags=["Authentication"])

# In-memory store for active OTPs: { email: { "otp": "123456", "expires_at": datetime, "user_id": int } }
otp_store: Dict[str, Dict[str, Any]] = {}


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(user_data: UserRegisterRequest, db: Session = Depends(get_db)):
    """
    User registration endpoint. Requires email and password.
    Hashes password using bcrypt before persisting to database.
    """
    # Step 1: Check existing user
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists."
        )

    # Step 2: Hash password
    secured_password = hash_password(user_data.password)

    # Step 3: Create and commit new user
    new_user = User(
        email=user_data.email,
        hashed_password=secured_password,
        role=user_data.role or "Security Analyst"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "User registered successfully! You can now log in with your credentials and OTP.",
        "user_id": new_user.id,
        "email": new_user.email
    }


@router.post("/request-otp", response_model=OTPResponse)
def request_login_otp(login_data: OTPLoginRequest, db: Session = Depends(get_db)):
    """
    Step 1 of OTP Login:
    Verifies user password, then generates a 6-digit OTP code valid for 5 minutes.
    """
    # Verify user exists
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    # Verify password created during registration
    if not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    # Generate 6-digit OTP
    otp_code = f"{random.randint(100000, 999999)}"
    expires_at = datetime.utcnow() + timedelta(minutes=5)

    otp_store[user.email] = {
        "otp": otp_code,
        "expires_at": expires_at,
        "user_id": user.id
    }

    # Dispatch real email via SMTP
    success, send_msg = send_real_otp_email(user.email, otp_code)
    display_msg = f"Verification code sent to {user.email}." if success else f"OTP generated. Delivery note: {send_msg}"

    return {
        "status": "otp_sent",
        "message": display_msg,
        "email": user.email,
        "expires_in_seconds": 300
    }


@router.post("/verify-otp", response_model=TokenResponse)
def verify_login_otp(verify_data: OTPVerifyRequest, db: Session = Depends(get_db)):
    """
    Step 2 of OTP Login:
    Verifies the 6-digit OTP code. Upon success, generates and returns a signed JWT access token.
    """
    record = otp_store.get(verify_data.email)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active OTP found for this email. Please request a new OTP."
        )

    # Check expiration
    if datetime.utcnow() > record["expires_at"]:
        del otp_store[verify_data.email]
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP has expired. Please request a new code."
        )

    # Check OTP match
    if record["otp"] != verify_data.otp.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid OTP code. Please check and try again."
        )

    # OTP verified -> clean up from store
    user_id = record["user_id"]
    del otp_store[verify_data.email]

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        user = db.query(User).filter(User.email == verify_data.email).first()

    token = create_access_token(data={"sub": verify_data.email, "user_id": user.id if user else user_id})

    return {
        "access_token": token,
        "token_type": "bearer",
        "user_id": user.id if user else user_id,
        "email": verify_data.email
    }


@router.post("/resend-otp", response_model=OTPResponse)
def resend_otp(resend_data: OTPResendRequest, db: Session = Depends(get_db)):
    """
    Regenerates and resends a new 6-digit OTP code for the user.
    """
    user = db.query(User).filter(User.email == resend_data.email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User with this email not found."
        )

    otp_code = f"{random.randint(100000, 999999)}"
    expires_at = datetime.utcnow() + timedelta(minutes=5)

    otp_store[user.email] = {
        "otp": otp_code,
        "expires_at": expires_at,
        "user_id": user.id
    }

    # Dispatch real email via SMTP
    success, send_msg = send_real_otp_email(user.email, otp_code)
    display_msg = f"New verification code sent to {user.email}." if success else f"OTP generated. Delivery note: {send_msg}"

    return {
        "status": "otp_resent",
        "message": display_msg,
        "email": user.email,
        "expires_in_seconds": 300
    }


@router.post("/login", response_model=TokenResponse)
def login_user(login_data: UserLoginRequest, db: Session = Depends(get_db)):
    """
    Direct login endpoint (password-only fallback if needed).
    """
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    token = create_access_token(data={"sub": user.email, "user_id": user.id})

    return {
        "access_token": token,
        "token_type": "bearer",
        "user_id": user.id,
        "email": user.email
    }


@router.get("/me")
def get_user_profile(user_id: int = 1, email: str = None, db: Session = Depends(get_db)):
    """
    Returns current user details (email, role).
    """
    user = None
    if email:
        user = db.query(User).filter(User.email == email).first()
    if not user and user_id:
        user = db.query(User).filter(User.id == user_id).first()
    if not user:
        user = db.query(User).first()

    if user:
        return {
            "user_id": user.id,
            "email": user.email,
            "role": user.role or "Security Analyst"
        }

    return {
        "user_id": 1,
        "email": "en23cs304047@medicaps.ac.in",
        "role": "Security Analyst"
    }
