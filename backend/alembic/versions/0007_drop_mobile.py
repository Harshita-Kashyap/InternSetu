"""Remove the mobile number from users (login and sign-up are email only)

Revision ID: 0007
Revises: 0006

Safe to run on any database state: each step checks that the column, index or
constraint exists first, so it also works on databases built with create_all().
"""
import sqlalchemy as sa
from alembic import op

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    insp = sa.inspect(op.get_bind())
    cols = {c["name"] for c in insp.get_columns("users")}
    if "mobile" not in cols:
        return
    idx = {i["name"] for i in insp.get_indexes("users")}
    checks = {c["name"] for c in insp.get_check_constraints("users")}
    uniq = {u["name"] for u in insp.get_unique_constraints("users")}
    with op.batch_alter_table("users") as b:
        if "ck_users_email_or_mobile" in checks:
            b.drop_constraint("ck_users_email_or_mobile", type_="check")
        for name in ("ix_users_mobile",):
            if name in idx:
                b.drop_index(name)
        for name in uniq:
            if "mobile" in (name or ""):
                b.drop_constraint(name, type_="unique")
        b.drop_column("mobile")


def downgrade() -> None:
    with op.batch_alter_table("users") as b:
        b.add_column(sa.Column("mobile", sa.String(15), nullable=True))
        b.create_index("ix_users_mobile", ["mobile"], unique=True)
