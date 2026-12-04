import math
from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session, joinedload, load_only
from app.cache import get_or_set_cached, invalidate_read_cache, make_cache_key
from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models import Project, Task, TaskPriority, TaskStatus, User, UserRole
from app.schemas import PaginatedResponse, TaskCreate, TaskOut, TaskUpdate
from app.services.activity_service import record_task_changes, record_task_creation

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])


def serialize_task(task: Task) -> TaskOut:
    """Convert a Task ORM model into TaskOut with computed overdue flag."""
    today = date.today()
    is_overdue = bool(
        task.due_date is not None
        and task.due_date < today
        and task.status != TaskStatus.COMPLETED
    )
    out = TaskOut.model_validate(task)
    out.is_overdue = is_overdue
    out.project_name = task.project.name if task.project else None
    return out


def load_task_or_404(db: Session, task_id: int) -> Task:
    stmt = (
        select(Task)
        .options(
            joinedload(Task.assignee).load_only(User.id, User.name, User.email, User.role, User.avatar_url),
            joinedload(Task.creator).load_only(User.id, User.name, User.email, User.role, User.avatar_url),
            joinedload(Task.project).load_only(Project.id, Project.name, Project.manager_id),
        )
        .where(Task.id == task_id)
    )
    task = db.scalars(stmt).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


def ensure_task_access(task: Task, current_user: User) -> None:
    """Enforce strict object-level access control for a task."""
    if current_user.role == UserRole.ADMIN:
        return
    if current_user.role == UserRole.PROJECT_MANAGER:
        if not task.project or task.project.manager_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access tasks within your assigned projects",
            )
        return
    # Developer: strictly own tasks only
    if task.assigned_to != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this task",
        )


def _validate_assignee(db: Session, assignee_id: Optional[int]) -> Optional[User]:
    if assignee_id is None:
        return None
    user = db.get(User, assignee_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assignee user does not exist or is inactive",
        )
    return user


