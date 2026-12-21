import pytest
from fastapi.testclient import TestClient
from main import app
from security import create_access_token

client = TestClient(app)

# Generate a real token for the test suite
API_SECRET = create_access_token(data={"sub": "test_admin_id", "organization_id": "test_org_id"})

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    from database import SessionLocal
    from db_models import Organization, User
    db = SessionLocal()
    org = db.query(Organization).filter_by(id="test_org_id").first()
    if not org:
        org = Organization(id="test_org_id", name="Test Org")
        db.add(org)
    
    user = db.query(User).filter_by(id="test_admin_id").first()
    if not user:
        user = User(id="test_admin_id", email="admin@test.com", organization_id="test_org_id", is_active=True)
        db.add(user)
        
    db.commit()
    db.close()
    
def test_unauthenticated_access():
    response = client.get("/api/v1/audits")
    assert response.status_code == 403 or response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"

def test_invalid_token():
    response = client.get("/api/v1/audits", headers={"Authorization": "Bearer fake_token"})
    assert response.status_code == 401

def test_authenticated_access():
    response = client.get("/api/v1/audits", headers={"Authorization": f"Bearer {API_SECRET}"})
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_create_audit_invalid_url():
    # Pydantic HttpUrl validation should catch this before it even hits SSRF
    payload = {"url": "not-a-valid-url"}
    response = client.post("/api/v1/audits", json=payload, headers={"Authorization": f"Bearer {API_SECRET}"})
    assert response.status_code == 422 # FastAPI validation error

def test_create_audit_ssrf_blocked():
    # Valid format, but hits localhost which should be blocked by our SSRF check in scraper.py
    payload = {"url": "http://127.0.0.1:8080/admin"}
    response = client.post("/api/v1/audits", json=payload, headers={"Authorization": f"Bearer {API_SECRET}"})
    assert response.status_code == 400
    assert "SSRF" in response.json()["detail"]
