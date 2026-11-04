# RetailSense — Consolidated Backend

This is the unified backend repository built from the three supplied project
archives. It combines the CV pipeline, SQLite inventory system, FastAPI API,
queue predictor, WebSocket realtime channel and training-data export layer.

## Start locally

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
python database/init_db.py
python run.py
```

Open `http://127.0.0.1:8000/docs`.

For Wi-Fi access from another local device, find the Raspberry Pi IP and open:
`http://<PI-IP>:8000/docs`.

## Local-first database rule

The SQLite file stays on the Raspberry Pi. Clients access inventory data through
FastAPI; they should never open the SQLite file directly over a network share.

## Enable CV pipeline

Set in `.env`:

```text
RETAILSENSE_CAMERA_ENABLED=true
RETAILSENSE_CAMERA_SOURCE=0
```

For a video file, set `RETAILSENSE_CAMERA_SOURCE` to its path. The edge pipeline
runs in a background thread so the FastAPI event loop remains responsive.

## Realtime dashboard

WebSocket endpoint:

```text
ws://<PI-IP>:8000/ws/live
```

It publishes structured analytics state; raw camera frames are not persisted.

## Core APIs

```text
/api/products
/api/zones
/api/inventory
/api/inventory/low-stock
/api/inventory/out-of-stock
/api/observations/shelf
/api/sales
/api/events
/api/events/stock-alerts
/api/events/shrinkage-risk
/api/predictive/stock-depletion/{product_id}
/api/training/export/stock
/api/training/export/queue
```

## JSON data specification

See `data_fields/data_field_catalog.json` and the four JSON Schema files. The
recommended logical types are product master, zone configuration, shopper
analytics events, queue training, stock history training, shelf observations,
shrinkage-risk records, and operational thresholds.

## Tests

```bash
pytest -q
```

## Privacy

Do not store raw video or personally identifying customer data. The shrinkage
feature is a heuristic review flag, not a confirmed theft determination.
