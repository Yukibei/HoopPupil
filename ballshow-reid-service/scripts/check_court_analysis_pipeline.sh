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

"$UV_BIN" run python -c "from pathlib import Path; files=[Path('app/court/analysis_pipeline.py'), Path('app/court/analysis/__init__.py'), Path('app/court/analysis/constants.py'), Path('app/court/analysis/runtime_ops.py'), Path('app/court/analysis/team_ops.py'), Path('app/court/analysis/presentation_ops.py'), Path('app/court/analysis/team_classifier.py'), Path('app/court/rendering/minimap.py'), Path('app/court/schemas.py'), Path('app/court/router.py'), Path('app/demo/detector.py'), Path('app/demo/tracker.py'), Path('app/reid/extractor.py'), Path('app/adapters/transreid.py')]; [compile(path.read_text(encoding='utf-8'), str(path), 'exec') for path in files]; from app.court.analysis_pipeline import AnalysisPipeline; from app.court.analysis.team_classifier import TeamClassifier; from app.court.rendering.minimap import MiniMap; from app.court.schemas import AnalyzeVideoV2Stats; from app.demo.detector import PlayerDetector; from app.demo.tracker import SimpleTracker; from app.reid.extractor import ReIDExtractor; from app.adapters.transreid import TransReIDAdapter; print('smoke', AnalysisPipeline.__name__, TeamClassifier.__name__, MiniMap.__name__, AnalyzeVideoV2Stats.__name__, PlayerDetector.__name__, SimpleTracker.__name__, ReIDExtractor.__name__, TransReIDAdapter.__name__)"
"$UV_BIN" run python -m unittest discover -s tests -p "test_court_analytics.py" -v
"$UV_BIN" run python -m unittest discover -s tests -p "test_court_analysis_pipeline.py" -v
"$UV_BIN" run python -m unittest discover -s tests -p "test_court_minimap.py" -v
"$UV_BIN" run python -m unittest discover -s tests -p "test_demo_detector_tracker.py" -v
"$UV_BIN" run python -m unittest discover -s tests -p "test_reid_extractor.py" -v
"$UV_BIN" run python -m unittest discover -s tests -p "test_transreid_adapter.py" -v
"$UV_BIN" run python -m unittest discover -s tests -p "test_court_reid_fallback.py" -v