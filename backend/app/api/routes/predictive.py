from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException

from app.core.database import db_session

router = APIRouter(prefix="/api/predictive", tags=["Predictive Data"])


def parse_iso(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


@router.get("/stock-depletion/{product_id}")
def stock_depletion_history(product_id: int, limit: int = 100):
    """
    Supplies Mayukh's predictive engine with historical stock levels and
    simple consumption-rate information.

    This endpoint does NOT claim to be an ML forecast. It is a clean data
    contract for the trend-based MVP predictor.
    """
    limit = max(2, min(limit, 500))

    with db_session() as conn:
        product = conn.execute(
            """
            SELECT product_id, sku, product_name, reorder_level
            FROM products
            WHERE product_id = ?
            """,
            (product_id,),
        ).fetchone()

        if product is None:
            raise HTTPException(status_code=404, detail="Product not found")

        movement_rows = conn.execute(
            """
            SELECT
                timestamp,
                movement_type,
                quantity,
                previous_qty,
                new_qty
            FROM stock_movements
            WHERE product_id = ?
            ORDER BY timestamp DESC, movement_id DESC
            LIMIT ?
            """,
            (product_id, limit),
        ).fetchall()

        observations = conn.execute(
            """
            SELECT
                timestamp,
                detected_qty,
                confidence
            FROM shelf_observations
            WHERE product_id = ?
            ORDER BY timestamp DESC, observation_id DESC
            LIMIT ?
            """,
            (product_id, limit),
        ).fetchall()

        current = conn.execute(
            """
            SELECT current_qty, current_status, last_updated
            FROM inventory
            WHERE product_id = ?
            ORDER BY last_updated DESC
            LIMIT 1
            """,
            (product_id,),
        ).fetchone()

    sales_units = sum(
        int(row["quantity"])
        for row in movement_rows
        if row["movement_type"] == "sale"
    )

    sale_rows = [
        parse_iso(row["timestamp"])
        for row in movement_rows
        if row["movement_type"] == "sale"
    ]

    avg_daily_sales = 0.0

    if len(sale_rows) >= 1:
        oldest = min(sale_rows)
        newest = max(sale_rows)
        duration_days = max(
            (newest - oldest).total_seconds() / 86400,
            1.0 / 24.0,
        )
        avg_daily_sales = sales_units / duration_days

    eta_days = None
    if current and avg_daily_sales > 0:
        eta_days = float(current["current_qty"]) / avg_daily_sales

    projected_zero_stock_at = None
    if eta_days is not None:
        projected = datetime.now(timezone.utc) + timedelta(days=eta_days)
        projected_zero_stock_at = projected.isoformat()

    return {
        "product": dict(product),
        "current_inventory": dict(current) if current else None,
        "recent_stock_movements": [dict(row) for row in movement_rows],
        "recent_shelf_observations": [dict(row) for row in observations],
        "trend_metrics": {
            "sales_units_in_window": sales_units,
            "estimated_average_daily_sales": avg_daily_sales,
            "estimated_days_to_zero": eta_days,
            "projected_zero_stock_at": projected_zero_stock_at,
        },
    }
