import pytest
from database import SessionLocal
from db_models import Organization, Role
from core.context import current_user_id

@pytest.fixture(scope="function")
def audit_setup():
    session = SessionLocal()
    org1 = Organization(id="org_audit_1", name="Audit Org")
    session.add(org1)
    session.commit()
    
    yield session
    
    # Cleanup
    session.query(Role).filter_by(organization_id="org_audit_1").delete()
    session.delete(org1)
    session.commit()
    session.close()

def test_audit_created_by_populated(audit_setup):
    session = audit_setup
    
    # Simulate a request context
    test_user_id = "user_auditor_999"
    current_user_id.set(test_user_id)
    
    # Create a new role
    new_role = Role(
        id="role_audit_1",
        name="Auditor",
        organization_id="org_audit_1"
    )
    session.add(new_role)
    session.commit()
    session.refresh(new_role)
    
    # Assert created_by was populated automatically via SQLAlchemy event
    assert new_role.created_by == test_user_id
    
    # Now test updated_by
    current_user_id.set("user_modifier_888")
    new_role.name = "Lead Auditor"
    session.commit()
    session.refresh(new_role)
    
    assert new_role.updated_by == "user_modifier_888"
