"""add user avatar_url

Revision ID: 0003_add_avatar_url
Revises: 0002_add_performance_indexes
Create Date: 2026-12-04 22:37:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0003_add_avatar_url"
down_revision: Union[str, None] = "0002_add_performance_indexes"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("avatar_url", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "avatar_url")
