"""
Mock POS (Point of Sale) API
-----------------------------
Demo-only endpoint that records sales transactions for hackathon
presentation purposes. These transactions are stored in the
sales_events table and broadcast via WebSocket, but they do NOT
modify the real inventory quantities tracked by ultrasonic sensors.

Design decision: The inventory table (current_qty) is exclusively
owned by the sensor pipeline. POS sales are recorded as events
for analytics/demo but never decrement shelf stock.
"""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.database import db_session
from app.api.ws import manager

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/mock-pos", tags=["Mock POS"])


class POSItem(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=100)


class POSTransaction(BaseModel):
    items: list[POSItem] = Field(min_length=1, max_length=20)
    payment_method: str = Field(default="cash", pattern=r"^(cash|card|upi|wallet)$")


@router.get("/products")
def list_pos_products():
    """Return products with prices for the POS terminal display."""
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT product_id, sku, product_name, category, price
            FROM products
            WHERE is_active = 1
            ORDER BY product_name
            """
        ).fetchall()
        return [dict(row) for row in rows]


@router.post("/checkout")
async def process_checkout(txn: POSTransaction):
    """
    Process a mock POS checkout.

    Records a sales_event for each line item and broadcasts a
    WebSocket event, but does NOT change inventory.current_qty.
    """
    txn_ref = f"POS-{uuid.uuid4().hex[:8].upper()}"
    now = datetime.now(timezone.utc).isoformat()
    receipt_items: list[dict[str, Any]] = []
    total = 0.0

    with db_session() as conn:
        for item in txn.items:
            product = conn.execute(
                """
                SELECT product_id, sku, product_name, price
                FROM products
                WHERE product_id = ? AND is_active = 1
                """,
                (item.product_id,),
            ).fetchone()

            if product is None:
                raise HTTPException(
                    status_code=404,
                    detail=f"Product {item.product_id} not found",
                )

            line_total = round(float(product["price"]) * item.quantity, 2)
            total += line_total

            # Record in sales_events for analytics visibility
            conn.execute(
                """
                INSERT INTO sales_events (
                    product_id, quantity, transaction_reference, timestamp
                )
                VALUES (?, ?, ?, ?)
                """,
                (item.product_id, item.quantity, txn_ref, now),
            )

            receipt_items.append({
                "product_id": int(product["product_id"]),
                "sku": product["sku"],
                "product_name": product["product_name"],
                "unit_price": float(product["price"]),
                "quantity": item.quantity,
                "line_total": line_total,
            })

    total = round(total, 2)

    # Broadcast the POS event via WebSocket for live dashboard feed
    await manager.broadcast_json({
        "type": "pos_transaction",
        "data": {
            "transaction_ref": txn_ref,
            "items": receipt_items,
            "total": total,
            "payment_method": txn.payment_method,
            "timestamp": now,
        },
    })

    logger.info("Mock POS checkout: %s — ₹%.2f (%d items)", txn_ref, total, len(receipt_items))

    return {
        "transaction_ref": txn_ref,
        "items": receipt_items,
        "subtotal": total,
        "tax": round(total * 0.18, 2),
        "total": round(total * 1.18, 2),
        "payment_method": txn.payment_method,
        "timestamp": now,
        "note": "DEMO ONLY — inventory not modified",
    }


@router.get("/transactions")
def list_recent_transactions(limit: int = 20):
    """Return recent POS transactions for the receipt history panel."""
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT
                se.transaction_reference,
                se.product_id,
                p.product_name,
                p.sku,
                p.price AS unit_price,
                se.quantity,
                ROUND(p.price * se.quantity, 2) AS line_total,
                se.timestamp
            FROM sales_events se
            JOIN products p ON p.product_id = se.product_id
            WHERE se.transaction_reference LIKE 'POS-%'
            ORDER BY se.timestamp DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()

        # Group by transaction_reference
        txns: dict[str, dict[str, Any]] = {}
        for row in rows:
            ref = row["transaction_reference"]
            if ref not in txns:
                txns[ref] = {
                    "transaction_ref": ref,
                    "timestamp": row["timestamp"],
                    "items": [],
                    "total": 0.0,
                }
            txns[ref]["items"].append({
                "product_name": row["product_name"],
                "sku": row["sku"],
                "unit_price": float(row["unit_price"]),
                "quantity": int(row["quantity"]),
                "line_total": float(row["line_total"]),
            })
            txns[ref]["total"] += float(row["line_total"])

        for t in txns.values():
            t["total"] = round(t["total"], 2)

        return list(txns.values())
