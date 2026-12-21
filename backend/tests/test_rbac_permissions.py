import pytest
from fastapi import APIRouter, Depends
from fastapi.testclient import TestClient
from main import app
from database import SessionLocal
from db_models import Organization, Role, User
from dependencies import require_permission, get_current_user
from security import create_access_token
from schemas.user import UserRead

# Create a temporary router to test the dependency
test_router = APIRouter(prefix="/api/v1/test_rbac")

@test_router.get("/guarded")
def guarded_endpoint(user = Depends(require_permission("users:read"))):
    return {"message": "Success", "user_id": user.id}

app.include_router(test_router)

client = TestClient(app)

@pytest.fixture(scope="module")
def rbac_setup():
    session = SessionLocal()
    org = Organization(id="org_rbac_1", name="RBAC Org")
    
    # Role with users:read
    role_reader = Role(id="role_reader", name="Reader", permissions=["users:read"], organization_id="org_rbac_1")
    
    # Role with no permissions
    role_empty = Role(id="role_empty", name="Empty", permissions=[], organization_id="org_rbac_1")
    
    # Role with wildcard
    role_admin = Role(id="role_admin", name="Admin", permissions=["admin:all"], organization_id="org_rbac_1")
    
    # Users
    user_reader = User(id="user_reader", email="reader@rbac.com", role_id="role_reader", organization_id="org_rbac_1", hashed_password="pw1")
    user_empty = User(id="user_empty", email="empty@rbac.com", role_id="role_empty", organization_id="org_rbac_1", hashed_password="pw2")
    user_admin = User(id="user_admin", email="admin@rbac.com", role_id="role_admin", organization_id="org_rbac_1", hashed_password="pw3")
    
    session.add_all([org, role_reader, role_empty, role_admin, user_reader, user_empty, user_admin])
    session.commit()
    
    yield
    
    # Cleanup
    session.query(User).filter_by(organization_id="org_rbac_1").delete()
    session.query(Role).filter_by(organization_id="org_rbac_1").delete()
    session.delete(org)
    session.commit()
    session.close()

def test_rbac_has_permission(rbac_setup):
    token = create_access_token(data={"sub": "user_reader", "organization_id": "org_rbac_1"})
    response = client.get("/api/v1/test_rbac/guarded", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json() == {"message": "Success", "user_id": "user_reader"}

def test_rbac_no_permission(rbac_setup):
    token = create_access_token(data={"sub": "user_empty", "organization_id": "org_rbac_1"})
    response = client.get("/api/v1/test_rbac/guarded", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 403
    assert response.json()["detail"] == "Insufficient permissions"
    
def test_rbac_admin_bypass(rbac_setup):
    token = create_access_token(data={"sub": "user_admin", "organization_id": "org_rbac_1"})
    response = client.get("/api/v1/test_rbac/guarded", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200

def test_user_read_schema_no_password():
    user = User(id="dummy", email="test@test.com", hashed_password="supersecrethash", is_active=True, role_id="dummy_role", organization_id="dummy_org")
    user_read = UserRead.model_validate(user)
    
    user_dict = user_read.model_dump()
    assert "hashed_password" not in user_dict
    assert "password" not in user_dict
    assert user_dict["email"] == "test@test.com"
