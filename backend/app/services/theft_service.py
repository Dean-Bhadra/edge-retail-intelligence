from __future__ import annotations

import sqlite3
from typing import Any

from app.services.stock_service import create_event


def unexplained_removal_check(
    conn: sqlite3.Connection,
    product_id: int,
    shelf_zone_id: int,
    old_qty: int,
    new_qty: int,
    window_seconds: int = 60,
) -> dict[str, Any]:
    """
    Heuristic only.

    A decrease is flagged for staff review when the quantity removed from the
    shelf is greater than the quantity explained by recent sale events and
    restock movements.

    This is NOT a confirmed theft decision.
    """
    removed_qty = old_qty - new_qty

    if removed_qty <= 0:
        return {
            "flagged": False,
            "reason": "No shelf quantity decrease",
            "removed_qty": 0,
            "explained_qty": 0,
        }

    sale_row = conn.execute(
        """
        SELECT COALESCE(SUM(quantity), 0) AS total_sold
        FROM sales_events
        WHERE product_id = ?
          AND datetime(timestamp) >= datetime('now', ?)
        """,
        (product_id, f"-{int(window_seconds)} seconds"),
    ).fetchone()

    restock_row = conn.execute(
        """
        SELECT COALESCE(SUM(quantity), 0) AS total_restock
        FROM stock_movements
        WHERE product_id = ?
          AND movement_type = 'restock'
          AND datetime(timestamp) >= datetime('now', ?)
        """,
        (product_id, f"-{int(window_seconds)} seconds"),
    ).fetchone()

    explained_qty = (
        int(sale_row["total_sold"]) +
        int(restock_row["total_restock"])
    )

    flagged = removed_qty > explained_qty

    if flagged:
        create_event(
            conn,
            "theft_flag",
            shelf_zone_id,
            product_id,
            float(removed_qty),
            {
                "status": "REVIEW",
                "reason": "unexplained_shelf_removal",
                "removed_qty": removed_qty,
                "explained_qty": explained_qty,
                "window_seconds": window_seconds,
            },
        )

    return {
        "flagged": flagged,
        "reason": (
            "Shelf removal not explained by recent sale/restock"
            if flagged
            else "Shelf removal has an available explanation"
        ),
        "removed_qty": removed_qty,
        "explained_qty": explained_qty,
        "window_seconds": window_seconds,
    }
