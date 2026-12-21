from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Query, Request, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import desc, text
from typing import Optional
import io
import os

from database import get_db, engine
from db_models import AuditTask, AuditReport, Finding
from models import UnifiedAuditReport, ComplianceReport, DarkPatternReport
from scraper import crawl_privacy_policies
from agents import run_audit

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from core.limiter import limiter
from fastapi_cache import FastAPICache
from fastapi_cache.backends.inmemory import InMemoryBackend
from fastapi_cache.backends.redis import RedisBackend
from routers import auth, users, roles, documents, audit, evidence, remediation
from redis import asyncio as aioredis

app = FastAPI(title="PrivGuard Enterprise API", version="1.0.0")
app.state.limiter = limiter

@app.on_event("startup")
async def startup():
    redis_url = os.getenv("REDIS_URL", "").strip()
    cache_initialized = False
    if redis_url:
        try:
            redis = aioredis.from_url(redis_url, encoding="utf8", decode_responses=True)
            await redis.ping()
            FastAPICache.init(RedisBackend(redis), prefix="fastapi-cache")
            cache_initialized = True
        except Exception:
            cache_initialized = False
    if not cache_initialized:
        FastAPICache.init(InMemoryBackend(), prefix="fastapi-cache")
    # Ensure new Finding & User columns exist cleanly in existing SQLite/Postgres databases
    from sqlalchemy import inspect
    inspector = inspect(engine)
    table_names = set(inspector.get_table_names())
    if "findings" in table_names:
        existing_cols = {c["name"] for c in inspector.get_columns("findings")}
        with engine.begin() as conn:
            if "requirement" not in existing_cols:
                conn.execute(text("ALTER TABLE findings ADD COLUMN requirement VARCHAR"))
            if "legal_provision" not in existing_cols:
                conn.execute(text("ALTER TABLE findings ADD COLUMN legal_provision VARCHAR"))
            if "recommendation" not in existing_cols:
                conn.execute(text("ALTER TABLE findings ADD COLUMN recommendation VARCHAR"))
            if "status" not in existing_cols:
                conn.execute(text("ALTER TABLE findings ADD COLUMN status VARCHAR DEFAULT 'open'"))
    if "users" in table_names:
        user_cols = {c["name"] for c in inspector.get_columns("users")}
        with engine.begin() as conn:
            if "is_verified" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT true"))
            if "verification_code" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN verification_code VARCHAR"))
            if "verification_expires_at" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN verification_expires_at TIMESTAMP"))

app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/v1/users", tags=["Users"])
app.include_router(roles.router, prefix="/api/v1/roles", tags=["Roles"])
app.include_router(documents.router, prefix="/api/v1/documents", tags=["Documents"])
app.include_router(evidence.router, prefix="/api/v1/evidence", tags=["Evidence"])
app.include_router(remediation.router, prefix="/api/v1/remediation", tags=["Remediation"])
app.include_router(audit.router, prefix="/api/v1/audit-logs", tags=["Audit Logs"])

app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError
from core.exceptions import AppException

@app.exception_handler(AppException)
def app_exception_handler(request: Request, exc: AppException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.message}}
    )

@app.exception_handler(IntegrityError)
def integrity_error_handler(request: Request, exc: IntegrityError):
    return JSONResponse(
        status_code=400,
        content={"error": {"code": "DUPLICATE_RESOURCE", "message": "A resource with these unique constraints already exists."}}
    )

from core.middleware import TraceabilityMiddleware

app.add_middleware(TraceabilityMiddleware)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
    if origin.strip()
]

from db_models import User

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)

from dependencies import get_current_user
from typing import Optional
from pydantic import BaseModel, HttpUrl, Field

class AuditRequest(BaseModel):
    url: HttpUrl
    raw_text: Optional[str] = None

class TextAuditRequest(BaseModel):
    title: Optional[str] = Field(default="Pasted Privacy Policy", max_length=200)
    text: str = Field(..., min_length=20, max_length=200000)

