PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS zones (
    zone_id INTEGER PRIMARY KEY AUTOINCREMENT,
    zone_name TEXT NOT NULL UNIQUE,
    zone_type TEXT NOT NULL
        CHECK (zone_type IN ('entry','exit','dwell','checkout','shelf')),
    roi_coordinates TEXT NOT NULL,
    threshold_value REAL,
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0,1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
    product_id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT NOT NULL UNIQUE,
    product_name TEXT NOT NULL,
    category TEXT,
    description TEXT,
    price REAL NOT NULL DEFAULT 0
        CHECK (price >= 0),
    reorder_level INTEGER NOT NULL DEFAULT 5
        CHECK (reorder_level >= 0),
    expected_shelf_quantity INTEGER NOT NULL DEFAULT 0
        CHECK (expected_shelf_quantity >= 0),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0,1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory (
    inventory_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    shelf_zone_id INTEGER NOT NULL,
    expected_qty INTEGER NOT NULL DEFAULT 0
        CHECK (expected_qty >= 0),
    current_qty INTEGER NOT NULL DEFAULT 0
        CHECK (current_qty >= 0),
    current_status TEXT NOT NULL DEFAULT 'in_stock'
        CHECK (current_status IN ('in_stock','low','out')),
    last_updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    FOREIGN KEY (shelf_zone_id) REFERENCES zones(zone_id) ON DELETE RESTRICT,
    UNIQUE(product_id, shelf_zone_id)
);

CREATE TABLE IF NOT EXISTS stock_movements (
    movement_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    movement_type TEXT NOT NULL
        CHECK (movement_type IN
            ('restock','sale','manual_adjustment','shelf_removal','unknown')),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    previous_qty INTEGER NOT NULL CHECK (previous_qty >= 0),
    new_qty INTEGER NOT NULL CHECK (new_qty >= 0),
    reference_id TEXT,
    source TEXT NOT NULL DEFAULT 'system',
    timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shelf_observations (
    observation_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    zone_id INTEGER NOT NULL,
    detected_qty INTEGER NOT NULL CHECK (detected_qty >= 0),
    confidence REAL CHECK (
        confidence IS NULL OR (confidence >= 0 AND confidence <= 1)
    ),
    observation_type TEXT NOT NULL DEFAULT 'vision',
    timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    FOREIGN KEY (zone_id) REFERENCES zones(zone_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sales_events (
    sale_event_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    transaction_reference TEXT,
    timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS events (
    event_id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL
        CHECK (
            event_type IN (
                'entry','exit','dwell','queue_count',
                'stock_alert','theft_flag','restock','inventory_update'
            )
        ),
    zone_id INTEGER,
    product_id INTEGER,
    value REAL,
    metadata TEXT,
    alert_status TEXT NOT NULL DEFAULT 'active'
        CHECK (alert_status IN ('active', 'acknowledged', 'resolved')),
    timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (zone_id) REFERENCES zones(zone_id) ON DELETE SET NULL,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS thresholds (
    threshold_id INTEGER PRIMARY KEY AUTOINCREMENT,
    threshold_name TEXT NOT NULL UNIQUE,
    threshold_type TEXT NOT NULL UNIQUE,
    threshold_value REAL NOT NULL,
    unit TEXT,
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0,1)),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================
-- 7A. MOVEMENT POSITIONS
-- =========================================================

CREATE TABLE IF NOT EXISTS movement_positions (
    position_id INTEGER PRIMARY KEY AUTOINCREMENT,
    anonymous_track_id INTEGER NOT NULL,
    x REAL NOT NULL,
    y REAL NOT NULL,
    timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================
-- 7B. OCCUPANCY SNAPSHOTS
-- =========================================================

CREATE TABLE IF NOT EXISTS occupancy_snapshots (
    snapshot_id INTEGER PRIMARY KEY AUTOINCREMENT,
    occupancy INTEGER NOT NULL CHECK (occupancy >= 0),
    total_entries INTEGER NOT NULL CHECK (total_entries >= 0),
    total_exits INTEGER NOT NULL CHECK (total_exits >= 0),
    timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_inventory_product
ON inventory(product_id);

CREATE INDEX IF NOT EXISTS idx_inventory_status
ON inventory(current_status);

CREATE INDEX IF NOT EXISTS idx_inventory_zone
ON inventory(shelf_zone_id);

CREATE INDEX IF NOT EXISTS idx_movements_product_time
ON stock_movements(product_id, timestamp);

CREATE INDEX IF NOT EXISTS idx_observations_product_time
ON shelf_observations(product_id, timestamp);


CREATE INDEX IF NOT EXISTS idx_positions_time
ON movement_positions(timestamp);

CREATE INDEX IF NOT EXISTS idx_positions_track_time
ON movement_positions(anonymous_track_id, timestamp);

CREATE INDEX IF NOT EXISTS idx_occupancy_time
ON occupancy_snapshots(timestamp);

CREATE INDEX IF NOT EXISTS idx_events_type_time
ON events(event_type, timestamp);

CREATE INDEX IF NOT EXISTS idx_events_product_time
ON events(product_id, timestamp);

CREATE INDEX IF NOT EXISTS idx_sales_product_time
ON sales_events(product_id, timestamp);
