from datetime import date, timedelta
from sqlalchemy import func, select
from app.database import SessionLocal
from app.models import (
    Comment,
    Project,
    ProjectStatus,
    Task,
    TaskPriority,
    TaskStatus,
    User,
    UserRole,
)
from app.security import hash_password
from app.services.activity_service import record_task_changes, record_task_creation


def seed_database() -> None:
    """Populate initial demo users, projects, tasks, comments, and activity logs idempotently."""
    db = SessionLocal()
    try:
        admin = db.scalar(select(User).where(User.email == "admin@appzeon.com"))
        pm = db.scalar(select(User).where(User.email == "pm@appzeon.com"))
        dev1 = db.scalar(select(User).where(User.email == "dev1@appzeon.com"))
        dev2 = db.scalar(select(User).where(User.email == "dev2@appzeon.com"))

        if not admin:
            admin = User(
                name="Alice Admin",
                email="admin@appzeon.com",
                password_hash=hash_password("Admin123!"),
                role=UserRole.ADMIN,
                is_active=True,
            )
            db.add(admin)

        if not pm:
            pm = User(
                name="Marcus Manager",
                email="pm@appzeon.com",
                password_hash=hash_password("Manager123!"),
                role=UserRole.PROJECT_MANAGER,
                is_active=True,
            )
            db.add(pm)

        if not dev1:
            dev1 = User(
                name="Diana Developer",
                email="dev1@appzeon.com",
                password_hash=hash_password("Dev123!"),
                role=UserRole.DEVELOPER,
                is_active=True,
            )
            db.add(dev1)

        if not dev2:
            dev2 = User(
                name="Liam Developer",
                email="dev2@appzeon.com",
                password_hash=hash_password("Dev123!"),
                role=UserRole.DEVELOPER,
                is_active=True,
            )
            db.add(dev2)

        db.flush()

        existing_projects = db.scalar(select(func.count(Project.id))) or 0
        if existing_projects > 0:
            db.commit()
            print("Seed data already present. Skipping.")
            return

        today = date.today()
        proj1 = Project(
            name="Customer Portal Revamp",
            description="Modernize customer onboarding, billing dashboard, and role-based access controls.",
            status=ProjectStatus.ACTIVE,
            start_date=today - timedelta(days=15),
            end_date=today + timedelta(days=30),
            manager_id=pm.id,
            developers=[dev1, dev2],
        )
        proj2 = Project(
            name="Analytics & Reporting Engine",
            description="Build real-time KPI aggregations, CSV exports, and scheduled weekly executive summaries.",
            status=ProjectStatus.PLANNED,
            start_date=today - timedelta(days=3),
            end_date=today + timedelta(days=45),
            manager_id=pm.id,
            developers=[dev1],
        )
        db.add_all([proj1, proj2])
        db.flush()

        sample_tasks = [
            Task(
                title="Implement JWT Refresh & Session Timeout",
                description="Verify access token expiry handling, 401 auto-logout in axios interceptor, and clean redirect to login.",
                project_id=proj1.id,
                assigned_to=dev1.id,
                created_by=pm.id,
                priority=TaskPriority.CRITICAL,
                status=TaskStatus.PENDING,
                start_date=today,
                due_date=today + timedelta(days=2),
            ),
            Task(
                title="Fix Overdue Invoice Sync Job",
                description="Investigate failed webhook retries in staging and add structured error logging for timeout errors.",
                project_id=proj1.id,
                assigned_to=dev2.id,
                created_by=pm.id,
                priority=TaskPriority.HIGH,
                status=TaskStatus.IN_PROGRESS,
                start_date=today - timedelta(days=5),
                due_date=today - timedelta(days=1),  # Overdue sample task
            ),
            Task(
                title="Build Responsive Dashboard Charts",
                description="Configure theme-aware Recharts status donut, priority bar, and monthly completion trend charts.",
                project_id=proj1.id,
                assigned_to=dev1.id,
                created_by=pm.id,
                priority=TaskPriority.MEDIUM,
                status=TaskStatus.IN_REVIEW,
                start_date=today - timedelta(days=4),
                due_date=today + timedelta(days=5),
            ),
            Task(
                title="Add PostgreSQL Composite Indexes",
                description="Verify query plans for tasks(project_id, status) and tasks(due_date) under filtered list pagination.",
                project_id=proj2.id,
                assigned_to=dev2.id,
                created_by=pm.id,
                priority=TaskPriority.LOW,
                status=TaskStatus.PENDING,
                start_date=today,
                due_date=today + timedelta(days=10),
            ),
            Task(
                title="Audit Role-Based Access Permissions",
                description="Confirm developers receive 403 when accessing unassigned task IDs or Admin user management endpoints.",
                project_id=proj2.id,
                assigned_to=dev1.id,
                created_by=pm.id,
                priority=TaskPriority.HIGH,
                status=TaskStatus.COMPLETED,
                start_date=today - timedelta(days=10),
                due_date=today - timedelta(days=3),
            ),
        ]

        for task in sample_tasks:
            db.add(task)
            db.flush()
            record_task_creation(db, task, actor_id=pm.id)

        # Record realistic workflow history on In Review and Completed tasks
        record_task_changes(
            db,
            task=sample_tasks[2],
            actor_id=dev1.id,
            old_status=TaskStatus.PENDING.value,
            new_status=TaskStatus.IN_REVIEW.value,
            old_assigned_to=dev1.id,
            new_assigned_to=dev1.id,
        )
        record_task_changes(
            db,
            task=sample_tasks[4],
            actor_id=dev1.id,
            old_status=TaskStatus.PENDING.value,
            new_status=TaskStatus.IN_REVIEW.value,
            old_assigned_to=dev1.id,
            new_assigned_to=dev1.id,
        )
        record_task_changes(
            db,
            task=sample_tasks[4],
            actor_id=pm.id,
            old_status=TaskStatus.IN_REVIEW.value,
            new_status=TaskStatus.COMPLETED.value,
            old_assigned_to=dev1.id,
            new_assigned_to=dev1.id,
        )

        db.add_all(
            [
                Comment(
                    task_id=sample_tasks[2].id,
                    user_id=dev1.id,
                    content="Completed local verification and pushed unit tests; ready for Project Manager review.",
                ),
                Comment(
                    task_id=sample_tasks[1].id,
                    user_id=dev2.id,
                    content="Investigating retry backoff timing on staging.",
                ),
            ]
        )

        db.commit()
        print("Seeded demo users, projects, tasks, comments, and activity logs.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
