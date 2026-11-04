import json
import time

from fastapi import APIRouter

from app.core.database import db_session
from app.models.schemas import EventCreate, PositionCreate
from app.services.stock_service import create_event
from app.api.ws import manager

router = APIRouter(prefix="/api/events", tags=["Events"])


def parse_metadata(row: dict) -> dict:
    value = row.get("metadata")

    if value is None:
        row["metadata"] = {}

    elif isinstance(value, str):
        try:
            row["metadata"] = json.loads(value)
        except json.JSONDecodeError:
            row["metadata"] = {"raw": value}

    return row


@router.get("")
def list_events(
    event_type: str | None = None,
    product_id: int | None = None,
    zone_id: int | None = None,
    limit: int = 100,
):
    limit = max(1, min(limit, 1000))

    with db_session() as conn:
        query = """
            SELECT
                e.*,
                p.sku,
                p.product_name,
                z.zone_name
            FROM events AS e
            LEFT JOIN products AS p ON p.product_id = e.product_id
            LEFT JOIN zones AS z ON z.zone_id = e.zone_id
            WHERE 1 = 1
        """

        params: list[object] = []

        if event_type:
            query += " AND e.event_type = ?"
            params.append(event_type)

        if product_id is not None:
            query += " AND e.product_id = ?"
            params.append(product_id)

        if zone_id is not None:
            query += " AND e.zone_id = ?"
            params.append(zone_id)

        query += """
            ORDER BY e.timestamp DESC, e.event_id DESC
            LIMIT ?
        """
        params.append(limit)

        rows = conn.execute(query, params).fetchall()

        result = []
        for row in rows:
            result.append(parse_metadata(dict(row)))

        return result


@router.get("/stock-alerts")
def stock_alerts(limit: int = 100):
    return list_events(event_type="stock_alert", limit=limit)


@router.get("/shrinkage-risk")
def shrinkage_risk(limit: int = 100):
    return list_events(event_type="theft_flag", limit=limit)


from app.services.runtime_state import runtime_state
from app.core.config import settings

@router.post("")
def submit_event(payload: EventCreate):
    with db_session() as conn:
        event_id = create_event(
            conn,
            event_type=payload.event_type,
            zone_id=payload.zone_id,
            product_id=payload.product_id,
            value=payload.value,
            metadata=payload.metadata,
        )
        
        # Initialize runtime_state.latest if empty
        if not runtime_state.latest:
            runtime_state.latest = {
                "customers_present": 0,
                "entries": 0,
                "exits": 0,
                "occupancy": 0,
                "active_tracks": 0,
                "queue": None,
                "timestamp": time.time(),
                "last_occupancy_log": time.time(),
            }
            
        # Update aggregation
        if payload.event_type == "entry":
            runtime_state.latest["entries"] += 1
            runtime_state.latest["occupancy"] += 1
        elif payload.event_type == "exit":
            runtime_state.latest["exits"] += 1
            runtime_state.latest["occupancy"] = max(0, runtime_state.latest["occupancy"] - 1)
        elif payload.event_type == "queue_count":
            runtime_state.latest["queue"] = payload.metadata
            
        runtime_state.latest["customers_present"] = runtime_state.latest["occupancy"]
        runtime_state.latest["timestamp"] = time.time()
        
        # Periodic snapshot logging (e.g. every 60 seconds)
        now = time.time()
        if now - runtime_state.latest.get("last_occupancy_log", 0) >= settings.occupancy_log_interval_seconds:
            conn.execute(
                "INSERT INTO occupancy_snapshots (occupancy, total_entries, total_exits, timestamp) VALUES (?, ?, ?, ?)",
                (
                    runtime_state.latest["occupancy"], 
                    runtime_state.latest["entries"], 
                    runtime_state.latest["exits"], 
                    time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now))
                ),
            )
            runtime_state.latest["last_occupancy_log"] = now

        # We manually trigger websocket updates for dashboard
        event_dict = payload.model_dump()
        event_dict["event_id"] = event_id
        
        manager.broadcast_from_thread({"type": "event_created", "data": event_dict})
        manager.broadcast_from_thread({"type": "event", "data": event_dict}) # Keep for backward compatibility if needed by dashboard
        manager.broadcast_from_thread({"type": "analytics", "data": runtime_state.latest})
        
        return {"status": "success", "event_id": event_id}


@router.post("/positions")
def submit_positions(payload: list[PositionCreate]):
    now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    with db_session() as conn:
        for p in payload:
            conn.execute(
                "INSERT INTO movement_positions (anonymous_track_id, x, y, timestamp) VALUES (?, ?, ?, ?)",
                (p.anonymous_track_id, p.x, p.y, now),
            )
        return {"status": "success", "count": len(payload)}
