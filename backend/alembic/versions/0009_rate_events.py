"""rate_events table: login/OTP limits stored in the database instead of memory

Revision ID: 0009
Revises: 0008
"""
import sqlalchemy as sa
from alembic import op

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if "rate_events" in sa.inspect(op.get_bind()).get_table_names():
        return
    op.create_table(
        "rate_events",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("bucket", sa.String(20), nullable=False),
        sa.Column("key", sa.String(320), nullable=False),
        sa.Column("ts", sa.Float(), nullable=False),
    )
    op.create_index("ix_rate_events_bucket_key", "rate_events", ["bucket", "key"])


def downgrade() -> None:
    op.drop_index("ix_rate_events_bucket_key", table_name="rate_events")
    op.drop_table("rate_events")
