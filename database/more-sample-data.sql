-- Procurement and Purchase Order Management System
-- Additive Extended Sample Data (SAFE: uses INSERT IGNORE and code lookups, does NOT wipe existing rows)
-- Adds: +8 suppliers, +15 products, +14 requisitions, +18 quotations, +10 purchase orders
-- Relative to 2026-12-26 for realistic overdue and upcoming 7-day deliveries.

USE procurement_db;

-- 1. Additional Suppliers (8)
INSERT IGNORE INTO supplier (supplier_code, company_name, contact_person, email, phone, address, city, status) VALUES
('SUP-009', 'Bharat Industrial Valves',        'Sanjay Kulkarni',  'sanjay@bharatvalves.example',     '+91-9822110099', '14 Hadapsar Industrial Estate',   'Pune',       'ACTIVE'),
('SUP-010', 'PrimeWeld Consumables Pvt Ltd',   'Ritu Malhotra',    'ritu@primeweld.example',          '+91-9810223344', '72 Noida Phase II',               'Noida',      'ACTIVE'),
('SUP-011', 'ElectroDrive Motors & Controls',  'Harish Shetty',    'harish@electrodrive.example',     '+91-9844332211', '9 Bommasandra Industrial Area',   'Bengaluru',  'ACTIVE'),
('SUP-012', 'SealTech Gaskets & O-Rings',      'Pooja Deshpande',  'pooja@sealtech.example',          '+91-9823445566', '31 Waluj MIDC Sector E',          'Aurangabad', 'ACTIVE'),
('SUP-013', 'VayuAir Pneumatics Ltd',          'Nikhil Verma',     'nikhil@vayuair.example',          '+91-9898556677', '48 Naroda GIDC Estate',           'Ahmedabad',  'ACTIVE'),
('SUP-014', 'MetroCables & Harnessing',        'Swati Chatterjee', 'swati@metrocables.example',       '+91-9830667788', '19 Salt Lake Industrial Sector',  'Kolkata',    'ACTIVE'),
('SUP-015', 'HydroGauge Instrumentation',      'Karan Bhatia',     'karan@hydrogauge.example',        '+91-9814778899', '55 Focal Point Phase V',          'Ludhiana',   'INACTIVE'),
('SUP-016', 'Nordic Belt & Conveyor Co',       'Meenal Joshi',     'meenal@nordicbelt.example',       '+91-9820889911', '83 Thane Belapur Industrial Rd',  'Navi Mumbai','ACTIVE');

-- 2. Additional Products (15)
INSERT IGNORE INTO product (sku, product_name, description, unit, standard_price, active) VALUES
('PRD-VLV-001', 'SS 316 Ball Valve 2" Flanged',     'Full bore flanged industrial ball valve PN40',          'pcs',    3450.00, TRUE),
('PRD-VLV-002', 'Pressure Relief Valve 1" Brass',   'Adjustable spring-loaded hydraulic relief valve',       'pcs',    1820.00, TRUE),
('PRD-WLD-001', 'MIG Welding Wire ER70S-6 1.2mm',   'Copper-coated solid mild steel welding wire 15kg spool', 'spool',  2150.00, TRUE),
('PRD-WLD-002', 'TIG Tungsten Electrodes 2.4mm',    '2% lanthanated tungsten electrode pack of 10',          'pack',    780.00, TRUE),
('PRD-MTR-001', 'AC Induction Motor 3HP 3-Phase',   'TEFC foot-mounted IE3 efficiency 1440 RPM motor',       'pcs',   14800.00, TRUE),
('PRD-MTR-002', 'VFD Frequency Inverter 2.2kW',     'Variable frequency drive 415V 3-phase input',           'pcs',   18500.00, TRUE),
('PRD-GSK-001', 'Spiral Wound Gasket 2" Class 300', 'SS 316 winding with flexible graphite filler',          'pcs',     260.00, TRUE),
('PRD-GSK-002', 'Viton O-Ring Assortment Kit',      'Metric fluoroelastomer chemical-resistant 382-pc kit',  'kit',    2490.00, TRUE),
('PRD-PNE-001', 'Pneumatic Cylinder 50x100mm',      'Double acting magnetic aluminum air cylinder ISO',      'pcs',    2750.00, TRUE),
('PRD-PNE-002', 'Air Filter Regulator Lubricator',  '1/2" BSP FRL unit with pressure gauge & auto drain',    'set',    1980.00, TRUE),
('PRD-CBL-001', 'Armoured Power Cable 4C x 6sqmm',  'XLPE insulated copper armoured industrial cable',       'meter',   420.00, TRUE),
('PRD-CBL-002', 'Control Cable 6C x 1.5sqmm',       'Shielded flexible PVC control cable for panels',        'meter',   165.00, TRUE),
('PRD-GAG-001', 'Glycerin Pressure Gauge 0-400bar', '100mm dial SS case bottom entry 1/2" BSP',              'pcs',     890.00, TRUE),
('PRD-BLT-001', 'V-Belt Section B-68 Classic',      'Oil & heat resistant wrapped rubber V-belt',            'pcs',     390.00, TRUE),
('PRD-PKG-002', 'Heavy-Duty Wooden Pallet 1200x1000','ISPM-15 heat-treated export shipping pallet',          'pcs',    1150.00, TRUE);

