import math
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session, load_only
from app.cache import get_or_set_cached, invalidate_read_cache, make_cache_key
from app.database import get_db
from app.dependencies import invalidate_user_cache, require_roles
from app.models import User, UserRole
from app.schemas import PaginatedResponse, UserBrief, UserCreate, UserOut, UserUpdate
from app.security import hash_password

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("/developers", response_model=List[UserBrief])
def list_developers(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN, UserRole.PROJECT_MANAGER)),
):
    """List active developers for project and task assignment dropdowns."""
    key = make_cache_key("users:devs", 0, "shared")
    return get_or_set_cached(
        key,
        lambda: [
            UserBrief.model_validate(u)
            for u in db.scalars(
                select(User)
                .options(load_only(User.id, User.name, User.email, User.role, User.avatar_url))
                .where(User.role == UserRole.DEVELOPER, User.is_active.is_(True))
                .order_by(User.name.asc())
                .limit(200)
            ).all()
        ],
    )


@router.get("/managers", response_model=List[UserBrief])
def list_managers(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    """List active Project Managers for project assignment."""
    key = make_cache_key("users:mgrs", 0, "shared")
    return get_or_set_cached(
        key,
        lambda: [
            UserBrief.model_validate(u)
            for u in db.scalars(
                select(User)
                .options(load_only(User.id, User.name, User.email, User.role, User.avatar_url))
                .where(User.role == UserRole.PROJECT_MANAGER, User.is_active.is_(True))
                .order_by(User.name.asc())
                .limit(200)
            ).all()
        ],
    )


@router.get("", response_model=PaginatedResponse[UserOut])
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    role: Optional[UserRole] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Admin-only paginated user list with search and filters."""
    cache_key = make_cache_key(
        "users:list",
        0,
        "Admin",
        page=page,
        page_size=page_size,
        search=search or "",
        role=role.value if role else "",
        is_active=is_active if is_active is not None else "",
    )

    def _query():
        stmt = select(User)
        if search:
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(or_(User.name.ilike(pattern), User.email.ilike(pattern)))
        if role is not None:
            stmt = stmt.where(User.role == role)
        if is_active is not None:
            stmt = stmt.where(User.is_active == is_active)

        data_stmt = select(User, func.count().over().label("total_count"))
        if stmt.whereclause is not None:
            data_stmt = data_stmt.where(stmt.whereclause)

        rows = db.execute(
            data_stmt.options(
                load_only(
                    User.id,
                    User.name,
                    User.email,
                    User.role,
                    User.is_active,
                    User.avatar_url,
                    User.created_at,
                )
            )
            .order_by(User.created_at.desc(), User.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()

        total = int(rows[0].total_count) if rows else 0
        if not rows and page > 1:
            total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        total_pages = max(1, math.ceil(total / page_size)) if total else 1
        users = [row[0] for row in rows]
        return PaginatedResponse[UserOut](
            items=[UserOut.model_validate(u) for u in users],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    return get_or_set_cached(cache_key, _query)


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Admin-only user creation supporting any role."""
    normalized_email = payload.email.lower().strip()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already exists",
        )
    user = User(
        name=payload.name,
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_active=payload.is_active,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    invalidate_user_cache(user.id)
    invalidate_read_cache()
    return user


@router.get("/{user_id}", response_model=UserOut)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Admin-only fetch of a single user."""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


@router.patch("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Admin-only update of user details, role, active state, or password."""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if payload.email is not None:
        normalized_email = payload.email.lower().strip()
        conflict = db.scalar(
            select(User).where(User.email == normalized_email, User.id != user_id)
        )
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already exists",
            )
        user.email = normalized_email

    if payload.name is not None:
        user.name = payload.name
    if payload.role is not None:
        if user.id == current_user.id and payload.role != UserRole.ADMIN:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot demote your own admin account",
            )
        user.role = payload.role
    if payload.is_active is not None:
        if user.id == current_user.id and not payload.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot deactivate your own account",
            )
        user.is_active = payload.is_active
    if payload.password is not None:
        user.password_hash = hash_password(payload.password)

    db.add(user)
    db.commit()
    db.refresh(user)
    invalidate_user_cache(user.id)
    invalidate_read_cache()
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Admin-only user deletion."""
    if user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account",
        )
    result = db.execute(delete(User).where(User.id == user_id))
    if result.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    db.commit()
    invalidate_user_cache(user_id)
    invalidate_read_cache()
