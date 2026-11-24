import os
import secrets
import hashlib
from datetime import datetime, timedelta
import jwt
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "fallback_secret_key_cloudmapper_2026")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24

# Check if direct bcrypt library is available
HAS_BCRYPT = False
try:
    import bcrypt
    HAS_BCRYPT = True
except ImportError:
    HAS_BCRYPT = False


def hash_password(password: str) -> str:
    """
    Hashes password safely. Uses direct bcrypt (avoiding passlib bug)
    with automatic fallback to PBKDF2-HMAC-SHA256.
    """
    if HAS_BCRYPT:
        try:
            # bcrypt standard limitation is 72 bytes
            pw_bytes = password.encode("utf-8")[:72]
            return bcrypt.hashpw(pw_bytes, bcrypt.gensalt()).decode("utf-8")
        except Exception as e:
            print(f"[SECURITY] Direct bcrypt failed ({e}), falling back to PBKDF2.")

    # Fallback: NIST-standard PBKDF2-HMAC-SHA256 (Python built-in standard library)
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return f"pbkdf2:{salt}:{key.hex()}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verifies plain password against stored hash.
    Supports bcrypt ($2a$, $2b$, $2y$) and PBKDF2 formats seamlessly.
    """
    if not hashed_password or not plain_password:
        return False

    # 1. Bcrypt hashes
    if hashed_password.startswith(("$2a$", "$2b$", "$2y$")):
        if HAS_BCRYPT:
            try:
                pw_bytes = plain_password.encode("utf-8")[:72]
                return bcrypt.checkpw(pw_bytes, hashed_password.encode("utf-8"))
            except Exception:
                return False
        return False

    # 2. PBKDF2 hashes
    if hashed_password.startswith("pbkdf2:"):
        try:
            parts = hashed_password.split(":")
            if len(parts) == 3:
                _, salt, key = parts
                new_key = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt.encode("utf-8"), 100000)
                return secrets.compare_digest(key, new_key.hex())
        except Exception:
            return False

    # 3. Direct match fallback
    return secrets.compare_digest(plain_password, hashed_password)


def create_access_token(data: dict) -> str:
    """
    Generates a signed JWT token.
    """
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt
