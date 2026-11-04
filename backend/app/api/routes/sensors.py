from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
import logging
from typing import Any

from app.core.database import db_session
from app.services import stock_service
from app.api.ws import manager

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/sensors", tags=["Sensors"])
class UltrasonicSensorData(BaseModel):
    sensor_id: str
    product_id: int
    shelf_zone_id: int
    is_present: bool

@router.post("/ultrasonic")
def update_shelf_status(data: UltrasonicSensorData):
    """
    Receive sensor state from Raspberry Pi.
    Updates the inventory to 1 (if present) or 0 (if taken).
    """
    with db_session() as db:
        row = stock_service.get_inventory_row(db, data.product_id, data.shelf_zone_id)
        if not row:
            raise HTTPException(status_code=404, detail="Inventory record not found for given product and zone")
        
        inventory_id = row["inventory_id"]
        new_qty = 1 if data.is_present else 0
        current_qty = int(row["current_qty"])
        
        # Only update if the state has changed
        if new_qty != current_qty:
            try:
                update_result = stock_service.update_inventory_quantity(
                    conn=db,
                    inventory_id=inventory_id,
                    new_qty=new_qty,
                    movement_type="sale" if new_qty < current_qty else "restock",
                    source=f"sensor_{data.sensor_id}"
                )
                
                # Broadcast the update via WebSockets
                manager.broadcast_from_thread({
                    "type": "inventory_update",
                    "data": update_result
                })
                
                return {"status": "success", "message": "Inventory updated", "data": update_result}
            except Exception as e:
                logger.error(f"Failed to update inventory from sensor: {e}")
                raise HTTPException(status_code=500, detail="Internal server error")
        
        return {"status": "unchanged", "message": "State is already up to date"}
