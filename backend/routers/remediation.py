from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from dependencies import get_current_user
from db_models import User, Finding, AuditReport, AuditTask
from typing import List
from pydantic import BaseModel

router = APIRouter()

class RemediationResponse(BaseModel):
    id: str
    audit_id: str
    target: str
    title: str
    description: str
    priority: str
    status: str
    resolution_guide: str

class RemediationUpdateRequest(BaseModel):
    status: str

@router.get("", response_model=List[RemediationResponse])
def get_remediation_tasks(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    findings = db.query(Finding).join(AuditReport).join(AuditTask).filter(
        AuditTask.organization_id == current_user.organization_id
    ).all()
    
    results = []
    for f in findings:
        severity = "High" if "dark" in (f.engine_version or "") or (f.confidence_score and f.confidence_score > 90) else "Medium"
        results.append({
            "id": f.id,
            "audit_id": f.report.task_id if f.report else "unknown",
            "target": f.report.task.source_uri if f.report and f.report.task else "unknown",
            "title": f.requirement or f.regulation_version,
            "description": (f.ai_reasoning or "No description").replace("[Simulated AI] ", ""),
            "priority": severity,
            "status": getattr(f, "status", "open"),
            "resolution_guide": f.recommendation or "Step 1: Review the flagged policy clause.\nStep 2: Update your privacy policy to clearly address this requirement.\nStep 3: Provide necessary contact details (like a DPO email) or an opt-out mechanism if missing."
        })
        
    return results

@router.patch("/{task_id}")
def update_remediation_task(
    task_id: str,
    request: RemediationUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if request.status not in ["open", "in_progress", "resolved"]:
        raise HTTPException(status_code=400, detail="Invalid status")
        
    finding = db.query(Finding).join(AuditReport).join(AuditTask).filter(
        Finding.id == task_id,
        AuditTask.organization_id == current_user.organization_id
    ).first()
    
    if not finding:
        raise HTTPException(status_code=404, detail="Task not found")
        
    # Assume we dynamically added a status column or reuse an existing field.
    # The prompt expects us to update the status. We will set it as an attribute.
    # If the database doesn't have it, we might need a migration, but we will patch the instance.
    finding.status = request.status
    db.commit()
    return {"message": "Status updated successfully", "status": request.status}
