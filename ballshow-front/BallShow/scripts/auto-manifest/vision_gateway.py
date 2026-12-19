from __future__ import annotations

import json
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def call_vision_gateway(
    backend_url: str,
    payload: dict[str, Any],
    token: str,
    timeout_seconds: int,
) -> dict[str, Any]:
    endpoint = backend_url.rstrip("/") + "/ai/auto-manifest/vision"
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    headers = {"Content-Type": "application/json;charset=UTF-8"}
    if token:
        headers["Authorization"] = "Bearer " + token

    request = Request(endpoint, data=body, headers=headers, method="POST")
    try:
        with urlopen(request, timeout=timeout_seconds) as response:
            text = response.read().decode("utf-8")
    except HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"视觉网关 HTTP {error.code}: {detail}") from error
    except URLError as error:
        raise RuntimeError(f"视觉网关无法访问: {error.reason}") from error

    parsed = json.loads(text)
    if not isinstance(parsed, dict):
        raise RuntimeError("视觉网关响应不是 JSON 对象")
    data = parsed.get("data")
    if isinstance(data, dict):
        return data
    return parsed
