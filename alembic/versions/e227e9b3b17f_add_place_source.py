"""add place source

Revision ID: e227e9b3b17f
Revises: d0bc3e999a80
Create Date: 2026-12-31 15:42:00.256134

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e227e9b3b17f'
down_revision: Union[str, Sequence[str], None] = 'd0bc3e999a80'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.add_column(
        "places",
        sa.Column(
            "source",
            sa.String(length=20),
            server_default="unknown",
            nullable=False,
        ),
    )

    op.execute(
        sa.text(
            """
            UPDATE places
            SET source = 'google'
            WHERE external_place_id IS NOT NULL
              AND TRIM(external_place_id) <> ''
            """
        )
    )


def downgrade() -> None:
    op.drop_column(
        "places",
        "source",
    )