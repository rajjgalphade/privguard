import os
from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from dotenv import load_dotenv

load_dotenv()

_DEV_FALLBACK_SECRET = "secure_dev_token_123"
_RAW_SECRET = os.environ.get("API_SECRET_TOKEN", "").strip()
_ALLOW_LOCAL_DEV = os.getenv("ALLOW_LOCAL_DEV", "false").lower() == "true"

if not _RAW_SECRET or _RAW_SECRET == _DEV_FALLBACK_SECRET:
    if not _ALLOW_LOCAL_DEV:
        raise RuntimeError(
            "API_SECRET_TOKEN must be set to a strong, non-default secret when ALLOW_LOCAL_DEV is false."
        )
    SECRET_KEY = _DEV_FALLBACK_SECRET
else:
    SECRET_KEY = _RAW_SECRET

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None