def _classify_framework(regulation_version: str) -> str:
    reg = (regulation_version or "").upper()
    if "GDPR" in reg:
        return "GDPR"
    if "DPDPA" in reg or "DPDP" in reg:
        return "DPDPA 2023"
    return "Dark Patterns"

def _infer_requirement_and_rec(f: Finding) -> tuple[str, str, str, str]:
    act = f.regulation_version or "Compliance Requirement"
    req = f.requirement
    legal = getattr(f, "legal_provision", None)
    rec = f.recommendation
    reason = (f.ai_reasoning or "").lower()
    is_dpdpa = "dpdpa" in act.lower() or "dpdp" in act.lower()

    if "grievance" in reason or "protection officer" in reason or "dpo" in reason:
        if is_dpdpa and act.strip() == "DPDPA 2023":
            act = "DPDPA 2023 (Section 13 & Section 5(2))"
        req = req or "Data Protection / Grievance Officer"
        legal = legal or (
            "DPDPA 2023 Section 13 & Section 5(1)(iii) mandate a readily available grievance redressal mechanism and require publishing the Data Protection Officer / Grievance Officer's contact details in the privacy notice."
            if is_dpdpa else
            "GDPR Article 13(1)(a)-(b) & Article 37 require disclosing the Data Controller's identity and Data Protection Officer contact details."
        )
        rec = rec or "Publish the name and contact email of your Data Protection Officer / Grievance Redressal Officer."
    elif "child" in reason or "parental" in reason:
        if is_dpdpa and act.strip() == "DPDPA 2023":
            act = "DPDPA 2023 (Section 9)"
        req = req or "Verifiable Parental Consent (Children's Data)"
        legal = legal or (
            "DPDPA 2023 Section 9(1)-(3) requires verifiable parental/guardian consent before processing any personal data of a child (under 18) and prohibits behavioral monitoring or targeted advertising directed at children."
            if is_dpdpa else
            "GDPR Article 8 requires parental authorization when offering online services directly to children below 16 (or member-state age 13–16)."
        )
        rec = rec or "Add a verifiable parental consent workflow and age-gating notice for users under 18."
    elif "erasure" in reason or "deletion" in reason:
        if is_dpdpa and act.strip() == "DPDPA 2023":
            act = "DPDPA 2023 (Section 12 & Section 5(1)(ii))"
        req = req or "Right to Erasure & Correction"
        legal = legal or (
            "DPDPA 2023 Section 12 grants Data Principals the right to correction, completion, updating, and erasure of their personal data, and Section 5(1)(ii) requires explaining how to exercise these rights in the notice."
            if is_dpdpa else
            "GDPR Article 17 grants data subjects the right to obtain erasure of personal data without undue delay, and Article 13(2)(b) requires informing users of this right."
        )
        rec = rec or "Provide a clear self-service or email mechanism for users to request correction and erasure of personal data."
    elif "retention" in reason or "indefinitely" in reason or "storage" in reason:
        if is_dpdpa and act.strip() == "DPDPA 2023":
            act = "DPDPA 2023 (Section 8(7))"
        req = req or "Storage Limitation & Retention"
        legal = legal or (
            "DPDPA 2023 Section 8(7) requires a Data Fiduciary to erase personal data once the specified purpose is no longer served or upon consent withdrawal."
            if is_dpdpa else
            "GDPR Article 5(1)(e) limits storage duration to what is necessary, and Article 13(2)(a) requires stating retention periods or criteria."
        )
        rec = rec or "Specify concrete retention timelines or deletion criteria for each category of personal data."
    elif "consent" in reason:
        if is_dpdpa and act.strip() == "DPDPA 2023":
            act = "DPDPA 2023 (Section 5 & Section 6)"
        req = req or "Explicit Informed Consent"
        legal = legal or (
            "DPDPA 2023 Section 5 requires an itemized pre-consent notice and Section 6(1) states consent must be free, specific, informed, unconditional, and unambiguous via clear affirmative action."
            if is_dpdpa else
            "GDPR Article 7 & Recital 32 state consent must be freely given, specific, informed, and unambiguous via clear affirmative action."
        )
        rec = rec or "Use an explicit, unticked opt-in action before collecting or sharing non-essential personal data."
    elif "third" in reason or "recipient" in reason:
        if is_dpdpa and act.strip() == "DPDPA 2023":
            act = "DPDPA 2023 (Section 5 & Section 8(2))"
        req = req or "Third-Party Recipient Disclosure"
        legal = legal or (
            "DPDPA 2023 Section 5 & Section 8(2) require transparent disclosure of processing and valid processor contracts."
            if is_dpdpa else
            "GDPR Article 13(1)(e) requires Data Controllers to disclose the recipients or specific categories of recipients of personal data."
        )
        rec = rec or "List specific third-party services or well-defined recipient categories in your policy."
    elif "minimization" in reason or "too broad" in reason:
        if is_dpdpa and act.strip() == "DPDPA 2023":
            act = "DPDPA 2023 (Section 4 & Section 6(1))"
        req = req or "Data Minimization & Purpose Limitation"
        legal = legal or (
            "DPDPA 2023 Section 4 & Section 6(1) limit processing to specified lawful purposes and data necessary for that purpose."
            if is_dpdpa else
            "GDPR Article 5(1)(c) requires personal data to be adequate, relevant, and strictly limited to what is necessary."
        )
        rec = rec or "Specify exact data elements collected and limit them to what is strictly necessary."
    else:
        req = req or act
        legal = legal or "Relevant data protection notice, lawful-basis, or fair-UX requirement under GDPR / DPDPA 2023."
        rec = rec or "Update the flagged policy clause or UX flow to explicitly disclose purpose, legal basis, and user rights."

    return act, req, legal, rec

