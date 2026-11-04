-- SQLite does not support ALTER TABLE DROP CONSTRAINT.
-- We must copy the table, drop the old one, and rename the new one.

CREATE TABLE thresholds_new (
    threshold_id INTEGER PRIMARY KEY AUTOINCREMENT,
    threshold_name TEXT NOT NULL UNIQUE,
    threshold_type TEXT NOT NULL UNIQUE, -- enforce uniqueness on the type/key
    threshold_value REAL NOT NULL,
    unit TEXT,
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Copy existing data
INSERT INTO thresholds_new (threshold_id, threshold_name, threshold_type, threshold_value, unit, is_active, updated_at)
SELECT threshold_id, threshold_name, threshold_type, threshold_value, unit, is_active, updated_at
FROM thresholds;

-- Drop old table
DROP TABLE thresholds;

-- Rename new table
ALTER TABLE thresholds_new RENAME TO thresholds;

-- Insert missing config values (if not already there)
INSERT OR IGNORE INTO thresholds (threshold_name, threshold_type, threshold_value, unit)
VALUES
('Confidence Threshold', 'confidence_threshold', 0.30, 'probability'),
('Occupancy Log Interval', 'occupancy_log_interval_seconds', 10, 'seconds'),
('Queue Arrival Window', 'queue_arrival_window', 60, 'seconds'),
('Queue Service Window', 'queue_service_window', 60, 'seconds');
