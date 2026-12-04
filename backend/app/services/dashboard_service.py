from datetime import date
from sqlalchemy import String, case, cast, func, or_, select
from sqlalchemy.orm import Session
from app.models import (
    ActivityLog,
    Project,
    Task,
    TaskPriority,
    TaskStatus,
    User,
    UserRole,
    project_developers,
)
from app.schemas import (
    ChartPoint,
    DashboardActivityItem,
    DashboardSummary,
    DashboardTaskItem,
    TrendPoint,
)


def _build_task_scope_filter(current_user: User):
    """Return SQLAlchemy filter expression scoping tasks to the user's role."""
    if current_user.role == UserRole.ADMIN:
        return None
    if current_user.role == UserRole.PROJECT_MANAGER:
        pm_project_ids = select(Project.id).where(Project.manager_id == current_user.id)
        return Task.project_id.in_(pm_project_ids)
    return Task.assigned_to == current_user.id


def _project_count_subquery(current_user: User):
    if current_user.role == UserRole.ADMIN:
        return select(func.count(Project.id)).scalar_subquery()
    if current_user.role == UserRole.PROJECT_MANAGER:
        return (
            select(func.count(Project.id))
            .where(Project.manager_id == current_user.id)
            .scalar_subquery()
        )
    dev_project_ids = select(project_developers.c.project_id).where(
        project_developers.c.user_id == current_user.id
    )
    task_project_ids = select(Task.project_id).where(Task.assigned_to == current_user.id)
    return (
        select(func.count(Project.id))
        .where(or_(Project.id.in_(dev_project_ids), Project.id.in_(task_project_ids)))
        .scalar_subquery()
    )


