from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from database import get_db
from dependencies import require_permission, get_current_user
from services.audit_service import AuditService
from schemas.audit import AuditLogRead
from schemas.pagination import PaginatedResponse
from db_models import User, AuditLog
from sqlalchemy import func

router = APIRouter()

@router.get("/", response_model=PaginatedResponse[AuditLogRead])
def list_audit_logs(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(require_permission("audit:read")),
    db: Session = Depends(get_db)
):
    audit_service = AuditService(db)
    
    # Calculate total for pagination
    total = db.query(func.count(AuditLog.id))\
        .filter(AuditLog.organization_id == current_user.organization_id)\
        .scalar()
        
    items = audit_service.get_audit_logs(
        organization_id=current_user.organization_id, 
        skip=skip, 
        limit=limit
    )
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=(skip // limit) + 1,
        size=limit
    )
