"""add_pgvector_extension

Revision ID: 86c89719edfd
Revises: 6e12689466db
Create Date: 2026-08-27 20:51:23.620797

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '86c89719edfd'
down_revision: Union[str, Sequence[str], None] = '6e12689466db'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        # Safe on managed PostgreSQL tiers without vector extension or superuser rights
        op.execute(
            "DO $$ BEGIN CREATE EXTENSION IF NOT EXISTS vector; "
            "EXCEPTION WHEN OTHERS THEN NULL; END $$;"
        )


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute(
            "DO $$ BEGIN DROP EXTENSION IF EXISTS vector; "
            "EXCEPTION WHEN OTHERS THEN NULL; END $$;"
        )
