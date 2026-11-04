from __future__ import annotations
import time
from fastapi import APIRouter
from app.core.config import settings
from app.core.database import DB_PATH, db_session
from app.services.runtime_state import runtime_state
from app.api.ws import manager

router = APIRouter(prefix="/api", tags=["System"])

@router.get("/health")
def health():
    db_ok = False
    try:
        with db_session() as conn:
            conn.execute("SELECT 1").fetchone()
            db_ok = True
    except Exception:
        pass
    return {
        "status": "ok" if db_ok else "degraded",
        "service": settings.app_name,
        "database_ok": db_ok,
        "offline_ready": True,
        "pipeline_running": runtime_state.pipeline_running,
        "pipeline_error": runtime_state.pipeline_error,
        "uptime_seconds": round(time.time() - runtime_state.started_at, 1),
        "websocket_clients": manager.connection_count,
        "database_path": str(DB_PATH),
    }

@router.get("/runtime")
def runtime():
    return runtime_state.__dict__

from app.models.schemas import SystemConfigUpdate
from app.services.config_service import update_thresholds_in_db

@router.get("/system/config")
def get_config():
    return {
        "confidence_threshold": settings.confidence_threshold,
        "occupancy_log_interval_seconds": settings.occupancy_log_interval_seconds,
        "queue_arrival_window": settings.queue_arrival_window,
        "queue_service_window": settings.queue_service_window,
        "theft_review_window_seconds": settings.theft_review_window_seconds
    }

@router.patch("/system/config")
def patch_config(payload: SystemConfigUpdate):
    updates = payload.model_dump(exclude_unset=True)
    if updates:
        update_thresholds_in_db(updates)
    return get_config()
