import pytest
from fastapi.testclient import TestClient
from main import app
from database import SessionLocal
from db_models import Organization, Role, User
from security import create_access_token
from schemas.role import RoleCreate
from schemas.user import UserCreate

client = TestClient(app)

@pytest.fixture(scope="module")
def router_setup():
    session = SessionLocal()
    org = Organization(id="org_router_1", name="Router Org")
    
    # Admin Role
    role_admin = Role(id="role_router_admin", name="Admin", permissions=["admin:all"], organization_id="org_router_1")
    
    # Admin User
    user_admin = User(id="user_router_admin", email="admin@router.com", role_id="role_router_admin", organization_id="org_router_1", hashed_password="pw1")
    
    session.add_all([org, role_admin, user_admin])
    session.commit()
    
    # Mint token
    token = create_access_token(data={"sub": "user_router_admin", "organization_id": "org_router_1"})
    headers = {"Authorization": f"Bearer {token}"}
    
    yield headers
    
    # Cleanup
    session.query(User).filter_by(organization_id="org_router_1").delete()
    session.query(Role).filter_by(organization_id="org_router_1").delete()
    session.delete(org)
    session.commit()
    session.close()

def test_create_role(router_setup):
    headers = router_setup
    payload = {
        "name": "Editor",
        "description": "Can edit things",
        "permissions": ["users:read", "roles:read"],
        "organization_id": "org_router_1"
    }
    response = client.post("/api/v1/roles/", json=payload, headers=headers)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Editor"
    assert data["organization_id"] == "org_router_1"
    assert "id" in data
    
    # Save for next test
    pytest.created_role_id = data["id"]

def test_create_user(router_setup):
    headers = router_setup
    payload = {
        "email": "newuser@router.com",
        "password": "supersecretpassword",
        "organization_id": "org_router_1",
        "role_id": pytest.created_role_id
    }
    response = client.post("/api/v1/users/", json=payload, headers=headers)
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newuser@router.com"
    assert "id" in data
    assert "hashed_password" not in data
    assert "password" not in data
    
    pytest.created_user_id = data["id"]

def test_get_users_list(router_setup):
    headers = router_setup
    response = client.get("/api/v1/users/", headers=headers)
    assert response.status_code == 200
    data = response.json()
    
    assert "items" in data
    items = data["items"]
    
    # Should have at least admin and the new user
    assert len(items) >= 2
    
    # Verify no passwords in the list
    for user in items:
        assert "hashed_password" not in user
        assert "password" not in user
