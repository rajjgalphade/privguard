from datetime import datetime, timedelta, timezone
import os
import random
import smtplib
import socket
from email.message import EmailMessage
import httpx
from fastapi import APIRouter, Depends, HTTPException, status, Request, Form
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from database import get_db
from dependencies import get_current_user, require_permission
from db_models import User, Organization, Role
from security import verify_password, get_password_hash, create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES
from core.limiter import limiter
import structlog

logger = structlog.get_logger()

router = APIRouter()

DISPOSABLE_DOMAINS = {
    "mailinator.com",
    "tempmail.com",
    "temp-mail.org",
    "guerrillamail.com",
    "10minutemail.com",
    "yopmail.com",
    "trashmail.com",
    "sharklasers.com",
    "example.com",
    "example.org",
    "test.com",
}


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    organization_name: str = Field(default="", max_length=120)


class VerifyEmailRequest(BaseModel):
    email: EmailStr
    code: str = Field(..., min_length=6, max_length=6)


class ResendCodeRequest(BaseModel):
    email: EmailStr


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    code: str = Field(..., min_length=6, max_length=6)
    new_password: str = Field(..., min_length=8, max_length=128)


def _serialize_user(user: User) -> dict:
    role_name = user.role_rel.name if user.role_rel else "Member"
    perms = user.role_rel.permissions if (user.role_rel and user.role_rel.permissions) else []
    is_admin = "admin:all" in perms or "*" in perms or role_name.lower() == "admin"
    org_name = user.organization.name if user.organization else "Workspace"
    return {
        "id": user.id,
        "email": user.email,
        "role": role_name,
        "is_admin": is_admin,
        "is_verified": bool(getattr(user, "is_verified", True)),
        "organization_id": user.organization_id,
        "organization_name": org_name,
    }


COMMON_DOMAIN_TYPOS = {
    "gmai.com": "gmail.com",
    "gmial.com": "gmail.com",
    "gmal.com": "gmail.com",
    "gnail.com": "gmail.com",
    "gmaill.com": "gmail.com",
    "yaho.com": "yahoo.com",
    "yhoo.com": "yahoo.com",
    "hotmai.com": "hotmail.com",
    "outlok.com": "outlook.com",
}


def _validate_email_domain(email: str) -> None:
    domain = email.split("@")[-1].lower().strip()
    if domain in COMMON_DOMAIN_TYPOS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Did you mean '@{COMMON_DOMAIN_TYPOS[domain]}'? Please check your email address for typos.",
        )
    if domain in DISPOSABLE_DOMAINS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please use a real, non-disposable email address.",
        )
    # Lightweight DNS reachability check when online
    try:
        socket.getaddrinfo(domain, None)
    except socket.gaierror:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Email domain '{domain}' could not be verified. Please enter a valid email address.",
        )
    except Exception:
        pass


