import json
from typing import Any

from fastapi import APIRouter, HTTPException, status

from app.core.database import db_session
from app.api.ws import manager

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])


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


def get_alerts(status_filter: str | None = None, limit: int = 100) -> list[dict[str, Any]]:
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
            WHERE e.event_type IN ('stock_alert', 'theft_flag', 'queue_warning')
        """
        
        params: list[object] = []
        
        if status_filter:
            query += " AND e.alert_status = ?"
            params.append(status_filter)
            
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


@router.get("")
def list_alerts(limit: int = 100):
    """Get all alerts regardless of status."""
    return get_alerts(limit=limit)


@router.get("/active")
def list_active_alerts(limit: int = 100):
    """Get only active alerts."""
    return get_alerts(status_filter="active", limit=limit)


def update_alert_status(alert_id: int, new_status: str) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute(
            """
            SELECT e.*, p.sku, p.product_name, z.zone_name
            FROM events AS e
            LEFT JOIN products AS p ON p.product_id = e.product_id
            LEFT JOIN zones AS z ON z.zone_id = e.zone_id
            WHERE e.event_id = ? AND e.event_type IN ('stock_alert', 'theft_flag', 'queue_warning')
            """, 
            (alert_id,)
        ).fetchone()

        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, 
                detail="Alert not found"
            )

        current_status = row["alert_status"]
        if current_status == new_status:
            return parse_metadata(dict(row))
            
        conn.execute(
            "UPDATE events SET alert_status = ? WHERE event_id = ?",
            (new_status, alert_id)
        )
        
        updated_row = dict(row)
        updated_row["alert_status"] = new_status
        result = parse_metadata(updated_row)
        
    # Broadcast state change asynchronously
    manager.broadcast_from_thread({
        "type": "alert_updated",
        "data": {
            "id": alert_id,
            "status": new_status
        }
    })
        
    return result


@router.patch("/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: int):
    """Acknowledge an alert."""
    return update_alert_status(alert_id, "acknowledged")


@router.patch("/{alert_id}/resolve")
def resolve_alert(alert_id: int):
    """Resolve an alert."""
    return update_alert_status(alert_id, "resolved")
