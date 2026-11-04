from fastapi import APIRouter, HTTPException, Query

from app.core.database import db_session
from app.models.schemas import (
    InventoryCreate,
    InventoryUpdate,
    StockAdjustment,
)
from app.services.stock_service import (
    apply_manual_adjustment,
    calculate_stock_status,
)

router = APIRouter(prefix="/api/inventory", tags=["Inventory"])


INVENTORY_SELECT = """
    SELECT
        i.*,
        p.sku,
        p.product_name,
        p.category,
        p.reorder_level,
        z.zone_name,
        z.zone_type
    FROM inventory AS i
    JOIN products AS p ON p.product_id = i.product_id
    JOIN zones AS z ON z.zone_id = i.shelf_zone_id
"""


@router.get("")
def list_inventory(
    status_filter: str | None = Query(default=None, alias="status"),
    zone_id: int | None = None,
):
    with db_session() as conn:
        query = INVENTORY_SELECT + " WHERE 1 = 1"
        params: list[object] = []

        if status_filter:
            if status_filter not in {"in_stock", "low", "out"}:
                raise HTTPException(
                    status_code=400,
                    detail="status must be in_stock, low or out",
                )
            query += " AND i.current_status = ?"
            params.append(status_filter)

        if zone_id is not None:
            query += " AND i.shelf_zone_id = ?"
            params.append(zone_id)

        query += " ORDER BY p.product_name"

        rows = conn.execute(query, params).fetchall()
        return [dict(row) for row in rows]


@router.get("/low-stock")
def list_low_stock():
    with db_session() as conn:
        rows = conn.execute(
            INVENTORY_SELECT + """
            WHERE i.current_status = 'low'
            ORDER BY i.current_qty ASC, p.product_name
            """
        ).fetchall()

        return [dict(row) for row in rows]


@router.get("/out-of-stock")
def list_out_of_stock():
    with db_session() as conn:
        rows = conn.execute(
            INVENTORY_SELECT + """
            WHERE i.current_status = 'out'
            ORDER BY p.product_name
            """
        ).fetchall()

        return [dict(row) for row in rows]


@router.get("/{inventory_id}")
def get_inventory(inventory_id: int):
    with db_session() as conn:
        row = conn.execute(
            INVENTORY_SELECT + " WHERE i.inventory_id = ?",
            (inventory_id,),
        ).fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Inventory record not found",
            )

        return dict(row)


@router.post("")
def create_inventory(payload: InventoryCreate):
    with db_session() as conn:
        product = conn.execute(
            """
            SELECT reorder_level
            FROM products
            WHERE product_id = ?
              AND is_active = 1
            """,
            (payload.product_id,),
        ).fetchone()

        if product is None:
            raise HTTPException(status_code=404, detail="Product not found")

        zone = conn.execute(
            """
            SELECT 1
            FROM zones
            WHERE zone_id = ?
              AND zone_type = 'shelf'
              AND is_active = 1
            """,
            (payload.shelf_zone_id,),
        ).fetchone()

        if zone is None:
            raise HTTPException(
                status_code=400,
                detail="shelf_zone_id must refer to an active shelf zone",
            )

        existing = conn.execute(
            """
            SELECT 1
            FROM inventory
            WHERE product_id = ?
              AND shelf_zone_id = ?
            """,
            (payload.product_id, payload.shelf_zone_id),
        ).fetchone()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="Inventory already exists for this product/shelf",
            )

        stock_status = calculate_stock_status(
            payload.current_qty,
            int(product["reorder_level"]),
        )

        cursor = conn.execute(
            """
            INSERT INTO inventory (
                product_id,
                shelf_zone_id,
                expected_qty,
                current_qty,
                current_status
            )
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                payload.product_id,
                payload.shelf_zone_id,
                payload.expected_qty,
                payload.current_qty,
                stock_status,
            ),
        )

        row = conn.execute(
            INVENTORY_SELECT + " WHERE i.inventory_id = ?",
            (cursor.lastrowid,),
        ).fetchone()

        return dict(row)


@router.patch("/{inventory_id}")
def update_inventory(inventory_id: int, payload: InventoryUpdate):
    changes = payload.model_dump(exclude_unset=True)

    if not changes:
        raise HTTPException(
            status_code=400,
            detail="No fields supplied for update",
        )

    with db_session() as conn:
        current = conn.execute(
            """
            SELECT
                i.*,
                p.reorder_level
            FROM inventory AS i
            JOIN products AS p
                ON p.product_id = i.product_id
            WHERE i.inventory_id = ?
            """,
            (inventory_id,),
        ).fetchone()

        if current is None:
            raise HTTPException(
                status_code=404,
                detail="Inventory record not found",
            )

        expected_qty = changes.get(
            "expected_qty",
            current["expected_qty"],
        )
        current_qty = changes.get(
            "current_qty",
            current["current_qty"],
        )
        shelf_zone_id = changes.get(
            "shelf_zone_id",
            current["shelf_zone_id"],
        )

        if "shelf_zone_id" in changes:
            valid_zone = conn.execute(
                """
                SELECT 1
                FROM zones
                WHERE zone_id = ?
                  AND zone_type = 'shelf'
                  AND is_active = 1
                """,
                (shelf_zone_id,),
            ).fetchone()

            if valid_zone is None:
                raise HTTPException(
                    status_code=400,
                    detail="shelf_zone_id must refer to an active shelf zone",
                )

        status = calculate_stock_status(
            int(current_qty),
            int(current["reorder_level"]),
        )

        conn.execute(
            """
            UPDATE inventory
            SET expected_qty = ?,
                current_qty = ?,
                shelf_zone_id = ?,
                current_status = ?,
                last_updated = CURRENT_TIMESTAMP
            WHERE inventory_id = ?
            """,
            (
                expected_qty,
                current_qty,
                shelf_zone_id,
                status,
                inventory_id,
            ),
        )

        row = conn.execute(
            INVENTORY_SELECT + " WHERE i.inventory_id = ?",
            (inventory_id,),
        ).fetchone()

        return dict(row)


@router.post("/{inventory_id}/adjust")
def adjust_stock(inventory_id: int, payload: StockAdjustment):
    delta = payload.quantity

    if payload.movement_type in {"sale", "shelf_removal"}:
        delta = -payload.quantity

    with db_session() as conn:
        try:
            result = apply_manual_adjustment(
                conn,
                inventory_id,
                delta,
                payload.movement_type,
                payload.source,
                payload.reference_id,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

        return result


@router.get("/{inventory_id}/movements")
def inventory_movements(inventory_id: int):
    with db_session() as conn:
        exists = conn.execute(
            "SELECT 1 FROM inventory WHERE inventory_id = ?",
            (inventory_id,),
        ).fetchone()

        if exists is None:
            raise HTTPException(
                status_code=404,
                detail="Inventory record not found",
            )

        rows = conn.execute(
            """
            SELECT
                sm.*,
                p.sku,
                p.product_name
            FROM stock_movements AS sm
            JOIN inventory AS i
                ON i.product_id = sm.product_id
            JOIN products AS p
                ON p.product_id = sm.product_id
            WHERE i.inventory_id = ?
            ORDER BY sm.timestamp DESC, sm.movement_id DESC
            """,
            (inventory_id,),
        ).fetchall()

        return [dict(row) for row in rows]