-- 3. Additional Purchase Requisitions (14 across all statuses)
INSERT IGNORE INTO purchase_requisition (
    request_number, request_date, required_date, department, requested_by, status, remarks,
    product_id, item_description, quantity, estimated_price
) VALUES
('REQ-2026-0012', '2026-11-28', '2026-12-18', 'Utilities',      'Ramesh Iyer',      'APPROVED',  'Main cooling header replacement valves',         (SELECT product_id FROM product WHERE sku='PRD-VLV-001'), 'SS 316 Ball Valve 2" Flanged',          12,  41400.00),
('REQ-2026-0013', '2026-12-01', '2026-12-20', 'Welding Shop',   'Akash Tiwari',     'APPROVED',  'Fabrication bay quarterly wire stock',           (SELECT product_id FROM product WHERE sku='PRD-WLD-001'), 'MIG Welding Wire ER70S-6 1.2mm (15kg)', 25,  53750.00),
('REQ-2026-0014', '2026-12-03', '2026-12-24', 'Automation',     'Divya Menon',      'APPROVED',  'Line 2 conveyor upgrade drive motors',           (SELECT product_id FROM product WHERE sku='PRD-MTR-001'), 'AC Induction Motor 3HP 3-Phase',         4,  59200.00),
('REQ-2026-0015', '2026-12-05', '2026-12-28', 'Automation',     'Divya Menon',      'APPROVED',  'Speed control Retrofit for Mixer #4',            (SELECT product_id FROM product WHERE sku='PRD-MTR-002'), 'VFD Frequency Inverter 2.2kW',           3,  55500.00),
('REQ-2026-0016', '2026-12-08', '2027-01-02', 'Maintenance',    'Deepa Nair',       'SUBMITTED', 'Annual shutdown flange gasket stock',            (SELECT product_id FROM product WHERE sku='PRD-GSK-001'), 'Spiral Wound Gasket 2" Class 300',      80,  20800.00),
('REQ-2026-0017', '2026-12-10', '2027-01-05', 'Pneumatics',     'Sandeep Rao',      'SUBMITTED', 'Packaging clamp actuator replacements',          (SELECT product_id FROM product WHERE sku='PRD-PNE-001'), 'Pneumatic Cylinder 50x100mm',           10,  27500.00),
('REQ-2026-0018', '2026-12-11', '2027-01-06', 'Electrical',     'Meera Joshi',      'SUBMITTED', 'Sub-panel feeder cabling for bay 3',             (SELECT product_id FROM product WHERE sku='PRD-CBL-001'), 'Armoured Power Cable 4C x 6sqmm',      120,  50400.00),
('REQ-2026-0019', '2026-12-14', '2027-01-08', 'Assembly',       'Karthik Subramanian','SUBMITTED','Air station FRL unit refresh',                   (SELECT product_id FROM product WHERE sku='PRD-PNE-002'), 'Air Filter Regulator Lubricator 1/2"',  15,  29700.00),
('REQ-2026-0020', '2026-12-16', '2027-01-12', 'Dispatch',       'Amit Sengupta',    'DRAFT',     'Q1 export shipment pallet order',                (SELECT product_id FROM product WHERE sku='PRD-PKG-002'), 'Heavy-Duty Wooden Pallet 1200x1000',    40,  46000.00),
('REQ-2026-0021', '2026-12-18', '2027-01-15', 'Maintenance',    'Deepa Nair',       'DRAFT',     'Spare drive belts for compressor bank',          (SELECT product_id FROM product WHERE sku='PRD-BLT-001'), 'V-Belt Section B-68 Classic',           30,  11700.00),
('REQ-2026-0022', '2026-12-19', '2027-01-18', 'Hydraulics',     'Manish Gupta',     'DRAFT',     'Test bench high-pressure gauge kit',             (SELECT product_id FROM product WHERE sku='PRD-GAG-001'), 'Glycerin Pressure Gauge 0-400bar',      16,  14240.00),
('REQ-2026-0023', '2026-11-05', '2026-11-25', 'Electrical',     'Meera Joshi',      'CLOSED',    'Completed panel wiring batch',                   (SELECT product_id FROM product WHERE sku='PRD-CBL-002'), 'Control Cable 6C x 1.5sqmm',           200,  33000.00),
('REQ-2026-0024', '2026-11-19', '2026-12-08', 'Welding Shop',   'Akash Tiwari',     'REJECTED',  'Excess stock already available in store B',      (SELECT product_id FROM product WHERE sku='PRD-WLD-002'), 'TIG Tungsten Electrodes 2.4mm',         20,  15600.00),
('REQ-2026-0025', '2026-11-26', '2026-12-15', 'Maintenance',    'Ramesh Iyer',      'CANCELLED', 'Replaced by consolidated annual contract',       (SELECT product_id FROM product WHERE sku='PRD-GSK-002'), 'Viton O-Ring Assortment Kit',            8,  19920.00);

