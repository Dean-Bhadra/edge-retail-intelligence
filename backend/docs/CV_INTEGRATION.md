# CV Integration Contract

This document defines the exact integration contract for the Raspberry Pi 4B computer-vision pipeline. The backend is responsible for all persistence, business logic, analytics aggregation, prediction, and WebSocket broadcasting. The CV pipeline is strictly a "sensor" that posts detected events to the backend REST API.

## Base URL
`http://<backend-ip>:8000/api`

---

## 1. Person Detection / Line Crossing (Entry, Exit, Dwell)

**Endpoint:** `POST /events`

**Description:** Whenever a person crosses an entry/exit line, or dwells in a region, the CV pipeline submits this event. The backend will automatically aggregate `entry` and `exit` events to calculate store occupancy and push `occupancy_snapshots`.

**Request Schema:**
```json
{
  "event_type": "entry", // "entry", "exit", or "dwell"
  "zone_id": 1, // Optional: The ID of the zone the event happened in
  "metadata": {
    "track_id": 105, // Anonymous tracking ID
    "x": 0.45,
    "y": 0.89,
    "source": "cv_pipeline"
  }
}
```

**Required Fields:** `event_type`
**Optional Fields:** `zone_id`, `product_id`, `value`, `metadata`

**Example Response:**
```json
{
  "status": "success",
  "event_id": 42
}
```

---

## 2. Queue Count Event

**Endpoint:** `POST /events`

**Description:** The CV pipeline periodically estimates queue lengths and wait times and submits them to the backend.

**Request Schema:**
```json
{
  "event_type": "queue_count",
  "zone_id": 2, // The ID of the checkout zone
  "metadata": {
    "queue_length": 4,
    "estimated_wait_time": 120, // seconds
    "source": "cv_pipeline"
  }
}
```

---

## 3. Anonymous Position / Heatmap Event

**Endpoint:** `POST /events/positions`

**Description:** The CV pipeline periodically (e.g., every 15 frames) bulk-submits the exact coordinates of all currently tracked persons to generate heatmaps.

**Request Schema:** Array of Position objects.
```json
[
  {
    "anonymous_track_id": 101,
    "x": 0.55,
    "y": 0.62
  },
  {
    "anonymous_track_id": 102,
    "x": 0.12,
    "y": 0.88
  }
]
```

**Required Fields:** `anonymous_track_id`, `x`, `y` (normalized coordinates 0.0-1.0)

**Example Response:**
```json
{
  "status": "success",
  "count": 2
}
```

---

## 4. Shelf Observation (Stock Update)

**Endpoint:** `POST /observations/shelf`

**Description:** The CV pipeline detects the quantity of a specific SKU on a shelf and reports it. The backend handles updating the inventory, detecting discrepancies, and generating `stock_alert` or `theft_flag` events.

**Request Schema:**
```json
{
  "product_id": 5,
  "zone_id": 3,
  "detected_qty": 12,
  "confidence": 0.95,
  "observation_type": "vision"
}
```

**Required Fields:** `product_id`, `zone_id`, `detected_qty`
**Optional Fields:** `confidence`, `observation_type`

**Example Response:**
```json
{
  "observation_id": 8,
  "inventory": {
    "inventory_id": 5,
    "product_id": 5,
    "previous_qty": 14,
    "current_qty": 12,
    "status": "in_stock",
    "updated_at": "2026-08-30T00:00:00Z"
  },
  "shrinkage_risk": false
}
```

---

## 5. Privacy Constraints
1. **NO Personally Identifiable Information (PII)** is to be transmitted.
2. Only anonymous bounding box coordinates and track IDs (`track_id`, `x`, `y`) are sent.
3. No face images or embeddings are sent to the backend. All processing occurs on the edge device.
