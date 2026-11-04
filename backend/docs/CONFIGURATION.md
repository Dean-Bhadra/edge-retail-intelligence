# RetailSense Configuration Architecture

## Source of Truth
The configuration system for RetailSense is designed to be **dynamic and persistent without mutating source files at runtime**.

1. **Defaults**: Initial fallback values and environment variables are loaded via `app.core.config.Settings`.
2. **Database Overlay**: Upon application startup, `app.services.config_service.load_thresholds_from_db()` pulls active configuration keys from the `thresholds` SQLite table and overwrites the in-memory `Settings` singleton.
3. **Runtime Consistency**: All backend modules reference the `settings` singleton from `app.core.config`.

## Configurable Values
The system exposes several configurable limits and intervals for CV integration and operations:

- `confidence_threshold` (float 0.0 - 1.0): Minimum probability to accept CV detections.
- `occupancy_log_interval_seconds` (int > 0): How often the system saves an aggregated snapshot of `occupancy` to the database.
- `queue_arrival_window` (float > 0): Time window (seconds) to compute average arrival rates for queue prediction.
- `queue_service_window` (float > 0): Time window (seconds) to compute average service rates at checkout.
- `theft_review_window_seconds` (int > 0): Historical time window to verify if missing stock has a matching POS sale.

## The API Contract
Clients MUST manage configuration using the `/api/system/config` endpoint rather than modifying the database directly.

### `GET /api/system/config`
Retrieves the effective runtime configuration.

### `PATCH /api/system/config`
Updates one or more configuration properties. 
- Input is strictly validated using the Pydantic `SystemConfigUpdate` schema.
- Invalid requests (e.g., negative intervals, confidence > 1.0) receive a `422 Unprocessable Entity` response.
- Valid requests immediately upsert into the SQLite `thresholds` table and update the runtime memory object.

## Database Migrations
In Phase 4, the strict `CHECK` constraint on the `threshold_type` column of the `thresholds` table was removed to allow arbitrary configuration keys. The `database/migrations/001_update_thresholds_constraint.sql` script applies this change non-destructively, while `schema.sql` and `seed.sql` were updated for fresh initializations.
