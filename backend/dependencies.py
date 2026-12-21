from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import text
from sqlalchemy.orm import Session
from database import get_db
from db_models import User
from security import decode_access_token
from core.context import current_tenant_id, current_user_id

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_access_token(token)
    if payload is None:
        raise credentials_exception

    user_id: str = payload.get("sub")
    if user_id is None:
        raise credentials_exception

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise credentials_exception

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user")

    if user.organization_id:
        current_tenant_id.set(user.organization_id)
        if db.bind and db.bind.dialect.name == "postgresql":
            db.execute(
                text("SELECT set_config('app.current_tenant', :tid, true)"),
                {"tid": str(user.organization_id)},
            )
    if user.id:
        current_user_id.set(user.id)

    return user


def require_permission(required_permission: str):
    def permission_checker(current_user: User = Depends(get_current_user)):
        if not current_user.role_rel or not current_user.role_rel.permissions:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")

        user_perms = current_user.role_rel.permissions
        if "admin:all" in user_perms or "*" in user_perms or required_permission in user_perms:
            return current_user

        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    return permission_checker
