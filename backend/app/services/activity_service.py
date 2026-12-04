from typing import Optional
from sqlalchemy.orm import Session
from app.models import ActivityLog, Task, User


def _format_assignee(db: Session, user_id: Optional[int]) -> str:
    if user_id is None:
        return "Unassigned"
    user = db.get(User, user_id)
    if user:
        return f"{user.name} (#{user.id})"
    return f"User #{user_id}"


def log_activity(
    db: Session,
    *,
    task_id: int,
    user_id: Optional[int],
    action: str,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
) -> ActivityLog:
    """Create a centralized activity log entry for a task mutation."""
    entry = ActivityLog(
        task_id=task_id,
        user_id=user_id,
        action=action,
        old_value=old_value,
        new_value=new_value,
    )
    db.add(entry)
    return entry


def record_task_creation(db: Session, task: Task, actor_id: int) -> None:
    """Record activity logs when a task is created."""
    log_activity(
        db,
        task_id=task.id,
        user_id=actor_id,
        action="TASK_CREATED",
        old_value=None,
        new_value=task.status.value,
    )
    if task.assigned_to is not None:
        log_activity(
            db,
            task_id=task.id,
            user_id=actor_id,
            action="ASSIGNMENT_CHANGED",
            old_value="Unassigned",
            new_value=_format_assignee(db, task.assigned_to),
        )


def record_task_changes(
    db: Session,
    *,
    task: Task,
    actor_id: int,
    old_status: str,
    new_status: str,
    old_assigned_to: Optional[int],
    new_assigned_to: Optional[int],
) -> None:
    """Centrally log status and assignment changes on a task update."""
    if old_status != new_status:
        log_activity(
            db,
            task_id=task.id,
            user_id=actor_id,
            action="STATUS_CHANGED",
            old_value=old_status,
            new_value=new_status,
        )
    if old_assigned_to != new_assigned_to:
        log_activity(
            db,
            task_id=task.id,
            user_id=actor_id,
            action="ASSIGNMENT_CHANGED",
            old_value=_format_assignee(db, old_assigned_to),
            new_value=_format_assignee(db, new_assigned_to),
        )
