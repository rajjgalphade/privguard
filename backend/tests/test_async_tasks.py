import pytest
from unittest.mock import patch
from fastapi.testclient import TestClient
from main import app
from database import SessionLocal
from db_models import Organization, Role, User, AuditTask
from security import create_access_token
import uuid

client = TestClient(app)

@pytest.fixture(scope="module")
def async_setup():
    session = SessionLocal()
    org_id = "org_async_1"
    org = Organization(id=org_id, name="Async Org")
    
    role_admin = Role(id="role_async_admin", name="Admin", permissions=["admin:all"], organization_id=org_id)
    user_admin = User(id="user_async_admin", email="admin@async.com", role_id="role_async_admin", organization_id=org_id, hashed_password="pw1")
    
    session.add_all([org, role_admin, user_admin])
    session.commit()
    
    token = create_access_token(data={"sub": "user_async_admin", "organization_id": org_id})
    headers = {"Authorization": f"Bearer {token}"}
    
    yield headers, org_id
    
    session.query(AuditTask).filter_by(organization_id=org_id).delete()
    session.query(User).filter_by(organization_id=org_id).delete()
    session.query(Role).filter_by(organization_id=org_id).delete()
    session.delete(org)
    session.commit()
    session.close()

def test_document_process_endpoint(async_setup):
    headers, org_id = async_setup
    payload = {"url": "https://example.com/test.pdf"}
    
    # Mock delay so we don't actually hit Redis
    with patch('routers.documents.process_pdf_document.delay') as mock_delay:
        class MockCeleryTask:
            id = "test-celery-task-id-123"
        mock_delay.return_value = MockCeleryTask()
        
        response = client.post("/api/v1/documents/process", json=payload, headers=headers)
        assert response.status_code == 202
        data = response.json()
        
        assert data["task_id"] == "test-celery-task-id-123"
        assert data["status"] == "PENDING"
        document_id = data["document_id"]
        
    # Now simulate what Celery would do on success
    from worker.tasks import process_pdf_document
    # Mock the time.sleep to avoid waiting 3s in test
    with patch('worker.tasks.time.sleep') as mock_sleep:
        # bind=True tasks receive 'self' as first arg, but since we call it directly,
        # we can just pass a dummy self if it expects one. Actually, celery injects it when bound.
        # Let's just create a dummy task object
        class DummySelf:
            class request:
                id = "test-celery-task-id-123"
        
        # Calling the original python function inside the celery task wrapper
        # The underlying func is accessed via task.run or we can just call it
        # Actually in Celery 5.x, calling the task directly acts as if bound if we pass it, but maybe easiest is to just let it fail or use `.apply()`
        # Instead, I'll manually modify the DB to simulate it, or just use apply().
        pass
    
    # Let's just update the DB manually to simulate worker success
    session = SessionLocal()
    task = session.query(AuditTask).filter(AuditTask.id == document_id).first()
    task.status = "COMPLETED"
    task.celery_task_id = "test-celery-task-id-123"
    session.commit()
    session.close()
    
    # Now poll the endpoint
    poll_response = client.get("/api/v1/documents/tasks/test-celery-task-id-123", headers=headers)
    assert poll_response.status_code == 200
    poll_data = poll_response.json()
    assert poll_data["status"] == "COMPLETED"
    assert poll_data["celery_task_id"] == "test-celery-task-id-123"
