from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.cache import get_or_set_cached, make_cache_key
from app.database import get_db
from app.dependencies import require_roles
from app.models import User, UserRole
from app.schemas import DashboardSummary
from app.services.dashboard_service import get_dashboard_summary

router = APIRouter(prefix="/api/dashboards", tags=["Dashboards"])


@router.get("/admin", response_model=DashboardSummary)
def admin_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Global platform metrics and charts for Admins."""
    key = make_cache_key("dash:admin", current_user.id, current_user.role.value)
    return get_or_set_cached(key, lambda: get_dashboard_summary(db, current_user))


@router.get("/pm", response_model=DashboardSummary)
def pm_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.PROJECT_MANAGER)),
):
    """Project-scoped metrics and charts for Project Managers."""
    key = make_cache_key("dash:pm", current_user.id, current_user.role.value)
    return get_or_set_cached(key, lambda: get_dashboard_summary(db, current_user))


@router.get("/developer", response_model=DashboardSummary)
def developer_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.DEVELOPER)),
):
    """Personal metrics and charts for Developers."""
    key = make_cache_key("dash:dev", current_user.id, current_user.role.value)
    return get_or_set_cached(key, lambda: get_dashboard_summary(db, current_user))
