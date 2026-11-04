from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class ProductCreate(BaseModel):
    sku: str = Field(min_length=1, max_length=100)
    product_name: str = Field(min_length=1, max_length=200)
    category: str | None = Field(default=None, max_length=100)
    description: str | None = None
    price: float = Field(default=0, ge=0)
    reorder_level: int = Field(default=5, ge=0)
    expected_shelf_quantity: int = Field(default=0, ge=0)


class ProductUpdate(BaseModel):
    sku: str | None = Field(default=None, min_length=1, max_length=100)
    product_name: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, max_length=100)
    description: str | None = None
    price: float | None = Field(default=None, ge=0)
    reorder_level: int | None = Field(default=None, ge=0)
    expected_shelf_quantity: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


class ZoneCreate(BaseModel):
    zone_name: str = Field(min_length=1, max_length=100)
    zone_type: Literal["entry", "exit", "dwell", "checkout", "shelf"]
    roi_coordinates: Any
    threshold_value: float | None = None


class ZoneUpdate(BaseModel):
    zone_name: str | None = Field(default=None, min_length=1, max_length=100)
    zone_type: Literal["entry", "exit", "dwell", "checkout", "shelf"] | None = None
    roi_coordinates: Any | None = None
    threshold_value: float | None = None
    is_active: bool | None = None


class InventoryCreate(BaseModel):
    product_id: int = Field(gt=0)
    shelf_zone_id: int = Field(gt=0)
    expected_qty: int = Field(default=0, ge=0)
    current_qty: int = Field(default=0, ge=0)


class InventoryUpdate(BaseModel):
    expected_qty: int | None = Field(default=None, ge=0)
    current_qty: int | None = Field(default=None, ge=0)
    shelf_zone_id: int | None = Field(default=None, gt=0)


class StockAdjustment(BaseModel):
    quantity: int = Field(gt=0)
    movement_type: Literal[
        "restock", "sale", "manual_adjustment", "shelf_removal", "unknown"
    ] = "manual_adjustment"
    reference_id: str | None = None
    source: str = Field(default="manual", max_length=100)


class ShelfObservationCreate(BaseModel):
    product_id: int = Field(gt=0)
    zone_id: int = Field(gt=0)
    detected_qty: int = Field(ge=0)
    confidence: float | None = Field(default=None, ge=0, le=1)
    observation_type: str = Field(default="vision", max_length=50)


class SaleCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0)
    transaction_reference: str | None = Field(default=None, max_length=100)


class EventCreate(BaseModel):
    event_type: Literal[
        "entry", "exit", "dwell", "queue_count", 
        "stock_alert", "theft_flag", "restock", "inventory_update"
    ]
    zone_id: int | None = None
    product_id: int | None = None
    value: float | None = None
    metadata: dict[str, Any] | None = None


class PositionCreate(BaseModel):
    anonymous_track_id: int
    x: float
    y: float

class SystemConfigUpdate(BaseModel):
    confidence_threshold: float | None = Field(default=None, ge=0.0, le=1.0)
    occupancy_log_interval_seconds: float | None = Field(default=None, gt=0)
    queue_arrival_window: float | None = Field(default=None, gt=0)
    queue_service_window: float | None = Field(default=None, gt=0)
    theft_review_window_seconds: int | None = Field(default=None, gt=0)

