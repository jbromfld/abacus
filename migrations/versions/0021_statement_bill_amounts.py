"""Link statement accounts to monthly bills and save reviewed totals."""

import sqlalchemy as sa
from alembic import op

revision = "0021"
down_revision = "0020"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "accounts",
        sa.Column("monthly_bill_id", sa.String(36), nullable=True),
    )
    op.create_foreign_key(
        "fk_accounts_monthly_bill_id_recurring",
        "accounts",
        "recurring",
        ["monthly_bill_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_unique_constraint(
        "uq_accounts_monthly_bill_id", "accounts", ["monthly_bill_id"]
    )
    op.add_column(
        "imports",
        sa.Column("bill_amount", sa.BigInteger(), nullable=True),
    )
    op.add_column(
        "imports",
        sa.Column(
            "bill_amount_manual",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.add_column(
        "imports",
        sa.Column("bill_applied_recurring_id", sa.String(36), nullable=True),
    )
    op.create_foreign_key(
        "fk_imports_bill_applied_recurring_id_recurring",
        "imports",
        "recurring",
        ["bill_applied_recurring_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.add_column(
        "imports",
        sa.Column("bill_applied_period", sa.String(7), nullable=True),
    )


def downgrade():
    op.drop_column("imports", "bill_applied_period")
    op.drop_constraint(
        "fk_imports_bill_applied_recurring_id_recurring", "imports", type_="foreignkey"
    )
    op.drop_column("imports", "bill_applied_recurring_id")
    op.drop_column("imports", "bill_amount_manual")
    op.drop_column("imports", "bill_amount")
    op.drop_constraint("uq_accounts_monthly_bill_id", "accounts", type_="unique")
    op.drop_constraint(
        "fk_accounts_monthly_bill_id_recurring", "accounts", type_="foreignkey"
    )
    op.drop_column("accounts", "monthly_bill_id")
