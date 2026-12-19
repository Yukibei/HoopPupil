# BallShow ReID Service

Independent Python inference service for BallShow ReID.

## What it does

- exposes `POST /reid/query` for the Java backend
- loads either a `TransReID` or `CLIP-ReID` model through a model adapter
- reads a precomputed gallery feature index from disk
- returns `img_id` and `score` in the same JSON shape expected by `ReidApiClient`

## Layout

- `app/`: FastAPI app, config loader, adapters, and gallery index logic
- `configs/service.example.yml`: example service configuration
- `scripts/export_gallery_index.py`: offline gallery feature export

## Quick start

1. From the repository root, use `bash scripts/reid.sh start`. The script will create `ballshow-reid-service/.venv` with `uv` and install dependencies from `requirements.txt` when needed.
2. Copy `configs/service.example.yml` to a local config file and fill in the real paths.
3. Export gallery features:

```bash
bash scripts/ai.sh export-gallery-index --config configs/service.example.yml
```

4. Start the service:

```bash
bash scripts/reid.sh start
```

## Java backend switch

Once the service is running and the gallery index exists:

- set `reid.api.mock: false`
- keep `reid.api.url: http://localhost:8000/reid/query`

No Java code change should be required if the service returns:

```json
{
  "results": [
    { "img_id": "0056_c1s2_000016_01.jpg", "score": 0.9821 }
  ],
  "cost_ms": 35
}
```
