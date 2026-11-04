from fastapi import APIRouter, HTTPException, status

from app.core.database import db_session
from app.models.schemas import ProductCreate, ProductUpdate

router = APIRouter(prefix="/api/products", tags=["Products"])


@router.get("")
def list_products(active_only: bool = True):
    with db_session() as conn:
        query = "SELECT * FROM products"
        if active_only:
            query += " WHERE is_active = 1"
        query += " ORDER BY product_name"

        rows = conn.execute(query).fetchall()
        return [dict(row) for row in rows]


@router.get("/{product_id}")
def get_product(product_id: int):
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM products WHERE product_id = ?",
            (product_id,),
        ).fetchone()

        if row is None:
            raise HTTPException(status_code=404, detail="Product not found")

        return dict(row)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_product(payload: ProductCreate):
    with db_session() as conn:
        try:
            cursor = conn.execute(
                """
                INSERT INTO products (
                    sku, product_name, category, description,
                    price, reorder_level, expected_shelf_quantity
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    payload.sku,
                    payload.product_name,
                    payload.category,
                    payload.description,
                    payload.price,
                    payload.reorder_level,
                    payload.expected_shelf_quantity,
                ),
            )
        except Exception as exc:
            if "UNIQUE" in str(exc).upper():
                raise HTTPException(
                    status_code=409,
                    detail="SKU already exists",
                ) from exc
            raise

        row = conn.execute(
            "SELECT * FROM products WHERE product_id = ?",
            (cursor.lastrowid,),
        ).fetchone()

        return dict(row)


@router.patch("/{product_id}")
def update_product(product_id: int, payload: ProductUpdate):
    changes = payload.model_dump(exclude_unset=True)

    if not changes:
        raise HTTPException(
            status_code=400,
            detail="No fields supplied for update",
        )

    allowed = {
        "sku",
        "product_name",
        "category",
        "description",
        "price",
        "reorder_level",
        "expected_shelf_quantity",
        "is_active",
    }

    unknown = set(changes) - allowed
    if unknown:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported fields: {sorted(unknown)}",
        )

    set_clause = ", ".join(f"{field} = ?" for field in changes)
    params = list(changes.values()) + [product_id]

    with db_session() as conn:
        exists = conn.execute(
            "SELECT 1 FROM products WHERE product_id = ?",
            (product_id,),
        ).fetchone()

        if exists is None:
            raise HTTPException(status_code=404, detail="Product not found")

        try:
            conn.execute(
                f"""
                UPDATE products
                SET {set_clause},
                    updated_at = CURRENT_TIMESTAMP
                WHERE product_id = ?
                """,
                params,
            )
        except Exception as exc:
            if "UNIQUE" in str(exc).upper():
                raise HTTPException(
                    status_code=409,
                    detail="SKU already exists",
                ) from exc
            raise

        row = conn.execute(
            "SELECT * FROM products WHERE product_id = ?",
            (product_id,),
        ).fetchone()

        return dict(row)


@router.delete("/{product_id}")
def delete_product(product_id: int):
    with db_session() as conn:
        exists = conn.execute(
            "SELECT 1 FROM products WHERE product_id = ?",
            (product_id,),
        ).fetchone()

        if exists is None:
            raise HTTPException(status_code=404, detail="Product not found")

        # Soft delete preserves historical inventory/events.
        conn.execute(
            """
            UPDATE products
            SET is_active = 0,
                updated_at = CURRENT_TIMESTAMP
            WHERE product_id = ?
            """,
            (product_id,),
        )

        return {
            "product_id": product_id,
            "status": "deactivated",
        }
