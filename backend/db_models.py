import uuid
import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, JSON, Boolean, UniqueConstraint
from sqlalchemy.orm import relationship, declarative_mixin, declared_attr
from database import Base

def utcnow():
    return datetime.datetime.now(datetime.timezone.utc)

@declarative_mixin
class TimestampMixin:
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

@declarative_mixin
class TenantAwareMixin:
    @declared_attr
    def organization_id(cls):
        return Column(String, ForeignKey("organizations.id", ondelete="CASCADE"), index=True, nullable=False)

    @declared_attr
    def organization(cls):
        return relationship("Organization")

@declarative_mixin
class AuditableMixin:
    created_by = Column(String, nullable=True)
    updated_by = Column(String, nullable=True)

from sqlalchemy import event
@event.listens_for(AuditableMixin, "before_insert", propagate=True)
def receive_before_insert(mapper, connection, target):
    from core.context import current_user_id
    user_id = current_user_id.get()
    if user_id:
        target.created_by = user_id

@event.listens_for(AuditableMixin, "before_update", propagate=True)
def receive_before_update(mapper, connection, target):
    from core.context import current_user_id
    user_id = current_user_id.get()
    if user_id:
        target.updated_by = user_id


class Organization(Base, TimestampMixin, AuditableMixin):
    __tablename__ = "organizations"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, index=True, nullable=False)
    is_active = Column(Boolean, default=True)
    
    retention_policy_json = Column(JSON, default={"raw_uploads_days": 30, "audit_findings_days": 365})
    monthly_quota = Column(Integer, default=100)
    scans_used = Column(Integer, default=0)

    users = relationship("User", back_populates="organization", cascade="all, delete-orphan", passive_deletes=True)
    audit_tasks = relationship("AuditTask", back_populates="organization", cascade="all, delete-orphan", passive_deletes=True)
    audit_logs = relationship("AuditLog", back_populates="organization", cascade="all, delete-orphan", passive_deletes=True)
    roles = relationship("Role", back_populates="organization", cascade="all, delete-orphan", passive_deletes=True)

class Role(Base, TimestampMixin, TenantAwareMixin, AuditableMixin):
    __tablename__ = "roles"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    description = Column(String)
    permissions = Column(JSON, default=list)

    organization = relationship("Organization", back_populates="roles", overlaps="organization")
    users = relationship("User", back_populates="role_rel")


class User(Base, TimestampMixin, TenantAwareMixin, AuditableMixin):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, index=True, nullable=False)
    hashed_password = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=True)
    verification_code = Column(String, nullable=True)
    verification_expires_at = Column(DateTime(timezone=True), nullable=True)
    role_id = Column(String, ForeignKey("roles.id", ondelete="SET NULL"), nullable=True)

    organization = relationship("Organization", back_populates="users", overlaps="organization")
    role_rel = relationship("Role", back_populates="users")

    __table_args__ = (
        UniqueConstraint("email", "organization_id", name="uq_user_email_org"),
    )


class AuditTask(Base, TimestampMixin, TenantAwareMixin):
    __tablename__ = "audit_tasks"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    source_type = Column(String) # 'URL', 'PDF', 'DOCX'
    source_uri = Column(String)
    status = Column(String, default="pending", index=True)
    
    celery_task_id = Column(String, index=True, nullable=True)
    result_data = Column(JSON, nullable=True)
    error_message = Column(String, nullable=True)

    organization = relationship("Organization", back_populates="audit_tasks", overlaps="organization")
    report = relationship("AuditReport", back_populates="task", uselist=False, cascade="all, delete-orphan", passive_deletes=True)


class AuditReport(Base, TimestampMixin):
    __tablename__ = "audit_reports"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    task_id = Column(String, ForeignKey("audit_tasks.id", ondelete="CASCADE"), index=True)
    overall_risk_score = Column(Integer)
    summary_text = Column(String)

    task = relationship("AuditTask", back_populates="report")
    findings = relationship("Finding", back_populates="report", cascade="all, delete-orphan", passive_deletes=True)


class Finding(Base, TimestampMixin):
    __tablename__ = "findings"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    report_id = Column(String, ForeignKey("audit_reports.id", ondelete="CASCADE"), index=True)
    requirement = Column(String, nullable=True)
    regulation_version = Column(String)
    legal_provision = Column(String, nullable=True)
    extracted_clause = Column(String)
    ai_reasoning = Column(String)
    recommendation = Column(String, nullable=True)
    confidence_score = Column(Integer)
    engine_version = Column(String)
    status = Column(String, default="open")
    timestamp = Column(DateTime(timezone=True), default=utcnow)

    report = relationship("AuditReport", back_populates="findings")


class AuditLog(Base, TimestampMixin, TenantAwareMixin):
    __tablename__ = "audit_logs"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    table_name = Column(String, index=True)
    record_id = Column(String, index=True)
    action = Column(String) # 'INSERT', 'UPDATE', 'DELETE'
    old_data = Column(JSON, nullable=True)
    new_data = Column(JSON, nullable=True)
    user_id = Column(String, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=utcnow)

    organization = relationship("Organization", back_populates="audit_logs", overlaps="organization")
