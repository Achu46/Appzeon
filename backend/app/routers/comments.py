from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, load_only
from app.cache import invalidate_read_cache
from app.database import get_db
from app.dependencies import get_current_user
from app.models import ActivityLog, Comment, User
from app.routers.tasks import ensure_task_access, load_task_or_404
from app.schemas import ActivityLogOut, CommentCreate, CommentOut

router = APIRouter(prefix="/api/tasks", tags=["Comments & Activity"])


@router.get("/{task_id}/comments", response_model=List[CommentOut])
def list_task_comments(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List comments on a task after verifying task access."""
    task = load_task_or_404(db, task_id)
    ensure_task_access(task, current_user)
    stmt = (
        select(Comment)
        .options(joinedload(Comment.author).load_only(User.id, User.name, User.email, User.role, User.avatar_url))
        .where(Comment.task_id == task_id)
        .order_by(Comment.created_at.asc(), Comment.id.asc())
        .limit(100)
    )
    return list(db.scalars(stmt).all())


@router.post("/{task_id}/comments", response_model=CommentOut, status_code=status.HTTP_201_CREATED)
def add_task_comment(
    task_id: int,
    payload: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add a comment to a task after verifying task access."""
    task = load_task_or_404(db, task_id)
    ensure_task_access(task, current_user)
    comment = Comment(
        task_id=task_id,
        user_id=current_user.id,
        content=payload.content,
    )
    db.add(comment)
    db.commit()
    invalidate_read_cache()
    stmt = (
        select(Comment)
        .options(joinedload(Comment.author))
        .where(Comment.id == comment.id)
    )
    return db.scalars(stmt).one()


@router.get("/{task_id}/activity", response_model=List[ActivityLogOut])
def list_task_activity(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List audit activity logs for a task after verifying task access."""
    task = load_task_or_404(db, task_id)
    ensure_task_access(task, current_user)
    stmt = (
        select(ActivityLog)
        .options(joinedload(ActivityLog.user).load_only(User.id, User.name, User.email, User.role, User.avatar_url))
        .where(ActivityLog.task_id == task_id)
        .order_by(ActivityLog.created_at.desc(), ActivityLog.id.desc())
        .limit(100)
    )
    return list(db.scalars(stmt).all())
