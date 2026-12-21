import os
from dotenv import load_dotenv
from sqlalchemy import inspect, text
from database import SessionLocal, engine
from db_models import Organization, Role, User
from security import get_password_hash

load_dotenv()


def ensure_columns():
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    if "users" in tables:
        cols = {c["name"] for c in inspector.get_columns("users")}
        with engine.begin() as conn:
            if "is_verified" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT true"))
            if "verification_code" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN verification_code VARCHAR"))
            if "verification_expires_at" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN verification_expires_at TIMESTAMP"))
    if "findings" in tables:
        fcols = {c["name"] for c in inspector.get_columns("findings")}
        with engine.begin() as conn:
            if "requirement" not in fcols:
                conn.execute(text("ALTER TABLE findings ADD COLUMN requirement VARCHAR"))
            if "legal_provision" not in fcols:
                conn.execute(text("ALTER TABLE findings ADD COLUMN legal_provision VARCHAR"))
            if "recommendation" not in fcols:
                conn.execute(text("ALTER TABLE findings ADD COLUMN recommendation VARCHAR"))
            if "status" not in fcols:
                conn.execute(text("ALTER TABLE findings ADD COLUMN status VARCHAR DEFAULT 'open'"))


def seed_database():
    ensure_columns()
    db = SessionLocal()
    admin_email = os.getenv("ADMIN_EMAIL", "rajgalphade085@gmail.com").strip().lower()
    admin_password = os.getenv("ADMIN_PASSWORD", "rajjgalphade$569")
    admin_org_name = os.getenv("ADMIN_ORG_NAME", "PrivGuard Operations").strip()

    try:
        # Ensure primary organization exists (migrate legacy placeholder name if present)
        org = db.query(Organization).filter(Organization.name == admin_org_name).first()
        if not org:
            legacy_org = db.query(Organization).filter(Organization.name == "Acme Corp").first()
            if legacy_org:
                legacy_org.name = admin_org_name
                db.commit()
                db.refresh(legacy_org)
                org = legacy_org
            else:
                org = Organization(name=admin_org_name)
                db.add(org)
                db.commit()
                db.refresh(org)

        admin_role = db.query(Role).filter(Role.organization_id == org.id, Role.name == "Admin").first()
        if not admin_role:
            admin_role = Role(
                name="Admin",
                description="Super Administrator",
                permissions=["admin:all", "audit:read", "audit:write", "users:read", "users:write"],
                organization_id=org.id
            )
            db.add(admin_role)
            db.commit()
            db.refresh(admin_role)

        # Remove legacy default dev admin if admin email has been changed
        if admin_email != "admin@example.com":
            legacy_admin = db.query(User).filter(User.email == "admin@example.com").first()
            if legacy_admin:
                existing_target = db.query(User).filter(User.email == admin_email).first()
                if not existing_target:
                    legacy_admin.email = admin_email
                    legacy_admin.hashed_password = get_password_hash(admin_password)
                    legacy_admin.role_id = admin_role.id
                    legacy_admin.is_verified = True
                    legacy_admin.is_active = True
                    db.commit()
                    print(f"Migrated admin account to {admin_email}")
                    return
                else:
                    db.delete(legacy_admin)
                    db.commit()

        existing_admin = db.query(User).filter(User.email == admin_email).first()
        if existing_admin:
            existing_admin.hashed_password = get_password_hash(admin_password)
            existing_admin.role_id = admin_role.id
            existing_admin.is_verified = True
            existing_admin.is_active = True
            db.commit()
            print(f"Admin credentials synchronized for {admin_email}.")
            return

        admin_user = User(
            email=admin_email,
            hashed_password=get_password_hash(admin_password),
            role_id=admin_role.id,
            organization_id=org.id,
            is_verified=True,
            is_active=True,
        )
        db.add(admin_user)
        db.commit()

        print(f"Database seeded successfully! Admin Email: {admin_email}")

    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
