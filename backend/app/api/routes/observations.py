from fastapi import APIRouter, HTTPException

from app.core.database import db_session
from app.models.schemas import ShelfObservationCreate
from app.services.stock_service import (
    get_inventory_row,
    update_inventory_quantity,
    utc_now,
)
from app.services.theft_service import unexplained_removal_check

router = APIRouter(prefix="/api/observations", tags=["Shelf Observations"])


@router.post("/shelf")
def submit_shelf_observation(payload: ShelfObservationCreate):
    with db_session() as conn:
        inventory = get_inventory_row(
            conn,
            payload.product_id,
            payload.zone_id,
        )

        if inventory is None:
            raise HTTPException(
                status_code=404,
                detail="No inventory record for product and shelf zone",
            )

        now = utc_now()

        cursor = conn.execute(
            """
            INSERT INTO shelf_observations (
                product_id,
                zone_id,
                detected_qty,
                confidence,
                observation_type,
                timestamp
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                payload.product_id,
                payload.zone_id,
                payload.detected_qty,
                payload.confidence,
                payload.observation_type,
                now,
            ),
        )

        old_qty = int(inventory["current_qty"])
        new_qty = payload.detected_qty

        status = update_inventory_quantity(
            conn=conn,
            inventory_id=int(inventory["inventory_id"]),
            new_qty=new_qty,
            movement_type=(
                "shelf_removal"
                if new_qty < old_qty
                else "restock"
                if new_qty > old_qty
                else "unknown"
            ),
            source="vision",
        )

        shrinkage = unexplained_removal_check(
            conn=conn,
            product_id=payload.product_id,
            shelf_zone_id=payload.zone_id,
            old_qty=old_qty,
            new_qty=new_qty,
        )

        return {
            "observation_id": int(cursor.lastrowid),
            "inventory": status,
            "shrinkage_risk": shrinkage,
        }


@router.get("/shelf/{product_id}")
def list_shelf_observations(product_id: int, limit: int = 50):
    limit = max(1, min(limit, 500))

    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT
                so.*,
                z.zone_name,
                p.sku,
                p.product_name
            FROM shelf_observations AS so
            JOIN zones AS z ON z.zone_id = so.zone_id
            JOIN products AS p ON p.product_id = so.product_id
            WHERE so.product_id = ?
            ORDER BY so.timestamp DESC, so.observation_id DESC
            LIMIT ?
            """,
            (product_id, limit),
        ).fetchall()

        return [dict(row) for row in rows]
