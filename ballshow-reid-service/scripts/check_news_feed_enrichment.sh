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

"$UV_BIN" run python -c "from pathlib import Path; files = [Path('app/news/aggregator.py'), Path('app/news/extractor.py'), Path('app/news/llm_support.py'), Path('app/news/localizer.py'), Path('app/news/models.py'), Path('app/news/router.py'), Path('app/news/summarizer.py'), Path('app/news/sources/rss_feed.py')]; [compile(path.read_text(encoding='utf-8'), str(path), 'exec') for path in files]; print('news-feed-enrichment: compile ok')"
"$UV_BIN" run python -m unittest discover -s tests -p "test_news_feed_enrichment.py" -v
