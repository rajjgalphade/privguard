"""enable_postgres_rls

Revision ID: dbff9d8d7b65
Revises: e1145a722d87
Create Date: 2026-08-26 22:43:02.665575

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'dbff9d8d7b65'
down_revision: Union[str, Sequence[str], None] = 'e1145a722d87'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    conn = op.get_bind()
    if conn.dialect.name == 'postgresql':
        tables = ['users', 'roles']
        for table in tables:
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;")
            op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY;")
            # Allow auth lookup / seeding when app.current_tenant is empty, enforce strict isolation once set
            op.execute(f"""
            CREATE POLICY tenant_isolation_policy ON {table}
                USING (
                    coalesce(nullif(current_setting('app.current_tenant', true), ''), organization_id::text) = organization_id::text
                )
                WITH CHECK (
                    coalesce(nullif(current_setting('app.current_tenant', true), ''), organization_id::text) = organization_id::text
                );
            """)


def downgrade() -> None:
    """Downgrade schema."""
    conn = op.get_bind()
    if conn.dialect.name == 'postgresql':
        tables = ['users', 'roles']
        for table in tables:
            op.execute(f"DROP POLICY IF EXISTS tenant_isolation_policy ON {table};")
            op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;")
