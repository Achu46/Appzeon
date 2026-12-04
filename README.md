# Appzeon — Project & Team Management Platform

A full-stack, role-based Project & Team Management Platform built as a monorepo (`/backend` and `/frontend`).

## Tech Stack
- **Backend:** Python, FastAPI, SQLAlchemy 2.x, Alembic, Pydantic v2, PostgreSQL (`psycopg2-binary`), JWT (`python-jose`), `bcrypt`
- **Frontend:** Next.js (App Router, JavaScript), React, Tailwind CSS, Recharts, `axios`
- **Tests:** `pytest` + `httpx` (`TestClient`)
- **Deployment Target:** Railway (`DATABASE_URL`, `PORT`, `CORS_ORIGINS`, `JWT_SECRET_KEY`, `NEXT_PUBLIC_API_URL`)

---

## Prerequisites
- Python 3.11+
- Node.js 18+ and npm
- PostgreSQL 14+ (or SQLite for local quick-start/testing)
- Bash (Linux/macOS/WSL/Git Bash) for `start.sh` and `stop.sh`

---

## Setup Instructions

### 1. Backend Setup
```bash
cd backend
python -m venv .venv
# Linux/macOS:
source .venv/bin/activate
# Windows PowerShell:
# .\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env with your DATABASE_URL and JWT_SECRET_KEY
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env.local
# Edit frontend/.env.local if backend runs on a non-default URL
```

### 3. Database Migrations & Seed Data
```bash
cd backend
python -m alembic upgrade head
python -m app.seed
```

---

## Ports & URLs
- **Frontend UI:** `http://localhost:3000`
- **Backend API:** `http://localhost:8000`
- **Swagger / OpenAPI Docs:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/health`

---

## Running & Stopping

### Start Both Services
From the repository root:
```bash
chmod +x start.sh stop.sh
./start.sh
```
`start.sh` verifies `.env`, `backend/.venv`, and `frontend/node_modules`, runs Alembic migrations, seeds initial data idempotently, starts the FastAPI backend and Next.js frontend in the background, writes PID files to `.pids/backend.pid` and `.pids/frontend.pid`, and stays running until interrupted.

### Stop Services
```bash
./stop.sh
```
`stop.sh` gracefully terminates only the processes (and their child processes) recorded in `.pids/backend.pid` and `.pids/frontend.pid`, then removes the PID files.

---

## Running Tests
```bash
cd backend
python -m pytest -v
```
Tests run against an isolated temporary SQLite database per test case and verify registration (Developer-only), login/wrong-password handling, RBAC (`require_roles`), project CRUD, task CRUD & assignment, centralized activity logging, input validation (`422`), object-level isolation (`403` when accessing another user's task), comments, and dashboard DB aggregations.

---

## Demo Credentials (Created by `python -m app.seed`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@appzeon.com` | `Admin123!` |
| **Project Manager** | `pm@appzeon.com` | `Manager123!` |
| **Developer 1** | `dev1@appzeon.com` | `Dev123!` |
| **Developer 2** | `dev2@appzeon.com` | `Dev123!` |

---

## Database Schema

- **`users`**: `(id PK, name, email UNIQUE, password_hash, role ENUM('Admin','Project Manager','Developer'), is_active, avatar_url, created_at)`
- **`projects`**: `(id PK, name, description, status ENUM('Planned','Active','On Hold','Completed'), start_date, end_date, manager_id FK->users.id, created_at, updated_at)`
- **`project_developers`**: `(project_id PK FK->projects.id, user_id PK FK->users.id)` — many-to-many assignment of developers to projects
- **`tasks`**: `(id PK, title, description, project_id FK->projects.id, assigned_to FK->users.id, created_by FK->users.id, priority ENUM('Low','Medium','High','Critical'), status ENUM('Pending','In Progress','In Review','Completed'), start_date, due_date, created_at, updated_at)`
- **`comments`**: `(id PK, task_id FK->tasks.id, user_id FK->users.id, content, created_at)`
- **`activity_logs`**: `(id PK, task_id FK->tasks.id, user_id FK->users.id, action, old_value, new_value, created_at)`

---

## Database Index Explanations

| Index | Table(s) & Column(s) | Purpose |
| :--- | :--- | :--- |
| `ix_users_email` | `users(email)` (unique) | Speeds up `O(log n)` login lookups by email and enforces uniqueness at the database level during registration and user creation. |
| `ix_users_role` | `users(role)` | Optimizes Admin user role filtering (`/api/users?role=...`) and active Developer/Project Manager dropdown queries. |
| `ix_projects_manager_id` | `projects(manager_id)` | Accelerates Project Manager project lists and PM dashboard scoping (`WHERE manager_id = :user_id`). |
| `ix_projects_status` | `projects(status)` | Speeds up project status filtering (`Planned`, `Active`, `On Hold`, `Completed`) on `/api/projects`. |
| `ix_projects_created_at` | `projects(created_at)` | Optimizes the default newest-first ordering (`ORDER BY created_at DESC`) on paginated project lists. |
| `ix_project_developers_user_id` | `project_developers(user_id)` | Complements the `(project_id, user_id)` composite PK so Developer project-membership lookups (`WHERE user_id = :user_id`) use an index instead of scanning. |
| `ix_tasks_assigned_to` | `tasks(assigned_to)` | Accelerates Developer task lists, personal dashboard aggregations, and object-level task ownership queries (`WHERE assigned_to = :user_id`). |
| `ix_tasks_project_id` | `tasks(project_id)` | Optimizes filtering tasks by project, Project Manager dashboard joins (`JOIN projects ON tasks.project_id = projects.id`), and project task counts. |
| `ix_tasks_status` | `tasks(status)` | Speeds up status filtering (`Pending`, `In Progress`, `In Review`, `Completed`) and status distribution aggregations across dashboards. |
| `ix_tasks_priority` | `tasks(priority)` | Optimizes task priority filtering (`Low`, `Medium`, `High`, `Critical`) and priority breakdown aggregations. |
| `ix_tasks_project_status` | `tasks(project_id, status)` | Composite index accelerating per-project completion progress (`GROUP BY project_id` with `status = 'Completed'`) and project-scoped status filters. |
| `ix_tasks_due_date` | `tasks(due_date)` | Optimizes sorting task lists by `due_date` and evaluating overdue task queries (`due_date < CURRENT_DATE AND status != 'Completed'`). |
| `ix_comments_task_id` | `comments(task_id)` | Speeds up loading chronological comment threads on the task details page (`/api/tasks/{id}/comments`). |
| `ix_activity_logs_task_id` | `activity_logs(task_id)` | Enables fast retrieval of a task's chronological audit timeline on the task details page without scanning the entire audit table. |

---

## Railway Deployment Notes
1. **Backend Service (`/backend`)**:
   - Set `DATABASE_URL` (Railway PostgreSQL plugin provides this automatically; `postgres://` is normalized to `postgresql://`), `JWT_SECRET_KEY`, and `CORS_ORIGINS` (your frontend Railway URL).
   - Start command: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
2. **Frontend Service (`/frontend`)**:
   - Set `NEXT_PUBLIC_API_URL` to your deployed backend HTTPS URL.
   - Build command: `npm run build`
   - Start command: `npm run start -- -p $PORT`
