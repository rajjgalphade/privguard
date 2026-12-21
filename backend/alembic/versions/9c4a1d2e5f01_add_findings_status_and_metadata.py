"""add_findings_status_and_metadata

Revision ID: 9c4a1d2e5f01
Revises: 86c89719edfd
Create Date: 2026-12-20 23:43:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9c4a1d2e5f01'
down_revision: Union[str, Sequence[str], None] = '86c89719edfd'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if 'findings' in inspector.get_table_names():
        existing_cols = {c['name'] for c in inspector.get_columns('findings')}
        if 'status' not in existing_cols:
            op.add_column('findings', sa.Column('status', sa.String(), server_default='open', nullable=True))
        if 'requirement' not in existing_cols:
            op.add_column('findings', sa.Column('requirement', sa.String(), nullable=True))
        if 'legal_provision' not in existing_cols:
            op.add_column('findings', sa.Column('legal_provision', sa.String(), nullable=True))
        if 'recommendation' not in existing_cols:
            op.add_column('findings', sa.Column('recommendation', sa.String(), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if 'findings' in inspector.get_table_names():
        existing_cols = {c['name'] for c in inspector.get_columns('findings')}
        for col in ('recommendation', 'legal_provision', 'requirement', 'status'):
            if col in existing_cols:
                op.drop_column('findings', col)
