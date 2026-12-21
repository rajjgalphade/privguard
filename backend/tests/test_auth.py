import os
import pytest
from fastapi.testclient import TestClient
from main import app
from database import engine, SessionLocal
from db_models import Organization, User, Base
from security import get_password_hash

client = TestClient(app)

@pytest.fixture(scope="module")
def setup_db():
    # Make sure we use an empty database state for this test if possible,
    # or just create a specific test user.
    db = SessionLocal()
    
    org = Organization(id="test_org_auth", name="Auth Test Org")
    db.add(org)
    
    hashed_pw = get_password_hash("supersecret")
    user = User(
        id="test_user_auth",
        email="test_auth@example.com",
        hashed_password=hashed_pw,
        organization_id="test_org_auth",
        is_active=True
    )
    db.add(user)
    db.commit()
    
    yield
    
    db.delete(user)
    db.delete(org)
    db.commit()
    db.close()

def test_login_success(setup_db):
    response = client.post(
        "/api/v1/auth/login",
        data={"username": "test_auth@example.com", "password": "supersecret"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    
def test_login_failure(setup_db):
    response = client.post(
        "/api/v1/auth/login",
        data={"username": "test_auth@example.com", "password": "wrongpassword"}
    )
    assert response.status_code == 401
    data = response.json()
    assert data["detail"] == "Incorrect email or password"
