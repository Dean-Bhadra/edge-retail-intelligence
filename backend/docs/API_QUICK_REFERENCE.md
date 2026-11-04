# API Quick Reference

## System
- `GET /`
- `GET /api/health`
- `GET /api/runtime`
- `WS /ws/live`

## Inventory
- `GET /api/products`
- `POST /api/products`
- `PATCH /api/products/{product_id}`
- `DELETE /api/products/{product_id}`
- `GET /api/zones`
- `POST /api/zones`
- `PATCH /api/zones/{zone_id}`
- `GET /api/inventory`
- `GET /api/inventory/low-stock`
- `GET /api/inventory/out-of-stock`
- `POST /api/inventory`
- `PATCH /api/inventory/{inventory_id}`
- `POST /api/inventory/{inventory_id}/adjust`
- `GET /api/inventory/{inventory_id}/movements`

## CV / Retail analytics
- `POST /api/observations/shelf`
- `GET /api/observations/shelf/{product_id}`
- `POST /api/sales`
- `GET /api/events`
- `GET /api/events/stock-alerts`
- `GET /api/events/shrinkage-risk`

## Prediction / training data
- `GET /api/predictive/stock-depletion/{product_id}`
- `POST /api/training/export/stock`
- `POST /api/training/export/queue`
