"""Establish original schema

Revision ID: c8c9d70aef9c
Revises: d7718acb915f
Create Date: 2026-08-25 22:40:48.125299

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c8c9d70aef9c'
down_revision: Union[str, Sequence[str], None] = 'd7718acb915f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    tables = inspector.get_table_names()

    if 'organizations' not in tables:
        op.create_table('organizations',
            sa.Column('org_id', sa.String(), nullable=False),
            sa.Column('name', sa.String(), nullable=True),
            sa.Column('retention_policy_json', sa.JSON(), nullable=True),
            sa.Column('monthly_quota', sa.Integer(), nullable=True),
            sa.Column('scans_used', sa.Integer(), nullable=True),
            sa.PrimaryKeyConstraint('org_id')
        )
        op.create_index(op.f('ix_organizations_name'), 'organizations', ['name'], unique=False)

    if 'users' not in tables:
        op.create_table('users',
            sa.Column('user_id', sa.String(), nullable=False),
            sa.Column('org_id', sa.String(), nullable=True),
            sa.Column('email', sa.String(), nullable=True),
            sa.Column('role', sa.String(), nullable=True),
            sa.ForeignKeyConstraint(['org_id'], ['organizations.org_id'], ),
            sa.PrimaryKeyConstraint('user_id')
        )
        op.create_index(op.f('ix_users_email'), 'users', ['email'], unique=True)

    if 'audit_tasks' not in tables:
        op.create_table('audit_tasks',
            sa.Column('task_id', sa.String(), nullable=False),
            sa.Column('org_id', sa.String(), nullable=True),
            sa.Column('source_type', sa.String(), nullable=True),
            sa.Column('source_uri', sa.String(), nullable=True),
            sa.Column('status', sa.String(), nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['org_id'], ['organizations.org_id'], ),
            sa.PrimaryKeyConstraint('task_id')
        )

    if 'audit_reports' not in tables:
        op.create_table('audit_reports',
            sa.Column('report_id', sa.String(), nullable=False),
            sa.Column('task_id', sa.String(), nullable=True),
            sa.Column('overall_risk_score', sa.Integer(), nullable=True),
            sa.Column('summary_text', sa.String(), nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['task_id'], ['audit_tasks.task_id'], ),
            sa.PrimaryKeyConstraint('report_id')
        )

    if 'findings' not in tables:
        op.create_table('findings',
            sa.Column('finding_id', sa.String(), nullable=False),
            sa.Column('report_id', sa.String(), nullable=True),
            sa.Column('regulation_version', sa.String(), nullable=True),
            sa.Column('extracted_clause', sa.String(), nullable=True),
            sa.Column('ai_reasoning', sa.String(), nullable=True),
            sa.Column('confidence_score', sa.Integer(), nullable=True),
            sa.Column('engine_version', sa.String(), nullable=True),
            sa.Column('timestamp', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['report_id'], ['audit_reports.report_id'], ),
            sa.PrimaryKeyConstraint('finding_id')
        )

    if 'audit_logs' not in tables:
        op.create_table('audit_logs',
            sa.Column('log_id', sa.String(), nullable=False),
            sa.Column('org_id', sa.String(), nullable=True),
            sa.Column('action', sa.String(), nullable=True),
            sa.Column('ip_address', sa.String(), nullable=True),
            sa.Column('timestamp', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['org_id'], ['organizations.org_id'], ),
            sa.PrimaryKeyConstraint('log_id')
        )

def downgrade() -> None:
    """Downgrade schema."""
    # We do not drop tables on downgrade because we don't know if this migration
    # created them or if they existed prior to Alembic.
    # Downgrading the baseline establishment is generally a no-op.
    pass
