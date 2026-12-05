import math
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import case, delete, func, or_, select
from sqlalchemy.orm import Session, joinedload, load_only, selectinload
from app.cache import get_or_set_cached, invalidate_read_cache, make_cache_key
from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models import Project, ProjectStatus, Task, TaskStatus, User, UserRole, project_developers
from app.schemas import PaginatedResponse, ProjectCreate, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/api/projects", tags=["Projects"])


def _load_project_or_404(db: Session, project_id: int) -> Project:
    stmt = (
        select(Project)
        .options(
            joinedload(Project.manager).load_only(User.id, User.name, User.email, User.role, User.avatar_url),
            selectinload(Project.developers).load_only(User.id, User.name, User.email, User.role, User.avatar_url),
        )
        .where(Project.id == project_id)
    )
    project = db.scalars(stmt).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


def ensure_project_access(db: Session, project: Project, current_user: User) -> None:
    """Enforce object-level project access by role."""
    if current_user.role == UserRole.ADMIN:
        return
    if current_user.role == UserRole.PROJECT_MANAGER:
        if project.manager_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access projects assigned to you",
            )
        return
    # Developer: must be in project_developers or have an assigned task in the project
    is_member = any(dev.id == current_user.id for dev in project.developers)
    if not is_member:
        has_task = db.scalar(
            select(Task.id)
            .where(Task.project_id == project.id, Task.assigned_to == current_user.id)
            .limit(1)
        )
        if not has_task:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have access to this project",
            )


def _resolve_manager_and_developers(
    db: Session,
    manager_id: Optional[int],
    developer_ids: Optional[List[int]],
):
    manager = None
    if manager_id is not None:
        manager = db.get(User, manager_id)
        if not manager or not manager.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Selected project manager does not exist or is inactive",
            )
        if manager.role not in (UserRole.PROJECT_MANAGER, UserRole.ADMIN):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Assigned manager must have Project Manager or Admin role",
            )

    developers: Optional[List[User]] = None
    if developer_ids is not None:
        unique_ids = list(dict.fromkeys(developer_ids))
        if unique_ids:
            developers = list(
                db.scalars(
                    select(User).where(User.id.in_(unique_ids), User.is_active.is_(True))
                ).all()
            )
            if len(developers) != len(unique_ids):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="One or more selected developers do not exist or are inactive",
                )
        else:
            developers = []

    return manager, developers


@router.get("", response_model=PaginatedResponse[ProjectOut])
def list_projects(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    status_filter: Optional[ProjectStatus] = Query(None, alias="status"),
    manager_id: Optional[int] = Query(None),
    sort_by: str = Query("created_at", pattern="^(created_at|name|start_date|end_date|status)$"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List projects scoped to user role with pagination, search, filtering, and sorting."""
    cache_key = make_cache_key(
        "projects:list",
        current_user.id,
        current_user.role.value,
        page=page,
        page_size=page_size,
        search=search or "",
        status=status_filter.value if status_filter else "",
        manager_id=manager_id or "",
        sort_by=sort_by,
        sort_order=sort_order,
    )

    def _query():
        stmt = select(Project)

        if current_user.role == UserRole.PROJECT_MANAGER:
            stmt = stmt.where(Project.manager_id == current_user.id)
        elif current_user.role == UserRole.DEVELOPER:
            dev_proj_ids = select(project_developers.c.project_id).where(
                project_developers.c.user_id == current_user.id
            )
            task_proj_ids = select(Task.project_id).where(Task.assigned_to == current_user.id)
            stmt = stmt.where(or_(Project.id.in_(dev_proj_ids), Project.id.in_(task_proj_ids)))

        if search:
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(or_(Project.name.ilike(pattern), Project.description.ilike(pattern)))
        if status_filter is not None:
            stmt = stmt.where(Project.status == status_filter)
        if manager_id is not None and current_user.role == UserRole.ADMIN:
            stmt = stmt.where(Project.manager_id == manager_id)

        sort_col = getattr(Project, sort_by)
        order_expr = sort_col.asc().nullslast() if sort_order == "asc" else sort_col.desc().nullslast()

        data_stmt = select(Project, func.count().over().label("total_count"))
        if stmt.whereclause is not None:
            data_stmt = data_stmt.where(stmt.whereclause)

        rows = db.execute(
            data_stmt.options(
                joinedload(Project.manager).load_only(User.id, User.name, User.email, User.role),
                selectinload(Project.developers).load_only(User.id, User.name, User.email, User.role),
            )
            .order_by(order_expr, Project.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()

        total = int(rows[0].total_count) if rows else 0
        if not rows and page > 1:
            total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        total_pages = max(1, math.ceil(total / page_size)) if total else 1
        projects = [row[0] for row in rows]

        progress_map: dict[int, tuple[int, int]] = {}
        if projects:
            project_ids = [p.id for p in projects]
            prog_rows = db.execute(
                select(
                    Task.project_id,
                    func.count(Task.id).label("total_tasks"),
                    func.coalesce(
                        func.sum(case((Task.status == TaskStatus.COMPLETED, 1), else_=0)), 0
                    ).label("completed_tasks"),
                )
                .where(Task.project_id.in_(project_ids))
                .group_by(Task.project_id)
            ).all()
            progress_map = {
                int(pid): (int(tot or 0), int(comp or 0)) for pid, tot, comp in prog_rows
            }

        items = []
        for p in projects:
            out = ProjectOut.model_validate(p)
            tot, comp = progress_map.get(p.id, (0, 0))
            out.total_tasks = tot
            out.completed_tasks = comp
            items.append(out)

        return PaginatedResponse[ProjectOut](
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    return get_or_set_cached(cache_key, _query)


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Admin-only creation of a new project with optional PM and developers."""
    _, developers = _resolve_manager_and_developers(
        db, payload.manager_id, payload.developer_ids
    )
    project = Project(
        name=payload.name,
        description=payload.description,
        status=payload.status,
        start_date=payload.start_date,
        end_date=payload.end_date,
        manager_id=payload.manager_id,
    )
    if developers:
        project.developers = developers

    db.add(project)
    db.commit()
    invalidate_read_cache()
    return _load_project_or_404(db, project.id)


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve a project after verifying object-level access."""
    project = _load_project_or_404(db, project_id)
    ensure_project_access(db, project, current_user)
    return project


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Admin-only project update."""
    project = _load_project_or_404(db, project_id)

    fields_set = payload.model_fields_set
    manager_id_to_check = payload.manager_id if "manager_id" in fields_set else None
    dev_ids_to_check = payload.developer_ids if "developer_ids" in fields_set else None
    _, developers = _resolve_manager_and_developers(db, manager_id_to_check, dev_ids_to_check)

    new_start = payload.start_date if "start_date" in fields_set else project.start_date
    new_end = payload.end_date if "end_date" in fields_set else project.end_date
    if new_start and new_end and new_end < new_start:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="end_date must be on or after start_date",
        )

    if "name" in fields_set and payload.name is not None:
        project.name = payload.name.strip()
    if "description" in fields_set:
        project.description = payload.description
    if "status" in fields_set and payload.status is not None:
        project.status = payload.status
    if "start_date" in fields_set:
        project.start_date = payload.start_date
    if "end_date" in fields_set:
        project.end_date = payload.end_date
    if "manager_id" in fields_set:
        project.manager_id = payload.manager_id
    if developers is not None:
        project.developers = developers

    db.add(project)
    db.commit()
    invalidate_read_cache()
    return _load_project_or_404(db, project.id)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Admin-only project deletion."""
    result = db.execute(delete(Project).where(Project.id == project_id))
    if result.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    db.commit()
    invalidate_read_cache()
