#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
PID_DIR="$ROOT_DIR/.pids"
BACKEND_PID_FILE="$PID_DIR/backend.pid"
FRONTEND_PID_FILE="$PID_DIR/frontend.pid"

mkdir -p "$PID_DIR"

# 1. Check environment files
if [ ! -f "$BACKEND_DIR/.env" ]; then
  echo "[ERROR] Missing $BACKEND_DIR/.env. Copy backend/.env.example to backend/.env and configure DATABASE_URL."
  exit 1
fi

if [ ! -f "$FRONTEND_DIR/.env.local" ] && [ ! -f "$FRONTEND_DIR/.env" ]; then
  echo "[WARN] Missing frontend/.env.local or frontend/.env. Defaulting NEXT_PUBLIC_API_URL=http://localhost:8000"
fi

# 2. Check Python virtualenv
if [ -x "$BACKEND_DIR/.venv/bin/python" ]; then
  PYTHON_BIN="$BACKEND_DIR/.venv/bin/python"
elif [ -x "$BACKEND_DIR/.venv/Scripts/python.exe" ]; then
  PYTHON_BIN="$BACKEND_DIR/.venv/Scripts/python.exe"
elif [ -x "$BACKEND_DIR/.venv/Scripts/python" ]; then
  PYTHON_BIN="$BACKEND_DIR/.venv/Scripts/python"
else
  echo "[ERROR] Python virtualenv not found at backend/.venv. Create it and install backend/requirements.txt first."
  exit 1
fi

# 3. Check frontend node_modules
if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  echo "[ERROR] Missing frontend/node_modules. Run 'cd frontend && npm install' first."
  exit 1
fi

# Load backend env vars for PORT if defined
set -a
# shellcheck disable=SC1091
source "$BACKEND_DIR/.env"
set +a

BACKEND_PORT="${PORT:-8000}"
FRONTEND_PORT="${FRONTEND_PORT:-3000}"

# Prevent duplicate starts
if [ -f "$BACKEND_PID_FILE" ] || [ -f "$FRONTEND_PID_FILE" ]; then
  echo "[ERROR] Existing PID files found in $PID_DIR. Run ./stop.sh first."
  exit 1
fi

cleanup() {
  echo ""
  echo "Shutting down services..."
  "$ROOT_DIR/stop.sh" || true
}
trap cleanup INT TERM

# 4. Run database migrations & seed demo data
echo "Running Alembic migrations..."
(cd "$BACKEND_DIR" && "$PYTHON_BIN" -m alembic upgrade head)

echo "Seeding initial data (idempotent)..."
(cd "$BACKEND_DIR" && "$PYTHON_BIN" -m app.seed)

# 5. Start backend in background and record PID
echo "Starting FastAPI backend on port $BACKEND_PORT..."
(cd "$BACKEND_DIR" && exec "$PYTHON_BIN" -m uvicorn app.main:app --host 0.0.0.0 --port "$BACKEND_PORT") > "$PID_DIR/backend.log" 2>&1 &
BACKEND_PID=$!
echo "$BACKEND_PID" > "$BACKEND_PID_FILE"

# 6. Build (if needed) and start frontend in production mode
if [ ! -d "$FRONTEND_DIR/.next" ]; then
  echo "Building Next.js production bundle..."
  (cd "$FRONTEND_DIR" && npm run build)
fi
echo "Starting Next.js frontend (production) on port $FRONTEND_PORT..."
(cd "$FRONTEND_DIR" && exec npm run start -- -p "$FRONTEND_PORT") > "$PID_DIR/frontend.log" 2>&1 &
FRONTEND_PID=$!
echo "$FRONTEND_PID" > "$FRONTEND_PID_FILE"

echo "Services running:"
echo "  Backend  PID=$BACKEND_PID  -> http://localhost:$BACKEND_PORT (Swagger: /docs)"
echo "  Frontend PID=$FRONTEND_PID -> http://localhost:$FRONTEND_PORT"
echo "Logs: $PID_DIR/backend.log and $PID_DIR/frontend.log"
echo "Press Ctrl+C or run ./stop.sh to stop."

wait "$BACKEND_PID" "$FRONTEND_PID"