@app.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok", "database": "connected"}
    except Exception as e:
        raise HTTPException(status_code=503, detail="Database is unavailable")

@app.get("/api/v1/audits")
def get_audits(skip: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=100), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    tasks = db.query(AuditTask).filter(AuditTask.organization_id == current_user.organization_id).order_by(desc(AuditTask.created_at)).offset(skip).limit(limit).all()
    results = []
    for task in tasks:
        results.append({
            "id": task.id,
            "url": task.source_uri,
            "source_type": task.source_type,
            "status": task.status,
            "score": task.report.overall_risk_score if task.report else None,
            "error_message": task.error_message,
            "startedAt": task.created_at.isoformat() if task.created_at else None,
            "completedAt": task.report.created_at.isoformat() if task.report else None,
        })
    return results

@app.get("/api/v1/audits/{id}")
def get_audit(id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(AuditTask).filter(AuditTask.id == id, AuditTask.organization_id == current_user.organization_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Audit not found")

    breakdown = None
    if isinstance(task.result_data, dict) and "gdpr_score" in task.result_data:
        breakdown = {
            "GDPR": task.result_data.get("gdpr_score", 0),
            "DPDPA 2023": task.result_data.get("dpdpa_score", 0),
            "Dark Patterns": task.result_data.get("dark_pattern_score", 0),
        }
    elif task.report:
        findings = task.report.findings or []
        gdpr_cnt = sum(1 for f in findings if _classify_framework(f.regulation_version) == "GDPR")
        dpdpa_cnt = sum(1 for f in findings if _classify_framework(f.regulation_version) == "DPDPA 2023")
        dark_cnt = sum(1 for f in findings if _classify_framework(f.regulation_version) == "Dark Patterns")
        breakdown = {
            "GDPR": max(0, 100 - gdpr_cnt * 20),
            "DPDPA 2023": max(0, 100 - dpdpa_cnt * 20),
            "Dark Patterns": max(0, 100 - dark_cnt * 25),
        }

    return {
        "id": task.id,
        "url": task.source_uri,
        "source_type": task.source_type,
        "status": task.status,
        "score": task.report.overall_risk_score if task.report else None,
        "breakdown": breakdown,
        "error_message": task.error_message,
        "startedAt": task.created_at.isoformat() if task.created_at else None,
        "completedAt": task.report.created_at.isoformat() if task.report else None,
    }

def run_audit_background(url_str: str, task_id: str):
    from database import SessionLocal
    db = SessionLocal()
    try:
        task = db.query(AuditTask).filter(AuditTask.id == task_id).first()
        if not task: return
        policy_text = crawl_privacy_policies(url_str, max_depth=1)
        if not policy_text:
            raise ValueError("Could not scrape the provided URL or SSRF check failed.")
        process_audit(policy_text, task, db)
    except Exception as e:
        task = db.query(AuditTask).filter(AuditTask.id == task_id).first()
        if task:
            task.status = "failed"
            task.error_message = str(e)
            db.commit()
    finally:
        db.close()

def run_text_audit_background(policy_text: str, task_id: str):
    from database import SessionLocal
    db = SessionLocal()
    try:
        task = db.query(AuditTask).filter(AuditTask.id == task_id).first()
        if not task:
            return
        process_audit(policy_text, task, db)
    except Exception as e:
        task = db.query(AuditTask).filter(AuditTask.id == task_id).first()
        if task:
            task.status = "failed"
            task.error_message = str(e)
            db.commit()
    finally:
        db.close()

@app.post("/api/v1/audits")
@limiter.limit("5/minute")
def create_audit(request: Request, audit_request: AuditRequest, background_tasks: BackgroundTasks, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    url_str = str(audit_request.url)
    
    task = AuditTask(organization_id=current_user.organization_id, source_type="URL", source_uri=url_str, status="processing")
    db.add(task)
    db.commit()
    db.refresh(task)
    
    background_tasks.add_task(run_audit_background, url_str, task.id)
    
    return {"task_id": task.id, "source_uri": task.source_uri, "status": "processing"}

@app.post("/api/v1/audits/text")
@limiter.limit("10/minute")
def create_text_audit(request: Request, payload: TextAuditRequest, background_tasks: BackgroundTasks, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    source_name = (payload.title or "Pasted Policy Text").strip()
    task = AuditTask(organization_id=current_user.organization_id, source_type="TEXT", source_uri=source_name, status="processing")
    db.add(task)
    db.commit()
    db.refresh(task)

    background_tasks.add_task(run_text_audit_background, payload.text, task.id)
    return {"task_id": task.id, "source_uri": task.source_uri, "status": "processing"}

@app.post("/api/v1/audits/upload")
@limiter.limit("10/minute")
async def create_upload_audit(request: Request, background_tasks: BackgroundTasks, file: UploadFile = File(...), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    filename = os.path.basename(file.filename or "policy.pdf")
    ext = os.path.splitext(filename)[1].lower()
    if ext not in {".pdf", ".txt", ".md"}:
        raise HTTPException(status_code=400, detail="Unsupported file type. Upload a .pdf, .txt, or .md policy file.")

    raw_bytes = await file.read()
    if len(raw_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 10MB limit.")

    extracted_text = ""
    if ext == ".pdf":
        try:
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(raw_bytes))
            extracted_text = "\n\n".join((page.extract_text() or "") for page in reader.pages).strip()
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not extract text from PDF: {str(exc)}")
    else:
        extracted_text = raw_bytes.decode("utf-8", errors="replace").strip()

    if not extracted_text:
        raise HTTPException(status_code=400, detail="No readable text found in uploaded document.")

    task = AuditTask(organization_id=current_user.organization_id, source_type="PDF", source_uri=filename, status="processing")
    db.add(task)
    db.commit()
    db.refresh(task)

    background_tasks.add_task(run_text_audit_background, extracted_text, task.id)
    return {"task_id": task.id, "source_uri": task.source_uri, "status": "processing"}

def _serialize_finding(f: Finding) -> dict:
    act, req, legal, rec = _infer_requirement_and_rec(f)
    framework = _classify_framework(act)
    clean_reason = (f.ai_reasoning or "").replace("[Simulated AI] ", "")
    return {
        "id": f.id,
        "audit_id": f.report.task_id if f.report else None,
        "type": act,
        "framework": framework,
        "requirement": req,
        "legal_provision": legal,
        "severity": "High" if "dark" in (f.engine_version or "").lower() or (f.confidence_score and f.confidence_score > 90) else "Medium",
        "description": clean_reason,
        "recommendation": rec,
        "evidence": f.extracted_clause,
        "confidence": f.confidence_score or 90,
        "status": f.status or "open",
    }


@app.get("/api/v1/findings")
def get_findings(skip: int = Query(0, ge=0), limit: int = Query(250, ge=1, le=500), audit_id: Optional[str] = None, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(Finding).join(AuditReport).join(AuditTask).filter(AuditTask.organization_id == current_user.organization_id)
    if audit_id:
        query = query.filter(AuditTask.id == audit_id)

    findings = query.order_by(desc(Finding.timestamp)).offset(skip).limit(limit).all()
    return [_serialize_finding(f) for f in findings]


@app.get("/api/v1/findings/{finding_id}")
def get_finding_detail(finding_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    f = (
        db.query(Finding)
        .join(AuditReport)
        .join(AuditTask)
        .filter(Finding.id == finding_id, AuditTask.organization_id == current_user.organization_id)
        .first()
    )
    if not f:
        raise HTTPException(status_code=404, detail="Finding not found")
    return _serialize_finding(f)

def process_audit(policy_text: str, task: AuditTask, db: Session):
    result_dict = run_audit(policy_text)
    
    if not result_dict:
        task.status = "failed"
        db.commit()
        raise HTTPException(status_code=500, detail="AI processing failed or returned empty.")
        
    try:
        unified_report = UnifiedAuditReport(
            task_id=task.id,
            source_uri=task.source_uri,
            dpdpa_report=ComplianceReport(**result_dict["dpdpa_report"]),
            gdpr_report=ComplianceReport(**result_dict["gdpr_report"]),
            dark_pattern_report=DarkPatternReport(**result_dict["dark_pattern_report"]),
            overall_risk_score=result_dict["overall_risk_score"]
        )
    except Exception as e:
        task.status = "failed"
        db.commit()
        raise HTTPException(status_code=500, detail=f"Validation failed: {str(e)}")
        
    db_report = AuditReport(task_id=task.id, overall_risk_score=unified_report.overall_risk_score, summary_text="Generated Report")
    db.add(db_report)
    db.commit()
    db.refresh(db_report)
    
    # Save findings
    all_findings = []
    if unified_report.dpdpa_report and unified_report.dpdpa_report.findings:
        all_findings.extend(unified_report.dpdpa_report.findings)
    if unified_report.gdpr_report and unified_report.gdpr_report.findings:
        all_findings.extend(unified_report.gdpr_report.findings)
    if unified_report.dark_pattern_report and unified_report.dark_pattern_report.findings:
        all_findings.extend(unified_report.dark_pattern_report.findings)
        
    for f in all_findings:
        db_finding = Finding(
            report_id=db_report.id,
            requirement=f.requirement,
            regulation_version=f.regulation_version,
            legal_provision=f.legal_provision,
            extracted_clause=f.extracted_clause,
            ai_reasoning=f.ai_reasoning,
            recommendation=f.recommendation,
            confidence_score=f.confidence_score,
            engine_version=f.engine_version
        )
        db.add(db_finding)
        
    task.result_data = {
        "gdpr_score": unified_report.gdpr_report.compliance_score,
        "dpdpa_score": unified_report.dpdpa_report.compliance_score,
        "dark_pattern_score": unified_report.dark_pattern_report.dark_pattern_score,
    }
    task.status = "completed"
    db.commit()
    
    return unified_report