def _send_verification_email(recipient: str, code: str, purpose: str = "verify") -> bool:
    if purpose == "reset":
        subject = "PrivGuard — Password reset code"
        headline = "Reset your PrivGuard password"
        intro = "Use the 6-digit security code below to reset your password."
    else:
        subject = "PrivGuard — Verify your email address"
        headline = "Verify your email address"
        intro = "Enter the 6-digit verification code below to activate your PrivGuard workspace."

    body_text = (
        f"{headline}\n\n"
        f"{intro}\n\n"
        f"Verification Code: {code}\n\n"
        f"This code expires in 15 minutes. If you did not request this, you can safely ignore this email."
    )
    body_html = f"""
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 24px auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff; color: #0f172a;">
      <div style="font-size: 16px; font-weight: 700; color: #2563eb; margin-bottom: 12px;">PrivGuard</div>
      <h2 style="font-size: 20px; font-weight: 700; margin: 0 0 8px 0;">{headline}</h2>
      <p style="font-size: 14px; color: #475569; line-height: 1.5; margin: 0 0 20px 0;">{intro}</p>
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 20px; text-align: center; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0f172a; margin-bottom: 20px;">
        {code}
      </div>
      <p style="font-size: 12px; color: #64748b; margin: 0;">This code expires in 15 minutes. If you did not request this email, you can ignore it safely.</p>
    </div>
    """.strip()

    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_from = os.getenv("SMTP_FROM", smtp_user or "noreply@privguard.app").strip()

    # 1. HTTPS API delivery (Brevo / Resend / Apps Script) — works on Render Free tier where SMTP ports are blocked
    brevo_key = os.getenv("BREVO_API_KEY", "").strip()
    if brevo_key:
        try:
            resp = httpx.post(
                "https://api.brevo.com/v3/smtp/email",
                headers={"api-key": brevo_key, "Content-Type": "application/json"},
                json={
                    "sender": {"name": "PrivGuard", "email": smtp_from},
                    "to": [{"email": recipient}],
                    "subject": subject,
                    "textContent": body_text,
                    "htmlContent": body_html,
                },
                timeout=5.0,
            )
            if 200 <= resp.status_code < 300:
                return True
            logger.warning("brevo_send_failed", status=resp.status_code, body=resp.text[:200])
        except Exception as exc:
            logger.warning("brevo_send_error", recipient=recipient, error=str(exc))

    resend_key = os.getenv("RESEND_API_KEY", "").strip()
    if resend_key:
        try:
            resp = httpx.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {resend_key}", "Content-Type": "application/json"},
                json={
                    "from": os.getenv("RESEND_FROM", "onboarding@resend.dev"),
                    "to": [recipient],
                    "subject": subject,
                    "text": body_text,
                    "html": body_html,
                },
                timeout=5.0,
            )
            if 200 <= resp.status_code < 300:
                return True
            logger.warning("resend_send_failed", status=resp.status_code, body=resp.text[:200])
        except Exception as exc:
            logger.warning("resend_send_error", recipient=recipient, error=str(exc))

    apps_script_url = os.getenv("APPS_SCRIPT_EMAIL_URL", "").strip()
    if apps_script_url:
        try:
            payload = {
                "to": recipient,
                "subject": subject,
                "body": body_text,
                "htmlBody": body_html,
                "secret": os.getenv("APPS_SCRIPT_EMAIL_SECRET", "").strip(),
            }
            resp = httpx.post(
                apps_script_url,
                json=payload,
                follow_redirects=True,
                timeout=8.0,
            )
            if 200 <= resp.status_code < 300:
                try:
                    data = resp.json()
                    if data.get("ok") is True:
                        return True
                    logger.warning("apps_script_rejected", response=data)
                except Exception:
                    return True
            else:
                logger.warning("apps_script_send_failed", status=resp.status_code, body=resp.text[:200])
        except Exception as exc:
            logger.warning("apps_script_send_error", recipient=recipient, error=str(exc))

    # Render Free Tier blocks outbound SMTP ports (25/465/587); skip hanging on blocked sockets
    if os.getenv("RENDER", "").lower() == "true" and os.getenv("ALLOW_RENDER_SMTP", "false").lower() != "true":
        logger.warning("smtp_skipped_on_render", reason="Render blocks outbound SMTP; set BREVO_API_KEY or RESEND_API_KEY")
        return False

    # 2. Standard SMTP fallback (local dev / non-blocked hosts)
    smtp_host = os.getenv("SMTP_HOST", "").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_pass = os.getenv("SMTP_PASS", "").strip()

    if not smtp_host or not smtp_user or not smtp_pass:
        return False

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = smtp_from
    msg["To"] = recipient
    msg.set_content(body_text)
    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=4) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.warning("smtp_send_failed", recipient=recipient, error=str(exc))
        return False


