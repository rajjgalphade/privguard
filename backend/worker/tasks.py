import time
import logging
import os
from sqlalchemy import text
from core.celery_app import celery_app
from database import SessionLocal, engine
from db_models import AuditTask
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_postgres.vectorstores import PGVector
from langchain_community.vectorstores import Chroma

logger = logging.getLogger(__name__)

@celery_app.task(name="process_pdf_document", bind=True)
def process_pdf_document(self, task_id: str, organization_id: str, user_id: str, file_path: str):
    logger.info(f"Starting to process document {task_id} for org {organization_id}")
    
    db = SessionLocal()
    try:
        # Hydrate RLS Context safely via bound parameter
        if db.bind.dialect.name == "postgresql":
            db.execute(
                text("SELECT set_config('app.current_tenant', :tid, true)"),
                {"tid": str(organization_id)},
            )
            
        task = db.query(AuditTask).filter(AuditTask.id == task_id).first()
        if not task:
            logger.error(f"Document task {task_id} not found")
            return {"status": "error", "message": "Task not found"}
        
        # On start, update status to PROCESSING
        task.status = "processing"
        task.celery_task_id = self.request.id
        db.commit()
        
        # LangChain Pipeline
        # 1. Load document
        loader = PyPDFLoader(file_path)
        docs = loader.load()
        
        # 2. Chunk document
        text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        chunks = text_splitter.split_documents(docs)
        
        # 3. Initialize Embeddings and VectorStore
        embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
        connection_string = str(engine.url)
        
        if db.bind.dialect.name == "sqlite":
            vector_store = Chroma(
                collection_name=organization_id,
                embedding_function=embeddings,
                persist_directory="./chroma_db"
            )
            # Store Chunks
            vector_store.add_documents(chunks)
        else:
            vector_store = PGVector(
                embeddings=embeddings,
                collection_name=organization_id,
                connection=connection_string,
            )
            # Store Chunks
            vector_store.add_documents(chunks)

        # Also run GDPR / DPDPA 2023 / Dark Pattern audit on extracted PDF text
        full_text = "\n\n".join(d.page_content for d in docs if getattr(d, "page_content", "")).strip()
        if full_text:
            from main import process_audit
            process_audit(full_text, task, db)

        # On success, update status to COMPLETED
        task.status = "completed"
        task.result_data = {**(task.result_data or {}), "chunks_processed": len(chunks)}
        db.commit()
        logger.info(f"Document task {task_id} processed successfully")
        return {"status": "success", "task_id": task_id}
        
    except Exception as e:
        db.rollback()
        task = db.query(AuditTask).filter(AuditTask.id == task_id).first()
        if task:
            task.status = "failed"
            task.error_message = str(e)
            db.commit()
        logger.error(f"Failed to process task {task_id}: {str(e)}")
        raise e
    finally:
        db.close()
