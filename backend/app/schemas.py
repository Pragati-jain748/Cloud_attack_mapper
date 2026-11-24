from pydantic import BaseModel, EmailStr
from typing import Optional

# User registration request validation (Requires Password & Email)
class UserRegisterRequest(BaseModel):
    email: EmailStr
    password: str
    role: Optional[str] = "Security Analyst"

# Standard password login validation
class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str

# OTP generation request (requires valid registered password)
class OTPLoginRequest(BaseModel):
    email: EmailStr
    password: str

# OTP verification request
class OTPVerifyRequest(BaseModel):
    email: EmailStr
    otp: str

# Resend OTP request
class OTPResendRequest(BaseModel):
    email: EmailStr

# OTP Response format
class OTPResponse(BaseModel):
    status: str
    message: str
    email: str
    expires_in_seconds: int = 300

# Login success token response
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    email: str

# --- AWS CONNECTION SCHEMAS ---

class AWSConnectRequest(BaseModel):
    role_arn: str
    user_id: int
    access_key_id: Optional[str] = None
    secret_access_key: Optional[str] = None
    region: Optional[str] = "us-east-1"

class AWSConnectResponse(BaseModel):
    message: str
    account_id: str
    status: str
