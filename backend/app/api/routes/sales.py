from fastapi import APIRouter, HTTPException, status

from app.core.database import db_session
from app.models.schemas import SaleCreate
from app.services.stock_service import (
    apply_manual_adjustment,
    create_event,
)

router = APIRouter(prefix="/api/sales", tags=["Sales"])


@router.post("", status_code=status.HTTP_201_CREATED)
def record_sale(payload: SaleCreate):
    with db_session() as conn:
        product = conn.execute(
            """
            SELECT product_id
            FROM products
            WHERE product_id = ?
              AND is_active = 1
            """,
            (payload.product_id,),
        ).fetchone()

        if product is None:
            raise HTTPException(status_code=404, detail="Product not found")

        conn.execute(
            """
            INSERT INTO sales_events (
                product_id,
                quantity,
                transaction_reference
            )
            VALUES (?, ?, ?)
            """,
            (
                payload.product_id,
                payload.quantity,
                payload.transaction_reference,
            ),
        )

        create_event(
            conn,
            "inventory_update",
            None,
            payload.product_id,
            float(-payload.quantity),
            {
                "source": "pos_or_manual_sale_event",
                "transaction_reference": payload.transaction_reference,
            },
        )

        # If a single product has exactly one inventory location, update it
        # automatically. If it exists on multiple shelves, the API stores the
        # sales event but leaves allocation to a later POS/inventory policy.
        locations = conn.execute(
            """
            SELECT inventory_id
            FROM inventory
            WHERE product_id = ?
            """,
            (payload.product_id,),
        ).fetchall()

        if len(locations) == 1:
            result = apply_manual_adjustment(
                conn=conn,
                inventory_id=int(locations[0]["inventory_id"]),
                quantity_delta=-payload.quantity,
                movement_type="sale",
                source="sales_api",
                reference_id=payload.transaction_reference,
            )
        else:
            result = {
                "inventory_updated": False,
                "reason": (
                    "Product has zero or multiple shelf locations; "
                    "recorded sale event without shelf allocation."
                ),
            }

        return {
            "product_id": payload.product_id,
            "quantity": payload.quantity,
            "transaction_reference": payload.transaction_reference,
            "inventory_result": result,
        }
