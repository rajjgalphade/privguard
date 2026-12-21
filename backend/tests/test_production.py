import pytest
from fastapi.testclient import TestClient
from main import app
from database import SessionLocal
from db_models import User, Organization

# We need to initialize the cache for tests that might trigger it, or just ignore it if it's not hit.
# Since we are testing login, it will hit slowapi which stores in memory by default.
client = TestClient(app)

@pytest.fixture(scope="module")
def prod_setup():
    from core.limiter import limiter
    limiter.reset()
    
    session = SessionLocal()
    org = Organization(id="org_prod_1", name="Prod Org")
    # For login tests we just need the user to exist (or not exist, ratelimit still applies)
    session.add(org)
    session.commit()
    yield
    session.delete(org)
    session.commit()
    session.close()

def test_rate_limit_login(prod_setup):
    # The limit is 5/minute
    for i in range(5):
        response = client.post(
            "/api/v1/auth/login",
            data={"username": "fake@user.com", "password": "fakepassword"}
        )
        assert response.status_code == 401 # Unauthorized, but not 429
        
    # 6th should be 429
    response = client.post(
        "/api/v1/auth/login",
        data={"username": "fake@user.com", "password": "fakepassword"}
    )
    assert response.status_code == 429
    data = response.json()
    assert "error" in data
    assert data["error"] == "Rate limit exceeded: 5 per 1 minute"
