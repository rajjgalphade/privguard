from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from dependencies import get_current_user
from db_models import User, Finding, AuditReport, AuditTask
from typing import List
from pydantic import BaseModel

router = APIRouter()

class EvidenceResponse(BaseModel):
    id: str
    audit_id: str
    domain: str
    category: str
    excerpt: str
    screenshot_url: str

@router.get("", response_model=List[EvidenceResponse])
def get_evidence(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    findings = db.query(Finding).join(AuditReport).join(AuditTask).filter(
        AuditTask.organization_id == current_user.organization_id
    ).all()
    
    results = []
    for f in findings:
        results.append({
            "id": f.id,
            "audit_id": f.report.task_id if f.report else "unknown",
            "domain": f.report.task.source_uri if f.report and f.report.task else "unknown",
            "category": f.regulation_version,
            "excerpt": f.extracted_clause or "No excerpt available",
            "screenshot_url": "" # Stub for future implementation
        })
        
    return results
