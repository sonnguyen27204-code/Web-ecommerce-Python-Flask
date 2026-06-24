#!/bin/bash
# Khởi động cả backend (port 5001) và frontend (port 3000)
# Tự cài Node nếu chưa có. Mở browser khi cả 2 sẵn sàng.

ROOT="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$ROOT/.run-logs"
mkdir -p "$LOG_DIR"

echo "================================================"
echo "  TechStore — Start Backend + Frontend"
echo "================================================"

# Load shell profile để có npm/node
for f in "$HOME/.zshrc" "$HOME/.bash_profile" "$HOME/.bashrc" "$HOME/.zprofile"; do
  [ -f "$f" ] && { # shellcheck disable=SC1090
    source "$f" 2>/dev/null || true
  }
done

# Thử các đường dẫn thường gặp của node
for p in /opt/homebrew/bin /usr/local/bin /opt/local/bin "$HOME/.nvm/versions/node"/*/bin; do
  [ -d "$p" ] && export PATH="$p:$PATH"
done

# Kill process cũ
lsof -ti:5001 2>/dev/null | xargs kill -9 2>/dev/null
lsof -ti:3000 2>/dev/null | xargs kill -9 2>/dev/null
sleep 1

# ====== Tìm / cài Node ======
install_node() {
  echo "⚠️  Chưa có node/npm. Đang tải Node LTS cho macOS ..."
  local ARCH
  ARCH="$(uname -m)"
  local TARBALL
  if [ "$ARCH" = "arm64" ]; then
    TARBALL="node-v20.19.5-darwin-arm64.tar.gz"
  else
    TARBALL="node-v20.19.5-darwin-x64.tar.gz"
  fi
  local URL="https://nodejs.org/dist/v20.19.5/$TARBALL"
  local TMP="/tmp/node-install"
  rm -rf "$TMP" && mkdir -p "$TMP"
  if ! curl -fsSL "$URL" -o "$TMP/$TARBALL"; then
    echo "❌ Tải Node thất bại. Kiểm tra mạng rồi chạy lại."
    return 1
  fi
  tar -xzf "$TMP/$TARBALL" -C "$TMP"
  local EXTRACTED
  EXTRACTED="$(find "$TMP" -maxdepth 1 -type d -name 'node-v*' | head -1)"
  mkdir -p "$HOME/.local/node"
  rm -rf "$HOME/.local/node"/*
  cp -R "$EXTRACTED/"* "$HOME/.local/node/"
  rm -rf "$TMP"
  export PATH="$HOME/.local/node/bin:$PATH"
  echo "✅ Đã cài Node vào $HOME/.local/node"
}

NPM=""
for n in npm npx node; do
  if command -v "$n" >/dev/null 2>&1; then
    NPM="$(command -v $n)"
    break
  fi
done
if [ -z "$NPM" ]; then
  install_node || exit 1
  NPM="$(command -v npm || echo "$HOME/.local/node/bin/npm")"
fi

# Thêm npm vào PATH cho subshell
case ":$PATH:" in
  *":$(dirname "$NPM"):"*) ;;
  *) export PATH="$(dirname "$NPM"):$PATH" ;;
esac

# ====== Tìm python có flask ======
PYTHON=""
for cand in \
  "$ROOT/backend/venv/bin/python" \
  "$ROOT/backend/.venv/bin/python"; do
  [ -x "$cand" ] && PYTHON="$cand" && break
done
if [ -z "$PYTHON" ]; then
  for p in python3 python; do
    if command -v "$p" >/dev/null 2>&1 && "$p" -c "import flask" 2>/dev/null; then
      PYTHON="$(command -v "$p")"
      break
    fi
  done
fi
if [ -z "$PYTHON" ]; then
  echo "❌ Không tìm thấy Python có Flask."
  echo "   Cài:  cd backend && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt"
  exit 1
fi
echo "[1/2] Using python: $PYTHON"
"$PYTHON" -c "import flask, pymongo; print('       flask', flask.__version__, 'pymongo ok')" 2>&1 | grep -v DeprecationWarning

echo "       Using npm:  $NPM"
echo "       $(npm --version)"

# ====== Backend ======
echo "[1/2] Starting backend on :5001 ..."
( cd "$ROOT/backend" && "$PYTHON" app.py > "$LOG_DIR/backend.log" 2>&1 ) &
echo $! > "$LOG_DIR/backend.pid"

# ====== Frontend ======
echo "[2/2] Starting frontend on :3000 ..."
( cd "$ROOT/frontend" && npm run dev > "$LOG_DIR/frontend.log" 2>&1 ) &
echo $! > "$LOG_DIR/frontend.pid"

# ====== Đợi sẵn sàng ======
echo "Waiting for services ..."
for i in {1..90}; do
  BE=$(lsof -ti:5001 2>/dev/null | head -1)
  FE=$(lsof -ti:3000 2>/dev/null | head -1)
  if [ -n "$BE" ] && [ -n "$FE" ]; then
    echo ""
    echo "✅ Backend  ready: http://localhost:5001  (PID $BE)"
    echo "✅ Frontend ready: http://localhost:3000  (PID $FE)"
    echo ""
    echo "Logs:"
    echo "   tail -f $LOG_DIR/backend.log"
    echo "   tail -f $LOG_DIR/frontend.log"
    echo ""
    echo "OTP khi đăng ký sẽ in ra backend.log (SMTP chưa cấu hình)."
    echo "Stop: ./stop.sh"
    echo ""
    if [ "$(uname)" = "Darwin" ]; then
      open "http://localhost:3000/register" 2>/dev/null
    fi
    exit 0
  fi
  sleep 1
done

echo ""
echo "❌ Timeout. Xem logs:"
echo "   $LOG_DIR/backend.log"
echo "   $LOG_DIR/frontend.log"
exit 1
