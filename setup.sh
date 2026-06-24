#!/bin/bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
export PATH="$HOME/.local/node/bin:$HOME/.local/bin:$PATH"

echo "==> Cài Node.js (nếu chưa có)..."
if ! command -v node >/dev/null 2>&1; then
  NODE_DIR="$HOME/.local/node"
  if [ ! -f "$NODE_DIR/bin/node" ]; then
    ARCH=$(uname -m)
    [ "$ARCH" = "arm64" ] && NODE_PKG="node-v20.19.2-darwin-arm64" || NODE_PKG="node-v20.19.2-darwin-x64"
    curl -fsSL "https://nodejs.org/dist/v20.19.2/${NODE_PKG}.tar.gz" -o /tmp/node.tar.gz
    mkdir -p "$NODE_DIR"
    tar -xzf /tmp/node.tar.gz -C "$NODE_DIR" --strip-components=1
  fi
  export PATH="$NODE_DIR/bin:$PATH"
fi

echo "==> Cài uv (nếu chưa có)..."
if ! command -v uv >/dev/null 2>&1; then
  curl -fsSL https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
fi

echo "==> Cài frontend dependencies..."
cd "$ROOT/frontend"
npm install

echo "==> Cài backend dependencies..."
cd "$ROOT/backend"
uv venv venv --python 3.12 2>/dev/null || uv venv venv
uv pip install -r requirements.txt --python venv/bin/python

echo "==> Khởi tạo database..."
venv/bin/python database.py || echo "⚠️  Không kết nối được MongoDB — kiểm tra file backend/.env"
venv/bin/python seed.py || echo "⚠️  Seed thất bại — cần MongoDB hoạt động"

echo ""
echo "✅ Setup xong!"
echo "   Frontend: ./start-frontend.sh  → http://localhost:3000"
echo "   Backend:  ./start-backend.sh   → http://localhost:5001"
