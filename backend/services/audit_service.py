from sqlalchemy.orm import Session
from sqlalchemy import desc
from db_models import AuditLog

class AuditService:
    def __init__(self, db: Session):
        self.db = db

    def get_audit_logs(self, organization_id: str, skip: int = 0, limit: int = 50):
        return self.db.query(AuditLog)\
            .filter(AuditLog.organization_id == organization_id)\
            .order_by(desc(AuditLog.timestamp))\
            .offset(skip)\
            .limit(limit)\
            .all()
