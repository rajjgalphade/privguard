import os
import pytest
from database import engine, SessionLocal
from db_models import Organization, User

def test_tenant_cascade():
    # Setup
    session = SessionLocal()

    # 1. Create a dummy Organization
    org = Organization(id="org_dummy_01", name="Dummy Corp")
    session.add(org)
    session.commit()

    # 2. Add a User to that Organization
    user = User(
        id="user_dummy_01", 
        organization_id=org.id, 
        email="dummy@corp.com"
    )
    session.add(user)
    session.commit()

    # 3. Assert relationship works
    assert session.query(User).filter_by(organization_id=org.id).count() == 1
    
    # 4. Delete the Organization
    session.delete(org)
    session.commit()

    # 5. Assert cascading deletion removes the User
    assert session.query(User).filter_by(organization_id="org_dummy_01").count() == 0

    session.close()
