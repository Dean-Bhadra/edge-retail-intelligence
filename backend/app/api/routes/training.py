from __future__ import annotations
from pathlib import Path
from fastapi import APIRouter
from app.core.database import db_session
from app.services.training_export_service import export_queue_training_jsonl, export_stock_training_jsonl

router = APIRouter(prefix="/api/training", tags=["Training Data"])
EXPORT_DIR = Path(__file__).resolve().parents[3] / "training_exports"

@router.post("/export/stock")
def export_stock(limit: int | None = None):
    path = EXPORT_DIR / "stock_training.jsonl"
    with db_session() as conn:
        count = export_stock_training_jsonl(conn, path, limit)
    return {"dataset": "stock_training", "records": count, "path": str(path)}

@router.post("/export/queue")
def export_queue(limit: int | None = None):
    path = EXPORT_DIR / "queue_training.jsonl"
    with db_session() as conn:
        count = export_queue_training_jsonl(conn, path, limit)
    return {"dataset": "queue_training", "records": count, "path": str(path)}
