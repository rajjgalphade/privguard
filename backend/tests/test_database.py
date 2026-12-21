import os
import pytest
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker
from db_models import Base, Organization, User, AuditTask, AuditReport, Finding, utcnow

def test_config_validation():
    # Make sure DATABASE_URL is present
    assert os.environ.get("DATABASE_URL") is not None
    assert os.environ.get("API_SECRET_TOKEN") is not None

def test_alembic_tables_created():
    # Verify tables exist via SQLAlchemy inspector
    engine = create_engine(os.environ["DATABASE_URL"])
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    assert "organizations" in tables
    assert "users" in tables
    assert "audit_tasks" in tables
    assert "audit_reports" in tables
    assert "findings" in tables
    assert "audit_logs" in tables

def test_timezone_aware_timestamps():
    # Verify our utcnow helper returns a timezone-aware timestamp
    now = utcnow()
    assert now.tzinfo is not None

def test_cascade_behavior():
    from database import SessionLocal
    session = SessionLocal()

    # Create org
    org = Organization(name="Test Org Cascade")
    session.add(org)
    session.commit()

    # Create related entities
    user = User(organization_id=org.id, email="test_cascade@test.com")
    task = AuditTask(organization_id=org.id, source_type="URL", source_uri="http://example.com")
    session.add_all([user, task])
    session.commit()

    report = AuditReport(task_id=task.id, overall_risk_score=50)
    session.add(report)
    session.commit()

    finding = Finding(report_id=report.id, regulation_version="GDPR", confidence_score=90)
    session.add(finding)
    session.commit()

    # Ensure they exist
    assert session.query(User).filter_by(organization_id=org.id).count() == 1
    assert session.query(Finding).filter_by(report_id=report.id).count() == 1

    org_id = org.id
    task_id = task.id
    report_id = report.id

    # Delete org
    session.delete(org)
    session.commit()

    # Verify cascades
    assert session.query(User).filter_by(organization_id=org_id).count() == 0
    assert session.query(AuditTask).filter_by(organization_id=org_id).count() == 0
    assert session.query(AuditReport).filter_by(task_id=task_id).count() == 0
    assert session.query(Finding).filter_by(report_id=report_id).count() == 0

    session.close()

def test_indexes_exist():
    engine = create_engine(os.environ["DATABASE_URL"])
    inspector = inspect(engine)

    task_indexes = [idx["column_names"] for idx in inspector.get_indexes("audit_tasks")]
    assert ["organization_id"] in task_indexes
    assert ["status"] in task_indexes
    assert ["created_at"] in task_indexes

    user_indexes = [idx["column_names"] for idx in inspector.get_indexes("users")]
    assert ["organization_id"] in user_indexes
