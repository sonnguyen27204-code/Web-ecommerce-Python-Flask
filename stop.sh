#!/bin/bash
# Dừng cả backend và frontend
ROOT="$(cd "$(dirname "$0")" && pwd)"

lsof -ti:5001 2>/dev/null | xargs kill -9 2>/dev/null && echo "Backend  stopped"
lsof -ti:3000 2>/dev/null | xargs kill -9 2>/dev/null && echo "Frontend stopped"

PID_DIR="$ROOT/.run-logs"
[ -f "$PID_DIR/backend.pid"  ] && kill -9 "$(cat "$PID_DIR/backend.pid")"  2>/dev/null
[ -f "$PID_DIR/frontend.pid" ] && kill -9 "$(cat "$PID_DIR/frontend.pid")" 2>/dev/null
rm -f "$PID_DIR/backend.pid" "$PID_DIR/frontend.pid"

echo "Done."
