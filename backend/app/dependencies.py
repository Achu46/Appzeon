import threading
import time
from types import SimpleNamespace
from typing import Callable, Dict, Tuple
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, UserRole
from app.security import decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# Short-lived in-memory auth cache to avoid redundant DB round-trips per request.
_USER_CACHE_TTL_SECONDS = 30.0
_user_cache: Dict[int, Tuple[float, SimpleNamespace]] = {}
_user_cache_lock = threading.Lock()


def invalidate_user_cache(user_id: int | None = None) -> None:
    """Clear cached auth snapshot for one user or all users."""
    with _user_cache_lock:
        if user_id is None:
            _user_cache.clear()
        else:
            _user_cache.pop(user_id, None)


def _snapshot_user(user: User) -> SimpleNamespace:
    return SimpleNamespace(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        is_active=user.is_active,
        avatar_url=user.avatar_url,
        created_at=user.created_at,
    )


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Resolve and authenticate the current user from a Bearer JWT token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_access_token(token)
    if payload is None:
        raise credentials_exception

    sub = payload.get("sub")
    if sub is None:
        raise credentials_exception

    try:
        user_id = int(sub)
    except (TypeError, ValueError):
        raise credentials_exception

    now = time.monotonic()
    with _user_cache_lock:
        cached = _user_cache.get(user_id)
        if cached and cached[0] > now:
            snap = cached[1]
            if not snap.is_active:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Inactive user account",
                )
            return snap  # type: ignore[return-value]

    user = db.get(User, user_id)
    if user is None:
        raise credentials_exception

    snap = _snapshot_user(user)
    with _user_cache_lock:
        _user_cache[user_id] = (now + _USER_CACHE_TTL_SECONDS, snap)

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user account",
        )
    return snap  # type: ignore[return-value]


def require_roles(*allowed_roles: UserRole) -> Callable[[User], User]:
    """Reusable RBAC dependency factory enforcing that current user holds one of allowed_roles."""

    def _role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions for this action",
            )
        return current_user

    return _role_checker