-- 4. Additional Quotations (18 competing bids)
INSERT IGNORE INTO quotation (
    quotation_number, supplier_id, requisition_id, quotation_date, validity_date, quoted_amount, delivery_days, status
) VALUES
-- REQ-2026-0012 (Ball Valves)
('QT-2026-0015', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-009'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0012'), '2026-11-30', '2026-12-30', 39800.00, 6,  'ACCEPTED'),
('QT-2026-0016', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-004'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0012'), '2026-12-01', '2026-12-31', 42600.00, 4,  'REJECTED'),
-- REQ-2026-0013 (MIG Welding Wire)
('QT-2026-0017', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-010'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0013'), '2026-12-02', '2027-01-02', 51500.00, 5,  'ACCEPTED'),
('QT-2026-0018', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-001'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0013'), '2026-12-03', '2027-01-03', 54200.00, 8,  'REJECTED'),
-- REQ-2026-0014 (3HP Motors)
('QT-2026-0019', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-011'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0014'), '2026-12-05', '2027-01-05', 56800.00, 10, 'ACCEPTED'),
('QT-2026-0020', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-014'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0014'), '2026-12-06', '2027-01-06', 61200.00, 7,  'REJECTED'),
-- REQ-2026-0015 (VFD Inverters)
('QT-2026-0021', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-011'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0015'), '2026-12-07', '2027-01-07', 53900.00, 9,  'ACCEPTED'),
('QT-2026-0022', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-014'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0015'), '2026-12-08', '2027-01-08', 56400.00, 6,  'REJECTED'),
-- REQ-2026-0016 (Gaskets — live comparison)
('QT-2026-0023', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-012'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0016'), '2026-12-10', '2027-01-10', 19400.00, 5,  'UNDER_REVIEW'),
('QT-2026-0024', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-003'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0016'), '2026-12-11', '2027-01-11', 20900.00, 3,  'RECEIVED'),
('QT-2026-0025', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-009'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0016'), '2026-12-11', '2027-01-15', 21200.00, 7,  'RECEIVED'),
-- REQ-2026-0017 (Pneumatic Cylinders — live comparison)
('QT-2026-0026', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-013'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0017'), '2026-12-12', '2027-01-12', 26200.00, 6,  'UNDER_REVIEW'),
('QT-2026-0027', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-004'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0017'), '2026-12-13', '2027-01-13', 28400.00, 4,  'RECEIVED'),
-- REQ-2026-0018 (Armoured Cables — live comparison)
('QT-2026-0028', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-014'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0018'), '2026-12-14', '2027-01-14', 48900.00, 7,  'UNDER_REVIEW'),
('QT-2026-0029', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-011'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0018'), '2026-12-15', '2027-01-15', 51200.00, 5,  'RECEIVED'),
-- REQ-2026-0019 (FRL Units)
('QT-2026-0030', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-013'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0019'), '2026-12-16', '2027-01-16', 28200.00, 6,  'RECEIVED'),
('QT-2026-0031', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-016'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0019'), '2026-12-16', '2027-01-20', 29800.00, 4,  'RECEIVED'),
-- REQ-2026-0023 (Control Cable — closed)
('QT-2026-0032', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-014'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0023'), '2026-11-08', '2026-12-08', 31800.00, 5,  'ACCEPTED');

-- 5. Additional Purchase Orders (10 across statuses; includes overdue & upcoming 7-day deliveries from 2026-12-26)
INSERT IGNORE INTO purchase_order (
    po_number, supplier_id, requisition_id, order_date, expected_delivery_date, total_amount, status
) VALUES
('PO-2026-0007', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-009'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0012'), '2026-12-02', '2026-12-19', 39800.00, 'ISSUED'),              -- overdue
('PO-2026-0008', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-010'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0013'), '2026-12-04', '2026-12-22', 51500.00, 'PARTIALLY_RECEIVED'),  -- overdue
('PO-2026-0009', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-011'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0014'), '2026-12-14', '2026-12-28', 56800.00, 'ISSUED'),              -- upcoming (2d)
('PO-2026-0010', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-011'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0015'), '2026-12-18', '2026-12-30', 53900.00, 'ISSUED'),              -- upcoming (4d)
('PO-2026-0011', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-012'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0016'), '2026-12-20', '2027-01-01', 19400.00, 'PARTIALLY_RECEIVED'),  -- upcoming (6d)
('PO-2026-0012', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-013'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0017'), '2026-12-22', '2027-01-08', 26200.00, 'DRAFT'),
('PO-2026-0013', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-014'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0018'), '2026-12-23', '2027-01-10', 48900.00, 'DRAFT'),
('PO-2026-0014', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-014'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0023'), '2026-11-10', '2026-11-24', 31800.00, 'RECEIVED'),
('PO-2026-0015', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-016'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0019'), '2026-12-19', '2027-01-02', 29800.00, 'ISSUED'),              -- upcoming (7d)
('PO-2026-0016', (SELECT supplier_id FROM supplier WHERE supplier_code='SUP-005'), (SELECT requisition_id FROM purchase_requisition WHERE request_number='REQ-2026-0024'), '2026-11-21', '2026-12-05', 15200.00, 'CANCELLED');
