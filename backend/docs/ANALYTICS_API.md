# RetailSense Analytics API

The Analytics API provides read-only endpoints for historical data analysis and visualizations, separating operational queries from telemetry recording.

## `GET /api/analytics/footfall`
Returns the count of `entry` and `exit` events aggregated over a time window.

**Query Parameters:**
- `start` (string, optional): ISO datetime. Defaults to 7 days ago.
- `end` (string, optional): ISO datetime. Defaults to now.
- `interval` (string, optional): Aggregation bucket size (`minute`, `hour`, `day`). Defaults to `hour`.

**Response Format:**
```json
{
  "data": [
    {
      "bucket": "2023-10-01 10:00:00",
      "entries": 45,
      "exits": 40
    }
  ]
}
```

## `GET /api/analytics/occupancy`
Returns the maximum and average store occupancy over a time window based on periodic `occupancy_snapshots`.

**Query Parameters:**
- `start` (string, optional): ISO datetime.
- `end` (string, optional): ISO datetime.
- `interval` (string, optional): Aggregation bucket size.

**Response Format:**
```json
{
  "data": [
    {
      "bucket": "2023-10-01 10:00:00",
      "max_occupancy": 15,
      "avg_occupancy": 8.5
    }
  ]
}
```

## `GET /api/analytics/heatmap`
Returns aggregated spatial movement intensities over a grid (rounded to 2 decimal places for x/y).

**Query Parameters:**
- `start` (string, optional): ISO datetime.
- `end` (string, optional): ISO datetime.

**Response Format:**
```json
{
  "data": [
    {
      "grid_x": 10.55,
      "grid_y": -5.33,
      "intensity": 450
    }
  ]
}
```

## `GET /api/analytics/sales`
Returns a unified view of sales metrics including timeseries revenue/counts, total summary metrics, and a top-product leaderboard.

**Query Parameters:**
- `start` (string, optional): ISO datetime. Defaults to 30 days ago.
- `end` (string, optional): ISO datetime. Defaults to now.
- `interval` (string, optional): Aggregation bucket size (`hour`, `day`). Defaults to `day`.

**Response Format:**
```json
{
  "timeseries": [...],
  "totals": {
    "total_revenue": 1450.00,
    "total_items_sold": 45,
    "total_transactions": 20
  },
  "top_products": [...]
}
```

## `GET /api/analytics/zones`
Returns zone-level performance metrics, computing average wait times (checkout zones) and dwell times (dwell/shelf zones).

**Query Parameters:**
- `start` (string, optional): ISO datetime. Defaults to 24 hours ago.
- `end` (string, optional): ISO datetime. Defaults to now.

**Response Format:**
```json
{
  "data": [
    {
      "zone_name": "Checkout 1",
      "zone_type": "checkout",
      "event_count": 140,
      "avg_dwell_time": null,
      "avg_wait_time": 45.5
    }
  ]
}
```
