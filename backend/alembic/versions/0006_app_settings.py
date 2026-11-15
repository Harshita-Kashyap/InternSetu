"""app_settings table (admin-editable scoring weights)

This table existed in the models but no migration created it, so a database built only with
`alembic upgrade head` (Neon / Render) failed on the admin weights page.

Revision ID: 0006
Revises: 0005
"""
import sqlalchemy as sa
from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if "app_settings" in sa.inspect(op.get_bind()).get_table_names():   # already created from the models
        return
    op.create_table(
        "app_settings",
        sa.Column("key", sa.String(60), primary_key=True),
        sa.Column("value", sa.JSON(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("app_settings")
