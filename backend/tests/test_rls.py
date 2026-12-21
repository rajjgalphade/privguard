import pytest
from database import SessionLocal
from db_models import Organization, User
from core.context import current_tenant_id

@pytest.fixture(scope="function")
def rls_setup():
    session = SessionLocal()
    org1 = Organization(id="org_rls_1", name="RLS Org 1")
    org2 = Organization(id="org_rls_2", name="RLS Org 2")
    
    user1 = User(id="user_rls_1", email="user1@rls.com", organization_id="org_rls_1")
    user2 = User(id="user_rls_2", email="user2@rls.com", organization_id="org_rls_2")
    
    session.add_all([org1, org2, user1, user2])
    session.commit()
    
    yield session
    
    # Cleanup
    session.delete(user1)
    session.delete(user2)
    session.delete(org1)
    session.delete(org2)
    session.commit()
    session.close()

from fastapi import Depends
from main import app
from fastapi.testclient import TestClient
from security import create_access_token
from database import get_db
from dependencies import get_current_user

client = TestClient(app)

# Dummy endpoint to test RLS context injection
@app.get("/api/v1/test_rls_endpoint")
def rls_endpoint(db = Depends(get_db), user = Depends(get_current_user)):
    # Blanket query
    users = db.query(User).filter(User.id.in_(["user_rls_1", "user_rls_2"])).all()
    return {"returned_users": [u.id for u in users], "dialect": db.bind.dialect.name}

def test_rls_enforcement(rls_setup):
    session = rls_setup
    
    # Mint a JWT for User 1
    token = create_access_token(data={"sub": "user_rls_1", "organization_id": "org_rls_1"})
    
    response = client.get("/api/v1/test_rls_endpoint", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    
    returned_users = data["returned_users"]
    dialect_name = data["dialect"]
    
    if dialect_name == 'postgresql':
        assert len(returned_users) == 1
        assert returned_users[0] == "user_rls_1"
    else:
        assert len(returned_users) == 2
