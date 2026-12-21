import io
import os
import re
import uuid
from typing import List, Optional
from fastapi import APIRouter, BackgroundTasks, Depends, status, HTTPException, UploadFile, File
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import desc
from database import get_db, engine
from dependencies import get_current_user
from db_models import User, AuditTask, Finding, AuditReport
from schemas.documents import TaskStatusRead

router = APIRouter()


class DocumentProcessResponse(BaseModel):
    task_id: str
    document_id: str
    status: str


class SearchRequest(BaseModel):
    query: str


class SearchResponse(BaseModel):
    results: List[dict]


def _extract_document_text(raw_bytes: bytes, ext: str) -> str:
    if ext == ".pdf":
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(raw_bytes))
        return "\n\n".join((page.extract_text() or "") for page in reader.pages).strip()
    return raw_bytes.decode("utf-8", errors="replace").strip()


@router.get("")
def get_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    tasks = db.query(AuditTask).filter(
        AuditTask.organization_id == current_user.organization_id,
        AuditTask.source_type == "PDF"
    ).order_by(desc(AuditTask.created_at)).all()

    return [
        {
            "id": t.id,
            "name": t.source_uri.split("/")[-1] if t.source_uri else "Document",
            "status": t.status,
            "created_at": t.created_at.isoformat() if t.created_at else None,
            "size": f"{len((t.result_data or {}).get('extracted_text', '')) // 1024 or 1} KB"
            if (t.result_data or {}).get("extracted_text")
            else "N/A",
        }
        for t in tasks
    ]


@router.post("/process", response_model=DocumentProcessResponse, status_code=status.HTTP_202_ACCEPTED)
async def process_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    filename = os.path.basename(file.filename or "policy.pdf")
    ext = os.path.splitext(filename)[1].lower()
    if ext not in {".pdf", ".txt", ".md"}:
        raise HTTPException(status_code=400, detail="Unsupported file type. Upload a .pdf, .txt, or .md policy file.")

    raw_bytes = await file.read()
    if len(raw_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 10MB limit.")

    try:
        extracted_text = _extract_document_text(raw_bytes, ext)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not extract text from file: {str(exc)}")

    if not extracted_text:
        raise HTTPException(status_code=400, detail="No readable text found in uploaded document.")

    task_ref = str(uuid.uuid4())
    db_task = AuditTask(
        organization_id=current_user.organization_id,
        source_type="PDF",
        source_uri=filename,
        status="processing",
        celery_task_id=task_ref,
        result_data={"extracted_text": extracted_text[:100000]},
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)

    use_celery = os.getenv("USE_CELERY", "false").lower() == "true"
    if use_celery:
        try:
            os.makedirs("uploads", exist_ok=True)
            file_path = f"uploads/{uuid.uuid4()}_{filename}"
            with open(file_path, "wb") as buffer:
                buffer.write(raw_bytes)
            from worker.tasks import process_pdf_document
            celery_task = process_pdf_document.delay(
                db_task.id,
                str(current_user.organization_id),
                str(current_user.id),
                file_path,
            )
            db_task.celery_task_id = celery_task.id
            db.commit()
            return DocumentProcessResponse(
                task_id=celery_task.id,
                document_id=db_task.id,
                status="processing",
            )
        except Exception:
            pass

    from main import run_text_audit_background

    def _run_doc_audit(text_content: str, audit_task_id: str) -> None:
        run_text_audit_background(text_content, audit_task_id)
        from database import SessionLocal
        inner_db = SessionLocal()
        try:
            row = inner_db.query(AuditTask).filter(AuditTask.id == audit_task_id).first()
            if row:
                data = dict(row.result_data or {})
                data["extracted_text"] = text_content[:100000]
                row.result_data = data
                inner_db.commit()
        finally:
            inner_db.close()

    background_tasks.add_task(_run_doc_audit, extracted_text, db_task.id)
    return DocumentProcessResponse(
        task_id=task_ref,
        document_id=db_task.id,
        status="processing",
    )


@router.post("/search", response_model=SearchResponse)
def search_documents(
    request: SearchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query_str = (request.query or "").strip()
    if not query_str:
        return {"results": []}

    results: List[dict] = []

    if os.getenv("ENABLE_VECTOR_EMBEDDINGS", "false").lower() == "true":
        try:
            from langchain_huggingface import HuggingFaceEmbeddings
            embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
            if db.bind.dialect.name == "sqlite":
                from langchain_community.vectorstores import Chroma
                vector_store = Chroma(
                    collection_name=str(current_user.organization_id),
                    embedding_function=embeddings,
                    persist_directory="./chroma_db",
                )
                docs = vector_store.similarity_search(query_str, k=3)
            else:
                from langchain_postgres.vectorstores import PGVector
                vector_store = PGVector(
                    embeddings=embeddings,
                    collection_name=str(current_user.organization_id),
                    connection=str(engine.url),
                )
                docs = vector_store.similarity_search(query_str, k=3)
            for d in docs:
                results.append({"content": d.page_content, "metadata": d.metadata})
            if results:
                return {"results": results}
        except Exception as e:
            print("Vector search fallback triggered:", e)

    # Lightweight zero-OOM tenant-isolated clause search across indexed documents & findings
    terms = [t.lower() for t in re.split(r"\s+", query_str) if t]
    tasks = db.query(AuditTask).filter(
        AuditTask.organization_id == current_user.organization_id,
    ).order_by(desc(AuditTask.created_at)).limit(25).all()

    for t in tasks:
        raw_text = (t.result_data or {}).get("extracted_text") or ""
        if not raw_text:
            continue
        paragraphs = [p.strip() for p in re.split(r"\n{2,}|\r\n\r\n", raw_text) if len(p.strip()) > 20]
        if not paragraphs:
            paragraphs = [raw_text[i:i + 600] for i in range(0, min(len(raw_text), 12000), 600)]
        for para in paragraphs:
            lower_p = para.lower()
            if all(term in lower_p for term in terms) or any(term in lower_p for term in terms):
                results.append({
                    "content": para[:600],
                    "metadata": {"source": t.source_uri, "audit_id": t.id},
                })
                if len(results) >= 5:
                    return {"results": results}

    findings = (
        db.query(Finding)
        .join(AuditReport)
        .join(AuditTask)
        .filter(AuditTask.organization_id == current_user.organization_id)
        .limit(50)
        .all()
    )
    for f in findings:
        combined = f"{f.requirement or ''} {f.extracted_clause or ''} {f.ai_reasoning or ''}".lower()
        if any(term in combined for term in terms):
            results.append({
                "content": f.extracted_clause or f.ai_reasoning or "",
                "metadata": {"source": f.regulation_version or "Finding", "audit_id": f.report.task_id if f.report else ""},
            })
            if len(results) >= 5:
                break

    return {"results": results}


@router.get("/tasks/{task_id}", response_model=TaskStatusRead)
def get_task_status(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(AuditTask).filter(
        AuditTask.celery_task_id == task_id,
        AuditTask.organization_id == current_user.organization_id
    ).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    return task
