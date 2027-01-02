"""Make bank and card accounts the canonical account identities."""

import sqlalchemy as sa
from alembic import op

revision = "0022"
down_revision = "0021"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "accounts",
        sa.Column(
            "account_type",
            sa.String(length=20),
            nullable=False,
            server_default="bank",
        ),
    )
    op.create_check_constraint(
        "ck_accounts_account_type",
        "accounts",
        "account_type IN ('bank', 'credit_card')",
    )
    op.add_column("recurring", sa.Column("account_id", sa.String(length=36)))
    op.create_foreign_key(
        "fk_recurring_account_id_accounts",
        "recurring",
        "accounts",
        ["account_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_unique_constraint("uq_recurring_account_id", "recurring", ["account_id"])

    connection = op.get_bind()
    connection.execute(
        sa.text(
            """
            UPDATE accounts
            SET account_type = 'credit_card'
            WHERE monthly_bill_id IS NOT NULL
               OR csv_mapping IS NOT NULL
               OR id IN (SELECT DISTINCT account_id FROM imports)
            """
        )
    )
    connection.execute(
        sa.text(
            """
            UPDATE recurring
            SET account_id = accounts.id
            FROM accounts
            WHERE accounts.monthly_bill_id = recurring.id
            """
        )
    )

    op.drop_constraint("uq_accounts_monthly_bill_id", "accounts", type_="unique")
    op.drop_constraint(
        "fk_accounts_monthly_bill_id_recurring", "accounts", type_="foreignkey"
    )
    op.drop_column("accounts", "monthly_bill_id")


def downgrade():
    op.add_column("accounts", sa.Column("monthly_bill_id", sa.String(length=36)))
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
    connection = op.get_bind()
    connection.execute(
        sa.text(
            """
            UPDATE accounts
            SET monthly_bill_id = recurring.id
            FROM recurring
            WHERE recurring.account_id = accounts.id
            """
        )
    )
    op.drop_constraint("uq_recurring_account_id", "recurring", type_="unique")
    op.drop_constraint(
        "fk_recurring_account_id_accounts", "recurring", type_="foreignkey"
    )
    op.drop_column("recurring", "account_id")
    op.drop_constraint("ck_accounts_account_type", "accounts", type_="check")
    op.drop_column("accounts", "account_type")