@router.get("", response_model=PaginatedResponse[TaskOut])
def list_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    status_filter: Optional[TaskStatus] = Query(None, alias="status"),
    priority: Optional[TaskPriority] = Query(None),
    project_id: Optional[int] = Query(None),
    assigned_to: Optional[int] = Query(None),
    overdue: Optional[bool] = Query(None),
    sort_by: str = Query("due_date", pattern="^(due_date|created_at|priority|status|title)$"),
    sort_order: str = Query("asc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List tasks scoped by user role with pagination, search, filters, and sorting."""
    cache_key = make_cache_key(
        "tasks:list",
        current_user.id,
        current_user.role.value,
        page=page,
        page_size=page_size,
        search=search or "",
        status=status_filter.value if status_filter else "",
        priority=priority.value if priority else "",
        project_id=project_id or "",
        assigned_to=assigned_to or "",
        overdue=overdue if overdue is not None else "",
        sort_by=sort_by,
        sort_order=sort_order,
    )

    def _query():
        stmt = select(Task)

        if current_user.role == UserRole.PROJECT_MANAGER:
            pm_proj_ids = select(Project.id).where(Project.manager_id == current_user.id)
            stmt = stmt.where(Task.project_id.in_(pm_proj_ids))
        elif current_user.role == UserRole.DEVELOPER:
            stmt = stmt.where(Task.assigned_to == current_user.id)

        if search:
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(or_(Task.title.ilike(pattern), Task.description.ilike(pattern)))
        if status_filter is not None:
            stmt = stmt.where(Task.status == status_filter)
        if priority is not None:
            stmt = stmt.where(Task.priority == priority)
        if project_id is not None:
            stmt = stmt.where(Task.project_id == project_id)
        if assigned_to is not None and current_user.role != UserRole.DEVELOPER:
            stmt = stmt.where(Task.assigned_to == assigned_to)
        if overdue is True:
            stmt = stmt.where(
                Task.due_date.is_not(None),
                Task.due_date < date.today(),
                Task.status != TaskStatus.COMPLETED,
            )

        sort_col = getattr(Task, sort_by)
        order_expr = sort_col.asc().nullslast() if sort_order == "asc" else sort_col.desc().nullslast()

        data_stmt = select(Task, func.count().over().label("total_count"))
        if stmt.whereclause is not None:
            data_stmt = data_stmt.where(stmt.whereclause)

        rows = db.execute(
            data_stmt.options(
                joinedload(Task.assignee).load_only(User.id, User.name, User.email, User.role),
                joinedload(Task.creator).load_only(User.id, User.name, User.email, User.role),
                joinedload(Task.project).load_only(Project.id, Project.name),
            )
            .order_by(order_expr, Task.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()

        total = int(rows[0].total_count) if rows else 0
        if not rows and page > 1:
            total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        total_pages = max(1, math.ceil(total / page_size)) if total else 1
        tasks = [row[0] for row in rows]

        return PaginatedResponse[TaskOut](
            items=[serialize_task(t) for t in tasks],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    return get_or_set_cached(cache_key, _query)


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.PROJECT_MANAGER)),
):
    """Create a task in a project (Admin or that project's PM)."""
    project = db.get(Project, payload.project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if current_user.role == UserRole.PROJECT_MANAGER and project.manager_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only create tasks in your assigned projects",
        )

    assignee = _validate_assignee(db, payload.assigned_to)

    task = Task(
        title=payload.title,
        description=payload.description,
        project_id=payload.project_id,
        assigned_to=payload.assigned_to,
        created_by=current_user.id,
        priority=payload.priority,
        status=payload.status,
        start_date=payload.start_date,
        due_date=payload.due_date,
    )
    db.add(task)
    db.flush()

    if assignee and assignee.role == UserRole.DEVELOPER and assignee not in project.developers:
        project.developers.append(assignee)

    record_task_creation(db, task, actor_id=current_user.id)
    db.commit()
    invalidate_read_cache()
    return serialize_task(load_task_or_404(db, task.id))


@router.get("/{task_id}", response_model=TaskOut)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a single task after verifying object-level authorization."""
    task = load_task_or_404(db, task_id)
    ensure_task_access(task, current_user)
    return serialize_task(task)


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a task with role-specific field restrictions and centralized activity logging."""
    task = load_task_or_404(db, task_id)
    ensure_task_access(task, current_user)

    fields_set = payload.model_fields_set

    if current_user.role == UserRole.DEVELOPER:
        restricted_fields = fields_set - {"status"}
        if restricted_fields:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Developers can only update task status",
            )
        if payload.status == TaskStatus.COMPLETED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only a Project Manager or Admin can mark a task as Completed; submit for In Review instead",
            )

    old_status = task.status.value
    old_assigned_to = task.assigned_to

    new_start = payload.start_date if "start_date" in fields_set else task.start_date
    new_due = payload.due_date if "due_date" in fields_set else task.due_date
    if new_start and new_due and new_due < new_start:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="due_date must be on or after start_date",
        )

    if "title" in fields_set and payload.title is not None:
        task.title = payload.title.strip()
    if "description" in fields_set:
        task.description = payload.description
    if "priority" in fields_set and payload.priority is not None:
        task.priority = payload.priority
    if "start_date" in fields_set:
        task.start_date = payload.start_date
    if "due_date" in fields_set:
        task.due_date = payload.due_date
    if "status" in fields_set and payload.status is not None:
        task.status = payload.status
    if "assigned_to" in fields_set:
        assignee = _validate_assignee(db, payload.assigned_to)
        task.assigned_to = payload.assigned_to
        if assignee and assignee.role == UserRole.DEVELOPER and task.project and assignee not in task.project.developers:
            task.project.developers.append(assignee)

    db.add(task)
    record_task_changes(
        db,
        task=task,
        actor_id=current_user.id,
        old_status=old_status,
        new_status=task.status.value,
        old_assigned_to=old_assigned_to,
        new_assigned_to=task.assigned_to,
    )
    db.commit()
    invalidate_read_cache()
    return serialize_task(load_task_or_404(db, task.id))


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.PROJECT_MANAGER)),
):
    """Delete a task (Admin or owning Project Manager)."""
    task = load_task_or_404(db, task_id)
    ensure_task_access(task, current_user)
    db.execute(delete(Task).where(Task.id == task_id))
    db.commit()
    invalidate_read_cache()
