# Frontend API Gaps Analysis

The Dashboard, Inventory, and Alerts pages are fully functional and integrated with real backend APIs and WebSocket streams.

The `Analytics`, `Zones`, and `Settings` pages currently have placeholders. Based on the backend implementation, here are the exact APIs needed to build these pages, and any missing API gaps that need to be created in the backend.

## 1. Analytics Page

**Available Data:**
- The backend stores historical aggregated data in `occupancy_snapshots`.
- The backend stores individual positions in `movement_positions`.
- The backend stores sales data in `sales`.

**Required APIs to Build Analytics:**
- `GET /api/analytics/footfall`: To fetch historical `occupancy_snapshots` over a date range (e.g., today, this week).
- `GET /api/analytics/heatmap`: To fetch aggregated density maps from `movement_positions` over a time window.
- `GET /api/analytics/sales`: To fetch aggregated sales metrics over a date range.

**Current Gaps:**
- **GAP 1:** There are NO endpoints in the backend to query `occupancy_snapshots`, `movement_positions`, or `sales` for historical charts. We currently only have `GET /api/events` and live WebSocket streams. We must build historical `GET /api/analytics/*` endpoints.

## 2. Zones Page

**Available Data:**
- `GET /api/zones`: Lists all defined store zones (checkout, shelf, entry, exit).
- `POST /api/zones`: Create new zones.
- `PATCH /api/zones/{id}`: Update zone ROI coordinates.

**Required APIs to Build Zones:**
- All CRUD operations are currently satisfied by `app/api/routes/zones.py`.

**Current Gaps:**
- None. The APIs exist to draw and manage ROIs on a floorplan.

## 3. Settings Page

**Available Data:**
- `GET /api/system/health`: System health, uptime, pipeline status.
- `GET /api/system/runtime`: Current runtime variables.

**Required APIs to Build Settings:**
- Need an endpoint to fetch and update `app/core/config.py` settings dynamically (e.g., toggling features, updating thresholds).

**Current Gaps:**
- **GAP 2:** There is no `PATCH /api/system/config` endpoint to persist settings changes (e.g., `confidence_threshold`, `occupancy_log_interval_seconds`) across reboots.
