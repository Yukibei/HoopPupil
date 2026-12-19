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

"$UV_BIN" run python -c "from pathlib import Path; files = sorted(Path('app/nba').glob('*.py')) + sorted(Path('app/routers/nba').glob('*.py')) + [Path('app/news/sources/nba_cdn.py'), Path('app/routers/nba_router.py'), Path('app/routers/_nba_stats_client.py'), Path('app/routers/_nba_teams.py')]; [compile(path.read_text(encoding='utf-8'), str(path), 'exec') for path in files]; from app.routers.nba_router import router, _parse_scoreboard; from app.news.sources.nba_cdn import _game_to_news; print(router.prefix, callable(_parse_scoreboard), callable(_game_to_news))"
"$UV_BIN" run python -m unittest discover -s tests -p "test_nba_schedule_router.py" -v
"$UV_BIN" run python -m unittest discover -s tests -p "test_nba_cdn_source.py" -v