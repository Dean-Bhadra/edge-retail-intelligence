from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from typing import Any


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def calculate_stock_status(current_qty: int, reorder_level: int) -> str:
    """Convert quantity into the dashboard status."""
    if current_qty <= 0:
        return "out"
    if current_qty <= reorder_level:
        return "low"
    return "in_stock"


def create_event(
    conn: sqlite3.Connection,
    event_type: str,
    zone_id: int | None,
    product_id: int | None,
    value: float | None,
    metadata: dict[str, Any] | None = None,
) -> int:
    cursor = conn.execute(
        """
        INSERT INTO events (
            event_type,
            zone_id,
            product_id,
            value,
            metadata,
            timestamp
        )
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            event_type,
            zone_id,
            product_id,
            value,
            json.dumps(metadata or {}),
            utc_now(),
        ),
    )
    return int(cursor.lastrowid)


def get_inventory_row(
    conn: sqlite3.Connection,
    product_id: int,
    shelf_zone_id: int,
) -> sqlite3.Row | None:
    return conn.execute(
        """
        SELECT
            i.*,
            p.sku,
            p.product_name,
            p.category,
            p.reorder_level,
            z.zone_name,
            z.zone_type
        FROM inventory AS i
        JOIN products AS p
            ON p.product_id = i.product_id
        JOIN zones AS z
            ON z.zone_id = i.shelf_zone_id
        WHERE i.product_id = ?
          AND i.shelf_zone_id = ?
        """,
        (product_id, shelf_zone_id),
    ).fetchone()


def update_inventory_quantity(
    conn: sqlite3.Connection,
    inventory_id: int,
    new_qty: int,
    movement_type: str,
    source: str,
    reference_id: str | None = None,
) -> dict[str, Any]:
    if new_qty < 0:
        raise ValueError("Inventory quantity cannot be negative")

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
        raise ValueError("Inventory record not found")

    old_qty = int(current["current_qty"])
    status = calculate_stock_status(
        new_qty,
        int(current["reorder_level"]),
    )
    now = utc_now()

    conn.execute(
        """
        UPDATE inventory
        SET current_qty = ?,
            current_status = ?,
            last_updated = ?
        WHERE inventory_id = ?
        """,
        (new_qty, status, now, inventory_id),
    )

    difference = abs(new_qty - old_qty)

    if difference:
        conn.execute(
            """
            INSERT INTO stock_movements (
                product_id,
                movement_type,
                quantity,
                previous_qty,
                new_qty,
                reference_id,
                source,
                timestamp
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                current["product_id"],
                movement_type,
                difference,
                old_qty,
                new_qty,
                reference_id,
                source,
                now,
            ),
        )

    if status in {"low", "out"}:
        create_event(
            conn,
            "stock_alert",
            int(current["shelf_zone_id"]),
            int(current["product_id"]),
            float(new_qty),
            {
                "status": status,
                "previous_qty": old_qty,
                "source": source,
            },
        )

    create_event(
        conn,
        "inventory_update",
        int(current["shelf_zone_id"]),
        int(current["product_id"]),
        float(new_qty),
        {
            "previous_qty": old_qty,
            "new_qty": new_qty,
            "movement_type": movement_type,
            "source": source,
        },
    )

    return {
        "inventory_id": inventory_id,
        "product_id": int(current["product_id"]),
        "previous_qty": old_qty,
        "current_qty": new_qty,
        "status": status,
        "updated_at": now,
    }


def apply_manual_adjustment(
    conn: sqlite3.Connection,
    inventory_id: int,
    quantity_delta: int,
    movement_type: str,
    source: str,
    reference_id: str | None = None,
) -> dict[str, Any]:
    row = conn.execute(
        "SELECT current_qty FROM inventory WHERE inventory_id = ?",
        (inventory_id,),
    ).fetchone()

    if row is None:
        raise ValueError("Inventory record not found")

    new_qty = int(row["current_qty"]) + quantity_delta

    if new_qty < 0:
        raise ValueError(
            "Adjustment would make inventory quantity negative"
        )

    return update_inventory_quantity(
        conn,
        inventory_id,
        new_qty,
        movement_type,
        source,
        reference_id,
    )