def get_dashboard_summary(db: Session, current_user: User) -> DashboardSummary:
    """Compute role-scoped dashboard KPIs, charts, upcoming tasks, and activity via SQL."""
    today = date.today()
    scope_filter = _build_task_scope_filter(current_user)

    # 1. Single SQL aggregate query for all KPIs, status chart, and priority chart
    agg_stmt = select(
        _project_count_subquery(current_user).label("total_projects"),
        func.count(Task.id).label("total_tasks"),
        func.coalesce(
            func.sum(case((Task.status == TaskStatus.PENDING, 1), else_=0)), 0
        ).label("pending_tasks"),
        func.coalesce(
            func.sum(case((Task.status == TaskStatus.IN_PROGRESS, 1), else_=0)), 0
        ).label("in_progress_tasks"),
        func.coalesce(
            func.sum(case((Task.status == TaskStatus.IN_REVIEW, 1), else_=0)), 0
        ).label("in_review_tasks"),
        func.coalesce(
            func.sum(case((Task.status == TaskStatus.COMPLETED, 1), else_=0)), 0
        ).label("completed_tasks"),
        func.coalesce(
            func.sum(
                case(
                    (
                        (Task.due_date.is_not(None))
                        & (Task.due_date < today)
                        & (Task.status != TaskStatus.COMPLETED),
                        1,
                    ),
                    else_=0,
                )
            ),
            0,
        ).label("overdue_tasks"),
        func.coalesce(
            func.sum(case((Task.priority == TaskPriority.LOW, 1), else_=0)), 0
        ).label("prio_low"),
        func.coalesce(
            func.sum(case((Task.priority == TaskPriority.MEDIUM, 1), else_=0)), 0
        ).label("prio_medium"),
        func.coalesce(
            func.sum(case((Task.priority == TaskPriority.HIGH, 1), else_=0)), 0
        ).label("prio_high"),
        func.coalesce(
            func.sum(case((Task.priority == TaskPriority.CRITICAL, 1), else_=0)), 0
        ).label("prio_critical"),
    )
    if scope_filter is not None:
        agg_stmt = agg_stmt.where(scope_filter)

    row = db.execute(agg_stmt).one()
    total_tasks = int(row.total_tasks or 0)
    pending_tasks = int(row.pending_tasks or 0)
    in_progress_tasks = int(row.in_progress_tasks or 0)
    in_review_tasks = int(row.in_review_tasks or 0)
    completed_tasks = int(row.completed_tasks or 0)
    overdue_tasks = int(row.overdue_tasks or 0)
    completion_percentage = (
        round((completed_tasks / total_tasks) * 100.0, 1) if total_tasks > 0 else 0.0
    )

    status_chart = [
        ChartPoint(name=TaskStatus.PENDING.value, value=pending_tasks),
        ChartPoint(name=TaskStatus.IN_PROGRESS.value, value=in_progress_tasks),
        ChartPoint(name=TaskStatus.IN_REVIEW.value, value=in_review_tasks),
        ChartPoint(name=TaskStatus.COMPLETED.value, value=completed_tasks),
    ]

    priority_chart = [
        ChartPoint(name=TaskPriority.LOW.value, value=int(row.prio_low or 0)),
        ChartPoint(name=TaskPriority.MEDIUM.value, value=int(row.prio_medium or 0)),
        ChartPoint(name=TaskPriority.HIGH.value, value=int(row.prio_high or 0)),
        ChartPoint(name=TaskPriority.CRITICAL.value, value=int(row.prio_critical or 0)),
    ]

    # 2. Project breakdown via SQL GROUP BY
    proj_stmt = (
        select(Project.name, func.count(Task.id).label("task_count"))
        .join(Task, Task.project_id == Project.id)
        .group_by(Project.id, Project.name)
        .order_by(func.count(Task.id).desc())
        .limit(8)
    )
    if scope_filter is not None:
        proj_stmt = proj_stmt.where(scope_filter)
    project_tasks_chart = [
        ChartPoint(name=name, value=int(cnt)) for name, cnt in db.execute(proj_stmt).all()
    ]

    # 3. Monthly completion trend via SQL GROUP BY (portable YYYY-MM extraction)
    month_expr = func.substr(
        cast(func.coalesce(Task.due_date, func.date(Task.created_at)), String), 1, 7
    )
    trend_stmt = (
        select(
            month_expr.label("month_label"),
            func.coalesce(
                func.sum(case((Task.status == TaskStatus.COMPLETED, 1), else_=0)), 0
            ).label("completed"),
            func.count(Task.id).label("total"),
        )
        .group_by(month_expr)
        .order_by(month_expr.asc())
        .limit(12)
    )
    if scope_filter is not None:
        trend_stmt = trend_stmt.where(scope_filter)
    trend_chart = [
        TrendPoint(
            label=str(m_label or "Unscheduled"),
            completed=int(comp or 0),
            total=int(tot or 0),
        )
        for m_label, comp, tot in db.execute(trend_stmt).all()
    ]

    # 4. Top 6 upcoming / overdue non-completed tasks (projected columns only)
    upcoming_stmt = (
        select(
            Task.id,
            Task.title,
            Task.project_id,
            Project.name.label("project_name"),
            Task.priority,
            Task.status,
            Task.due_date,
        )
        .join(Project, Project.id == Task.project_id)
        .where(Task.status != TaskStatus.COMPLETED)
        .order_by(Task.due_date.asc().nullslast(), Task.id.desc())
        .limit(6)
    )
    if scope_filter is not None:
        upcoming_stmt = upcoming_stmt.where(scope_filter)

    upcoming_tasks = [
        DashboardTaskItem(
            id=r.id,
            title=r.title,
            project_id=r.project_id,
            project_name=r.project_name,
            priority=r.priority,
            status=r.status,
            due_date=r.due_date,
            is_overdue=bool(r.due_date is not None and r.due_date < today),
        )
        for r in db.execute(upcoming_stmt).all()
    ]

    # 5. Top 6 recent activity logs scoped to user's visible tasks
    act_stmt = (
        select(
            ActivityLog.id,
            ActivityLog.task_id,
            Task.title.label("task_title"),
            ActivityLog.action,
            ActivityLog.old_value,
            ActivityLog.new_value,
            User.name.label("actor_name"),
            ActivityLog.created_at,
        )
        .join(Task, Task.id == ActivityLog.task_id)
        .outerjoin(User, User.id == ActivityLog.user_id)
        .order_by(ActivityLog.created_at.desc(), ActivityLog.id.desc())
        .limit(6)
    )
    if scope_filter is not None:
        act_stmt = act_stmt.where(scope_filter)

    recent_activity = [
        DashboardActivityItem(
            id=r.id,
            task_id=r.task_id,
            task_title=r.task_title,
            action=r.action,
            old_value=r.old_value,
            new_value=r.new_value,
            actor_name=r.actor_name,
            created_at=r.created_at,
        )
        for r in db.execute(act_stmt).all()
    ]

    return DashboardSummary(
        total_projects=int(row.total_projects or 0),
        total_tasks=total_tasks,
        pending_tasks=pending_tasks,
        in_progress_tasks=in_progress_tasks,
        in_review_tasks=in_review_tasks,
        completed_tasks=completed_tasks,
        overdue_tasks=overdue_tasks,
        completion_percentage=completion_percentage,
        status_chart=status_chart,
        priority_chart=priority_chart,
        project_tasks_chart=project_tasks_chart,
        trend_chart=trend_chart,
        upcoming_tasks=upcoming_tasks,
        recent_activity=recent_activity,
    )
