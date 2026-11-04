# Consolidation Notes

## Sources merged

1. Sanchari CV/integration archive
2. Shreeyanka CV/tracking/queue archive
3. RetailSense inventory/FastAPI/SQLite archive

## Resolution of duplicate code

- The final CV namespace is `edge/`.
- Shreeyanka's enhanced runtime-safe tracker/queue concepts are used.
- The identical YOLOv8n weight file is kept once under `models/`.
- The inventory backend is under `app/`.
- Configuration moved to `app/core/config.py` and environment variables.
- SQLite access is centralized under `app/core/database.py`.
- WebSocket connections are centralized in `app/ws/manager.py`.

## SRS boundary preserved

The supplied hackathon SRS explicitly excludes real POS/ERP integration,
multi-store centralized cloud monitoring, planogram compliance and identity/
facial recognition from the MVP. External integrations are therefore exposed
as optional interfaces rather than fabricated dependencies.
