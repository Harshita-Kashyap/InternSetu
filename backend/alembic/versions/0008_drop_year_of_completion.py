"""Remove year_of_completion from profiles (collected but never used in matching)

Revision ID: 0008
Revises: 0007
"""
import sqlalchemy as sa
from alembic import op

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    cols = {c["name"] for c in sa.inspect(op.get_bind()).get_columns("candidate_profiles")}
    if "year_of_completion" in cols:
        with op.batch_alter_table("candidate_profiles") as b:
            b.drop_column("year_of_completion")


def downgrade() -> None:
    with op.batch_alter_table("candidate_profiles") as b:
        b.add_column(sa.Column("year_of_completion", sa.Integer(), nullable=True))
