#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_DIR="$ROOT_DIR/.pids"
BACKEND_PID_FILE="$PID_DIR/backend.pid"
FRONTEND_PID_FILE="$PID_DIR/frontend.pid"

kill_tree_gracefully() {
  local pid="$1"
  local label="$2"

  if [ -z "$pid" ]; then
    return 0
  fi

  # Recursively stop child processes first (POSIX pgrep when available)
  if command -v pgrep >/dev/null 2>&1; then
    local children
    children="$(pgrep -P "$pid" 2>/dev/null || true)"
    for child in $children; do
      kill_tree_gracefully "$child" "$label child"
    done
  fi

  if kill -0 "$pid" 2>/dev/null; then
    echo "Stopping $label (PID $pid)..."
    kill -TERM "$pid" 2>/dev/null || true

    local waited=0
    while kill -0 "$pid" 2>/dev/null && [ "$waited" -lt 10 ]; do
      sleep 0.5
      waited=$((waited + 1))
    done

    if kill -0 "$pid" 2>/dev/null; then
      # On Windows Git Bash, taskkill /T cleans remaining child processes if SIGTERM didn't
      if command -v taskkill.exe >/dev/null 2>&1; then
        taskkill.exe //PID "$pid" //T //F >/dev/null 2>&1 || true
      else
        kill -KILL "$pid" 2>/dev/null || true
      fi
    fi
  else
    echo "$label (PID $pid) is not running."
  fi
}

stop_from_pid_file() {
  local pid_file="$1"
  local label="$2"

  if [ -f "$pid_file" ]; then
    local pid
    pid="$(tr -d '[:space:]' < "$pid_file")"
    if [[ "$pid" =~ ^[0-9]+$ ]]; then
      kill_tree_gracefully "$pid" "$label"
    fi
    rm -f "$pid_file"
  fi
}

stop_from_pid_file "$FRONTEND_PID_FILE" "Frontend"
stop_from_pid_file "$BACKEND_PID_FILE" "Backend"

echo "All tracked processes stopped and PID files removed."