@router.post("/login")
@limiter.limit("10/minute")
def login_for_access_token(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    remember_me: bool = Form(False),
    db: Session = Depends(get_db)
):
    email_input = form_data.username.strip().lower()
    user = db.query(User).filter(User.email == email_input).first()
    if not user or not user.hashed_password or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated.")

    if getattr(user, "is_verified", True) is False:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="EMAIL_NOT_VERIFIED",
        )

    logger.info("user_login_success", email=user.email, user_id=user.id, organization_id=user.organization_id)

    expire_mins = 60 * 24 * 7 if remember_me else ACCESS_TOKEN_EXPIRE_MINUTES
    access_token_expires = timedelta(minutes=expire_mins)
    access_token = create_access_token(
        data={"sub": user.id, "organization_id": user.organization_id},
        expires_delta=access_token_expires
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": _serialize_user(user),
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register_user(
    request: Request,
    payload: RegisterRequest,
    db: Session = Depends(get_db)
):
    normalized_email = payload.email.strip().lower()
    admin_email = os.getenv("ADMIN_EMAIL", "rajgalphade085@gmail.com").strip().lower()
    if normalized_email == admin_email:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This email is reserved.")

    _validate_email_domain(normalized_email)

    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        if getattr(existing, "is_verified", True) is False:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Account exists and is awaiting email verification. Please verify your code.",
            )
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")

    org_label = payload.organization_name.strip() or f"{normalized_email.split('@')[0]} Workspace"
    org = Organization(name=org_label)
    db.add(org)
    db.flush()

    member_role = Role(
        name="Member",
        description="Standard workspace user",
        permissions=["audit:read", "audit:write", "documents:read", "documents:write"],
        organization_id=org.id,
    )
    db.add(member_role)
    db.flush()

    otp = f"{random.randint(100000, 999999)}"
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)

    user = User(
        email=normalized_email,
        hashed_password=get_password_hash(payload.password),
        role_id=member_role.id,
        organization_id=org.id,
        is_verified=False,
        verification_code=otp,
        verification_expires_at=expires_at,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    email_sent = _send_verification_email(normalized_email, otp, purpose="verify")
    allow_local_dev = os.getenv("ALLOW_LOCAL_DEV", "false").lower() == "true"

    logger.info("user_registered_pending_verification", email=user.email, user_id=user.id, organization_id=org.id, smtp_sent=email_sent)

    response_payload = {
        "verification_required": True,
        "email": user.email,
        "email_sent": email_sent,
        "message": "Verification code sent to your email." if email_sent else "Verification code generated. Enter the 6-digit code to activate your account.",
    }
    if not email_sent and allow_local_dev:
        response_payload["dev_verification_code"] = otp
    return response_payload


@router.post("/verify-email")
@limiter.limit("10/minute")
def verify_email(
    request: Request,
    payload: VerifyEmailRequest,
    db: Session = Depends(get_db)
):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found.")

    if user.is_verified:
        token = create_access_token(
            data={"sub": user.id, "organization_id": user.organization_id},
            expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
        )
        return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}

    if not user.verification_code or user.verification_code != payload.code.strip():
        raise HTTPException(status_code=400, detail="Invalid verification code.")

    exp = user.verification_expires_at
    if exp:
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > exp:
            raise HTTPException(status_code=400, detail="Verification code has expired. Request a new code.")

    user.is_verified = True
    user.verification_code = None
    user.verification_expires_at = None
    db.commit()
    db.refresh(user)

    token = create_access_token(
        data={"sub": user.id, "organization_id": user.organization_id},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    logger.info("user_email_verified", email=user.email, user_id=user.id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _serialize_user(user),
    }


@router.post("/resend-code")
@limiter.limit("5/minute")
def resend_verification_code(
    request: Request,
    payload: ResendCodeRequest,
    db: Session = Depends(get_db)
):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found.")
    if user.is_verified:
        return {"message": "Email is already verified."}

    otp = f"{random.randint(100000, 999999)}"
    user.verification_code = otp
    user.verification_expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)
    db.commit()

    email_sent = _send_verification_email(normalized_email, otp, purpose="verify")
    allow_local_dev = os.getenv("ALLOW_LOCAL_DEV", "false").lower() == "true"

    res = {
        "email_sent": email_sent,
        "message": "A new verification code has been sent." if email_sent else "A new verification code was generated.",
    }
    if not email_sent and allow_local_dev:
        res["dev_verification_code"] = otp
    return res


@router.post("/forgot-password")
@limiter.limit("5/minute")
def forgot_password(
    request: Request,
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    allow_local_dev = os.getenv("ALLOW_LOCAL_DEV", "false").lower() == "true"

    if not user:
        # Generic response prevents user enumeration
        return {"message": "If an account exists for this email, a reset code has been sent."}

    otp = f"{random.randint(100000, 999999)}"
    user.verification_code = otp
    user.verification_expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)
    db.commit()

    email_sent = _send_verification_email(normalized_email, otp, purpose="reset")
    res = {
        "email_sent": email_sent,
        "message": "If an account exists for this email, a reset code has been sent.",
    }
    if not email_sent and allow_local_dev:
        res["dev_reset_code"] = otp
    return res


@router.post("/reset-password")
@limiter.limit("5/minute")
def reset_password(
    request: Request,
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not user.verification_code or user.verification_code != payload.code.strip():
        raise HTTPException(status_code=400, detail="Invalid or expired reset code.")

    exp = user.verification_expires_at
    if exp:
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > exp:
            raise HTTPException(status_code=400, detail="Reset code has expired. Request a new code.")

    user.hashed_password = get_password_hash(payload.new_password)
    user.verification_code = None
    user.verification_expires_at = None
    user.is_verified = True
    db.commit()

    logger.info("user_password_reset", email=user.email, user_id=user.id)
    return {"message": "Password updated successfully. You can now sign in."}


@router.get("/me")
def get_authenticated_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.get("/admin/users")
def list_all_registered_users(
    current_user: User = Depends(require_permission("admin:all")),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "organization_name": u.organization.name if u.organization else "Workspace",
            "organization_id": u.organization_id,
            "role": u.role_rel.name if u.role_rel else "Member",
            "is_verified": bool(getattr(u, "is_verified", True)),
            "is_active": bool(u.is_active),
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


@router.delete("/admin/users/{user_id}")
def delete_registered_user(
    user_id: str,
    current_user: User = Depends(require_permission("admin:all")),
    db: Session = Depends(get_db),
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own admin account.")
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")
    db.delete(target)
    db.commit()
    return {"status": "deleted", "id": user_id}
