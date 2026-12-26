-- Safe additive migration for Delivery Map & Receiving Plants
-- Does NOT drop any tables. Safe to run on an existing procurement_db.
-- Backfills all 20 suppliers across 14 Indian states, creates 5 delivery_site plants,
-- and assigns delivery_site_id to all existing purchase orders.

USE procurement_db;

-- 1. Delivery Site (Receiving Plants)
CREATE TABLE IF NOT EXISTS delivery_site (
    delivery_site_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name             VARCHAR(150) NOT NULL,
    city             VARCHAR(100) NOT NULL,
    state            VARCHAR(100) NOT NULL,
    latitude         DOUBLE       NOT NULL,
    longitude        DOUBLE       NOT NULL,
    CONSTRAINT uq_delivery_site_name UNIQUE (name),
    INDEX idx_delivery_site_state (state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO delivery_site (delivery_site_id, name, city, state, latitude, longitude) VALUES
(1, 'Pune Heavy Fabrication Plant',    'Pune',       'Maharashtra',   18.5204, 73.8567),
(2, 'Bengaluru Assembly Hub',          'Bengaluru',  'Karnataka',     12.9716, 77.5946),
(3, 'Chennai Tooling & Press Plant',   'Chennai',    'Tamil Nadu',    13.0827, 80.2707),
(4, 'Ahmedabad Packaging & Logistics', 'Ahmedabad',  'Gujarat',       23.0225, 72.5714),
(5, 'Noida Automation Center',         'Noida',      'Uttar Pradesh', 28.5355, 77.3910);

-- 2. Backfill Supplier state, latitude, longitude (spread across 14 distinct Indian states)
UPDATE supplier SET state='Maharashtra',    latitude=18.5204, longitude=73.8567 WHERE supplier_code='SUP-001';
UPDATE supplier SET state='Karnataka',      latitude=12.9716, longitude=77.5946 WHERE supplier_code='SUP-002';
UPDATE supplier SET state='Maharashtra',    latitude=18.7606, longitude=73.8636 WHERE supplier_code='SUP-003';
UPDATE supplier SET state='Delhi',          latitude=28.5355, longitude=77.2720 WHERE supplier_code='SUP-004';
UPDATE supplier SET state='Tamil Nadu',     latitude=13.1143, longitude=80.1548 WHERE supplier_code='SUP-005';
UPDATE supplier SET state='Kerala',         latitude=9.9312,  longitude=76.2673 WHERE supplier_code='SUP-006';
UPDATE supplier SET state='Telangana',      latitude=17.4600, longitude=78.4483 WHERE supplier_code='SUP-007';
UPDATE supplier SET state='Gujarat',        latitude=22.9560, longitude=72.6250 WHERE supplier_code='SUP-008';
UPDATE supplier SET state='Maharashtra',    latitude=18.5089, longitude=73.9259 WHERE supplier_code='SUP-009';
UPDATE supplier SET state='Uttar Pradesh',  latitude=28.5355, longitude=77.3910 WHERE supplier_code='SUP-010';
UPDATE supplier SET state='Karnataka',      latitude=12.8167, longitude=77.6950 WHERE supplier_code='SUP-011';
UPDATE supplier SET state='Maharashtra',    latitude=19.8397, longitude=75.2498 WHERE supplier_code='SUP-012';
UPDATE supplier SET state='Gujarat',        latitude=23.0707, longitude=72.6819 WHERE supplier_code='SUP-013';
UPDATE supplier SET state='West Bengal',    latitude=22.5726, longitude=88.4339 WHERE supplier_code='SUP-014';
UPDATE supplier SET state='Punjab',         latitude=30.9010, longitude=75.8573 WHERE supplier_code='SUP-015';
UPDATE supplier SET state='Rajasthan',      latitude=26.9124, longitude=75.7873 WHERE supplier_code='SUP-016';
UPDATE supplier SET state='Andhra Pradesh', latitude=17.6868, longitude=83.2185 WHERE supplier_code='SUP-017';
UPDATE supplier SET state='Odisha',         latitude=20.2961, longitude=85.8245 WHERE supplier_code='SUP-018';
UPDATE supplier SET state='Madhya Pradesh', latitude=22.6139, longitude=75.6946 WHERE supplier_code='SUP-019';
UPDATE supplier SET state='Haryana',        latitude=28.3563, longitude=76.9370 WHERE supplier_code='SUP-020';

-- 3. Backfill Purchase Orders with delivery_site_id distributed across the 5 plants
UPDATE purchase_order SET delivery_site_id = ((purchase_order_id - 1) % 5) + 1 WHERE delivery_site_id IS NULL;
