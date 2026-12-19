# BallShow Integration Steps

## 1. Pick a model line

- For the fallback line, use `TransReID-jike/TransReID-jike/configs/BallShow/vit_transreid_stride.yml`.
- For the main replacement line, use the `CLIP-ReID-BallShow` overlay inside an upstream `CLIP-ReID` checkout.

## 2. Fill in service config

Update one of these files with the real paths and dataset counts:

- `configs/service.example.yml`
- `configs/service.clipreid.example.yml`

The required values are:

- `model.repo_root`
- `model.config_file`
- `model.checkpoint`
- `model.num_classes`
- `model.camera_num`
- `gallery.image_dir`

## 3. Export gallery features

```bash
python scripts/export_gallery_index.py --config configs/service.example.yml
```

For CLIP-ReID:

```bash
python scripts/export_gallery_index.py --config configs/service.clipreid.example.yml
```

## 4. Start the service

```bash
set BALLSHOW_REID_CONFIG=configs/service.example.yml
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## 5. Switch Java backend from mock to real service

Update `ballshow-back/BallShow/ballshow-admin/src/main/resources/application.yml`:

- keep `reid.api.url: http://localhost:8000/reid/query`
- change `reid.api.mock: false`

## 6. Smoke test

1. Call `GET /health` and confirm the selected model name.
2. Upload one image to `POST /reid/query`.
3. Verify the returned `img_id` exists in `bball_gallery.img_label`.
4. Confirm the enriched result appears in the Java task API.
