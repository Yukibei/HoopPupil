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

"$UV_BIN" run python - <<'PY'
from pathlib import Path
import sys

roots = [Path('app'), Path('scripts'), Path('tests'), Path('data')]
suffixes = {'.py', '.sh', '.md', '.ps1', '.json', '.yml', '.yaml'}
suspects = ("\u951f\u65a4\u62f7", "\u00ef\u00bf\u00bd", "\ufffd\ufffd\ufffd", "\ufffd")
bom: list[str] = []
dirty: list[tuple[str, str]] = []

for root in roots:
    if not root.exists():
        continue
    for path in root.rglob('*'):
        if not path.is_file() or path.suffix.lower() not in suffixes:
            continue
        if path.name == 'check_text_encoding.sh':
            continue
        data = path.read_bytes()
        if data.startswith(bytes.fromhex('EFBBBF')):
            bom.append(str(path))
        text = path.read_text(encoding='utf-8', errors='ignore')
        for marker in suspects:
            if marker in text:
                dirty.append((str(path), marker))

for item in bom:
    print('BOM', item)
for item in dirty:
    print('SUSPECT', item[0], item[1].encode('unicode_escape').decode())

sys.exit(1 if bom or dirty else 0)
PY
