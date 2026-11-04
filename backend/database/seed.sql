INSERT OR IGNORE INTO zones
(zone_name, zone_type, roi_coordinates, threshold_value)
VALUES
('Entrance', 'entry',
 '[[50,100],[300,100],[300,500],[50,500]]', NULL),

('Checkout', 'checkout',
 '[[600,100],[900,100],[900,500],[600,500]]', 10),

('Shelf A1', 'shelf',
 '[[100,600],[350,600],[350,800],[100,800]]', NULL),

('Shelf A2', 'shelf',
 '[[400,600],[650,600],[650,800],[400,800]]', NULL);

INSERT OR IGNORE INTO products
(sku, product_name, category, description, price, reorder_level,
 expected_shelf_quantity)
VALUES
('SKU001', 'Coca Cola 500ml', 'Beverages',
 '500 ml soft drink', 40, 5, 10),

('SKU002', 'Parle-G Biscuit', 'Food',
 'Standard biscuit pack', 10, 8, 20),

('SKU003', 'Dove Soap', 'Personal Care',
 'Bath soap', 55, 4, 8),

('SKU004', 'Tata Salt 1kg', 'Grocery',
 '1 kg iodized salt', 30, 5, 12),

('SKU005', 'Maggi 2-Minute Noodles', 'Food',
 'Instant noodles pack', 15, 10, 25);

INSERT OR IGNORE INTO inventory
(product_id, shelf_zone_id, expected_qty, current_qty, current_status)
SELECT product_id,
       (SELECT zone_id FROM zones WHERE zone_name = 'Shelf A1'),
       expected_shelf_quantity,
       expected_shelf_quantity,
       'in_stock'
FROM products
WHERE sku IN ('SKU001','SKU002','SKU004','SKU005');

INSERT OR IGNORE INTO inventory
(product_id, shelf_zone_id, expected_qty, current_qty, current_status)
SELECT product_id,
       (SELECT zone_id FROM zones WHERE zone_name = 'Shelf A2'),
       expected_shelf_quantity,
       expected_shelf_quantity,
       'in_stock'
FROM products
WHERE sku = 'SKU003';

INSERT OR IGNORE INTO thresholds
(threshold_name, threshold_type, threshold_value, unit)
VALUES
('Default Low Stock', 'low_stock', 5, 'units'),
('Queue Warning', 'queue_warning', 5, 'people'),
('Queue Critical', 'queue_critical', 10, 'people'),
('Theft Review Window', 'theft_window', 60, 'seconds'),
('Confidence Threshold', 'confidence_threshold', 0.30, 'probability'),
('Occupancy Log Interval', 'occupancy_log_interval_seconds', 10, 'seconds'),
('Queue Arrival Window', 'queue_arrival_window', 60, 'seconds'),
('Queue Service Window', 'queue_service_window', 60, 'seconds');
