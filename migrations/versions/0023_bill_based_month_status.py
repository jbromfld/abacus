"""Use tracked bill payments as the only month completion source."""

import sqlalchemy as sa
from alembic import op

revision = "0023"
down_revision = "0022"
branch_labels = None
depends_on = None


def upgrade():
    op.drop_table("month_status")


def downgrade():
    op.create_table(
        "month_status",
        sa.Column("month", sa.String(length=7), primary_key=True),
        sa.Column("complete", sa.Boolean(), nullable=False),
    )
