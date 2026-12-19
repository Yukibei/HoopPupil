#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ -d "$ROOT/.venv/Scripts" ]; then
  export PATH="$ROOT/.venv/Scripts:$PATH"
fi

UV_BIN="uv"
if command -v uv.exe >/dev/null 2>&1; then
  UV_BIN="uv.exe"
fi

"$UV_BIN" run python -c "from pathlib import Path; files = [Path('app/main.py'), Path('app/training/websocket_handler.py'), Path('app/shot/analyzer.py'), Path('app/clip/router.py'), Path('app/news/router.py'), Path('app/pose/router.py'), Path('app/pose/runtime.py'), Path('app/pose/io_utils.py'), Path('app/pose/routes_core.py'), Path('app/pose/routes_p1.py'), Path('app/scout/router.py'), Path('app/shot/router.py')]; [compile(path.read_text(encoding='utf-8'), str(path), 'exec') for path in files]; from app.clip.router import router as clip_router; from app.news.router import router as news_router; from app.pose.router import router as pose_router, get_pose_analyzer; from app.scout.router import router as scout_router; from app.shot.router import router as shot_router; from app.main import app; print(clip_router.prefix, news_router.prefix, pose_router.prefix, scout_router.prefix, shot_router.prefix, callable(get_pose_analyzer), len(app.routes))"
