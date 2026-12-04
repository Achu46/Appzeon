"""add performance indexes

Revision ID: 0002_add_performance_indexes
Revises: 76a67b5c6c3e
Create Date: 2026-12-04 16:25:00.000000
"""
from typing import Sequence, Union
from alembic import op


revision: str = "0002_add_performance_indexes"
down_revision: Union[str, None] = "76a67b5c6c3e"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_index("ix_users_role", "users", ["role"], unique=False)
    op.create_index("ix_projects_manager_id", "projects", ["manager_id"], unique=False)
    op.create_index("ix_projects_status", "projects", ["status"], unique=False)
    op.create_index("ix_projects_created_at", "projects", ["created_at"], unique=False)
    op.create_index("ix_tasks_priority", "tasks", ["priority"], unique=False)
    op.create_index("ix_tasks_project_status", "tasks", ["project_id", "status"], unique=False)
    op.create_index("ix_project_developers_user_id", "project_developers", ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_project_developers_user_id", table_name="project_developers")
    op.drop_index("ix_tasks_project_status", table_name="tasks")
    op.drop_index("ix_tasks_priority", table_name="tasks")
    op.drop_index("ix_projects_created_at", table_name="projects")
    op.drop_index("ix_projects_status", table_name="projects")
    op.drop_index("ix_projects_manager_id", table_name="projects")
    op.drop_index("ix_users_role", table_name="users")
