from __future__ import annotations

import os
import unittest
from unittest.mock import patch

import httpx
import numpy as np

from app.demo.scoring.detector import _RoboflowHostedModel


class _FakeHostedResponse:
    def __init__(
        self,
        url: str,
        status_code: int,
        payload: dict[str, object] | None = None,
    ) -> None:
        self._url = url
        self._status_code = status_code
        self._payload = payload or {}

    def raise_for_status(self) -> None:
        if self._status_code < 400:
            return
        request = httpx.Request("POST", self._url)
        response = httpx.Response(self._status_code, request=request)
        raise httpx.HTTPStatusError("hosted model failed", request=request, response=response)

    def json(self) -> dict[str, object]:
        return self._payload


class RoboflowHostedFailoverTest(unittest.TestCase):
    def test_infer_falls_back_after_403_and_reuses_successful_endpoint(self) -> None:
        frame = np.zeros((2, 2, 3), dtype=np.uint8)
        urls = "https://serverless.roboflow.com, https://detect.roboflow.com"
        calls: list[str] = []
        payload: dict[str, object] = {
            "predictions": [
                {
                    "class": "ball",
                    "confidence": 0.91,
                    "x": 10,
                    "y": 12,
                    "width": 5,
                    "height": 6,
                }
            ]
        }

        def post(url: str, **_kwargs: object) -> _FakeHostedResponse:
            calls.append(url)
            if len(calls) == 1:
                return _FakeHostedResponse(url, 403)
            return _FakeHostedResponse(url, 200, payload)

        with patch.dict(os.environ, {"ROBOFLOW_API_URLS": urls}, clear=False):
            model = _RoboflowHostedModel("basketball-xil7x/1", "secret")
            with patch.object(model._client, "post", side_effect=post):
                first = model.infer(frame, confidence=0.3)
                second = model.infer(frame, confidence=0.3)

        self.assertEqual("ball", first.predictions[0].class_name)
        self.assertEqual("ball", second.predictions[0].class_name)
        self.assertEqual(
            [
                "https://serverless.roboflow.com/basketball-xil7x/1",
                "https://detect.roboflow.com/basketball-xil7x/1",
                "https://detect.roboflow.com/basketball-xil7x/1",
            ],
            calls,
        )


if __name__ == "__main__":
    unittest.main()
