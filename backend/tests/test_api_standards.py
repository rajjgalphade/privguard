import pytest
from fastapi.testclient import TestClient
from main import app
from database import SessionLocal
from db_models import Organization, Role, User
from security import create_access_token
from schemas.user import UserCreate

client = TestClient(app)

@pytest.fixture(scope="module")
def standard_setup():
    session = SessionLocal()
    org = Organization(id="org_std_1", name="Std Org")
    role_admin = Role(id="role_std_admin", name="Admin", permissions=["admin:all"], organization_id="org_std_1")
    
    # Create an initial user
    user1 = User(id="user_std_1", email="first@std.com", role_id="role_std_admin", organization_id="org_std_1", hashed_password="pw1")
    user2 = User(id="user_std_2", email="second@std.com", role_id="role_std_admin", organization_id="org_std_1", hashed_password="pw2")
    user3 = User(id="user_std_3", email="third@std.com", role_id="role_std_admin", organization_id="org_std_1", hashed_password="pw3")
    
    session.add_all([org, role_admin, user1, user2, user3])
    session.commit()
    
    token = create_access_token(data={"sub": "user_std_1", "organization_id": "org_std_1"})
    headers = {"Authorization": f"Bearer {token}"}
    
    yield headers
    
    session.query(User).filter_by(organization_id="org_std_1").delete()
    session.query(Role).filter_by(organization_id="org_std_1").delete()
    session.delete(org)
    session.commit()
    session.close()

def test_duplicate_resource_exception(standard_setup):
    headers = standard_setup
    payload = {
        "email": "first@std.com", # Already exists
        "password": "newpw",
        "organization_id": "org_std_1",
        "role_id": "role_std_admin"
    }
    response = client.post("/api/v1/users/", json=payload, headers=headers)
    assert response.status_code == 400
    data = response.json()
    assert "error" in data
    assert data["error"]["code"] == "DUPLICATE_RESOURCE"

def test_pagination_wrapper(standard_setup):
    headers = standard_setup
    response = client.get("/api/v1/users/?skip=0&limit=2", headers=headers)
    assert response.status_code == 200
    data = response.json()
    
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "size" in data
    
    # Total could be larger due to other tests, but size should limit items to 2
    assert len(data["items"]) == 2
    assert data["size"] == 2
    assert data["page"] == 1
