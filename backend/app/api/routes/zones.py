import json

from fastapi import APIRouter, HTTPException, status

from app.core.database import db_session
from app.models.schemas import ZoneCreate, ZoneUpdate

router = APIRouter(prefix="/api/zones", tags=["Zones"])


def decode_zone(row):
    item = dict(row)
    try:
        item["roi_coordinates"] = json.loads(item["roi_coordinates"])
    except (TypeError, json.JSONDecodeError):
        pass
    return item


@router.get("")
def list_zones(active_only: bool = True):
    with db_session() as conn:
        query = "SELECT * FROM zones"
        if active_only:
            query += " WHERE is_active = 1"
        query += " ORDER BY zone_name"

        rows = conn.execute(query).fetchall()
        return [decode_zone(row) for row in rows]


@router.get("/{zone_id}")
def get_zone(zone_id: int):
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM zones WHERE zone_id = ?",
            (zone_id,),
        ).fetchone()

        if row is None:
            raise HTTPException(status_code=404, detail="Zone not found")

        return decode_zone(row)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_zone(payload: ZoneCreate):
    with db_session() as conn:
        exists = conn.execute(
            "SELECT 1 FROM zones WHERE zone_name = ?",
            (payload.zone_name,),
        ).fetchone()

        if exists:
            raise HTTPException(
                status_code=409,
                detail="Zone name already exists",
            )

        cursor = conn.execute(
            """
            INSERT INTO zones (
                zone_name,
                zone_type,
                roi_coordinates,
                threshold_value
            )
            VALUES (?, ?, ?, ?)
            """,
            (
                payload.zone_name,
                payload.zone_type,
                json.dumps(payload.roi_coordinates),
                payload.threshold_value,
            ),
        )

        row = conn.execute(
            "SELECT * FROM zones WHERE zone_id = ?",
            (cursor.lastrowid,),
        ).fetchone()

        return decode_zone(row)


@router.patch("/{zone_id}")
def update_zone(zone_id: int, payload: ZoneUpdate):
    changes = payload.model_dump(exclude_unset=True)

    if not changes:
        raise HTTPException(
            status_code=400,
            detail="No fields supplied for update",
        )

    with db_session() as conn:
        exists = conn.execute(
            "SELECT 1 FROM zones WHERE zone_id = ?",
            (zone_id,),
        ).fetchone()

        if exists is None:
            raise HTTPException(status_code=404, detail="Zone not found")

        if "roi_coordinates" in changes:
            changes["roi_coordinates"] = json.dumps(
                changes["roi_coordinates"]
            )

        set_clause = ", ".join(f"{key} = ?" for key in changes)
        params = list(changes.values()) + [zone_id]

        try:
            conn.execute(
                f"""
                UPDATE zones
                SET {set_clause},
                    updated_at = CURRENT_TIMESTAMP
                WHERE zone_id = ?
                """,
                params,
            )
        except Exception as exc:
            if "UNIQUE" in str(exc).upper():
                raise HTTPException(
                    status_code=409,
                    detail="Zone name already exists",
                ) from exc
            raise

        row = conn.execute(
            "SELECT * FROM zones WHERE zone_id = ?",
            (zone_id,),
        ).fetchone()

        return decode_zone(row)
