-- Procurement and Purchase Order Management System
-- Sample seed data (MySQL 8.x, utf8mb4)
-- 8 suppliers (6 active, 2 inactive)
-- 15 manufacturing products
-- 10 requisitions across all 6 statuses
-- 14 quotations (competing quotes across multiple requisitions)
-- 6 purchase orders across all statuses, including overdue open orders

USE procurement_db;

-- 1. Suppliers (8)
INSERT INTO supplier (supplier_id, supplier_code, company_name, contact_person, email, phone, address, city, status) VALUES
(1, 'SUP-001', 'Apex Steel & Alloys Ltd',       'Rajesh Nair',     'rajesh@apexsteel.example',       '+91-9820112233', '42 Industrial Estate, Phase II',    'Pune',       'ACTIVE'),
(2, 'SUP-002', 'Precision Bearings Corp',       'Meera Kulkarni',  'meera@precisionbearings.example','+91-9845023344', '17 Peenya Manufacturing Zone',      'Bengaluru',  'ACTIVE'),
(3, 'SUP-003', 'Atlas Fasteners & Bolts',       'Vikram Deshmukh', 'vikram@atlasfasteners.example',  '+91-9822034455', '88 Chakan MIDC Road',               'Pune',       'ACTIVE'),
(4, 'SUP-004', 'FlexFlow Hydraulics Pvt Ltd',   'Anita Sharma',    'anita@flexflow.example',         '+91-9811045566', '104 Okhla Industrial Area',         'New Delhi',  'ACTIVE'),
(5, 'SUP-005', 'Kaveri Cutting Tools',          'Suresh Iyer',     'suresh@kavericutting.example',   '+91-9840056677', '25 Ambattur Industrial Estate',     'Chennai',    'ACTIVE'),
(6, 'SUP-006', 'SafeGuard Industrial PPE',      'Priya Menon',     'priya@safeguardppe.example',     '+91-9895067788', '12 Kakkanad Tech Park Road',        'Kochi',      'ACTIVE'),
(7, 'SUP-007', 'Deccan Industrial Lubricants',  'Arjun Rao',       'arjun@deccanlubes.example',      '+91-9849078899', '61 Balanagar Industrial Area',      'Hyderabad',  'INACTIVE'),
(8, 'SUP-008', 'PackRight Corrugated Systems',  'Kavita Joshi',    'kavita@packright.example',       '+91-9825089900', '33 Vatva GIDC Estate',              'Ahmedabad',  'INACTIVE');

-- 2. Products (15)
INSERT INTO product (product_id, sku, product_name, description, unit, standard_price, active) VALUES
(1,  'PRD-STL-001', 'Mild Steel Plate 10mm',          'Hot-rolled IS 2062 structural steel plate, 1250x2500mm', 'sheet', 4850.00, TRUE),
(2,  'PRD-STL-002', 'Stainless Steel Sheet 304 2mm',  'Brushed finish SS 304 sheet for enclosures and panels',  'sheet', 6200.00, TRUE),
(3,  'PRD-BRG-001', 'Deep Groove Ball Bearing 6205',  'Double shielded 25x52x15mm chrome steel bearing',        'pcs',    320.00, TRUE),
(4,  'PRD-BRG-002', 'Tapered Roller Bearing 30206',   'Heavy-duty radial/axial load bearing 30x62x17.25mm',     'pcs',    680.00, TRUE),
(5,  'PRD-FST-001', 'Hex Bolt M12x50 Grade 8.8',      'High tensile zinc-plated hexagonal head bolt',           'box',    450.00, TRUE),
(6,  'PRD-FST-002', 'Nyloc Lock Nut M12',             'Self-locking nylon insert nut, box of 200',              'box',    310.00, TRUE),
(7,  'PRD-HYD-001', 'Hydraulic Hose 1/2" R2AT',       'Double wire braided rubber hydraulic hose, 350 bar',     'meter',  290.00, TRUE),
(8,  'PRD-HYD-002', 'Hydraulic Swivel Elbow 1/2"',    'BSP male to female forged steel 90-degree fitting',      'pcs',    215.00, TRUE),
(9,  'PRD-CUT-001', 'Carbide End Mill 10mm 4-Flute',  'AlTiN coated solid carbide end mill for alloy steels',   'pcs',   1450.00, TRUE),
(10, 'PRD-CUT-002', 'HSS Twist Drill Bit Set 1-13mm', '25-piece ground flute metric drill bit index set',       'set',   1890.00, TRUE),
(11, 'PRD-PPE-001', 'Safety Helmet Class E',          'Ventilated HDPE industrial helmet with ratchet harness', 'pcs',    380.00, TRUE),
(12, 'PRD-PPE-002', 'Cut-Resistant Gloves Level 5',   'HPPE knit liner with nitrile palm coating (pair)',       'pair',   210.00, TRUE),
(13, 'PRD-LUB-001', 'Synthetic Cutting Fluid 20L',    'Semi-synthetic water-soluble CNC machining coolant',     'drum',  4200.00, TRUE),
(14, 'PRD-LUB-002', 'Hydraulic Oil ISO VG 46 (20L)',  'Anti-wear mineral hydraulic oil for presses & lifts',    'drum',  3950.00, TRUE),
(15, 'PRD-PKG-001', 'Heavy-Duty Stretch Wrap 500mm',  '23-micron clear pallet stretch film roll, 2.5 kg',       'roll',   540.00, FALSE);

-- 3. Purchase Requisitions (10 across all statuses)
INSERT INTO purchase_requisition (
    requisition_id, request_number, request_date, required_date,
    department, requested_by, status, remarks,
    product_id, item_description, quantity, estimated_price
) VALUES
(1,  'REQ-2026-0001', '2026-11-18', '2026-12-05', 'Fabrication',  'Rohan Patil',     'APPROVED',  'Urgent frame assembly batch for line A',            1,  'Mild Steel Plate 10mm (1250x2500mm)',       20,  97000.00),
(2,  'REQ-2026-0002', '2026-11-20', '2026-12-10', 'Maintenance',  'Deepa Nair',      'APPROVED',  'Quarterly conveyor overhaul spares',                3,  'Deep Groove Ball Bearing 6205',             100, 32000.00),
(3,  'REQ-2026-0003', '2026-11-24', '2026-12-18', 'Assembly',     'Karthik Subramanian','SUBMITTED','Monthly fastener replenishment',                    5,  'Hex Bolt M12x50 Grade 8.8 (box of 100)',    40,  18000.00),
(4,  'REQ-2026-0004', '2026-11-28', '2026-12-22', 'Hydraulics',   'Manish Gupta',    'SUBMITTED', 'Press #3 line replacement hose run',                7,  'Hydraulic Hose 1/2" R2AT (350 bar)',        60,  17400.00),
(5,  'REQ-2026-0005', '2026-12-02', '2026-12-28', 'CNC Machining','Sneha Verma',     'DRAFT',     'New die-making order tooling prep',                 9,  'Carbide End Mill 10mm 4-Flute',             18,  26100.00),
(6,  'REQ-2026-0006', '2026-12-05', '2026-12-30', 'EHS',          'Neha Kapoor',     'DRAFT',     'New shift onboarding PPE kit stock',                11, 'Safety Helmet Class E (ventilated)',        35,  13300.00),
(7,  'REQ-2026-0007', '2026-11-10', '2026-11-28', 'CNC Machining','Sneha Verma',     'CLOSED',    'Delivered and closed for November cycle',           13, 'Synthetic Cutting Fluid 20L drum',          6,   25200.00),
(8,  'REQ-2026-0008', '2026-11-12', '2026-12-02', 'Fabrication',  'Rohan Patil',     'APPROVED',  'Enclosure sheet stock for export unit',             2,  'Stainless Steel Sheet 304 2mm',             12,  74400.00),
(9,  'REQ-2026-0009', '2026-11-15', '2026-12-01', 'Packaging',    'Amit Sengupta',   'REJECTED',  'Budget deferred to next quarter',                   15, 'Heavy-Duty Stretch Wrap 500mm roll',        50,  27000.00),
(10, 'REQ-2026-0010', '2026-11-22', '2026-12-12', 'Maintenance',  'Deepa Nair',      'CANCELLED', 'Duplicate request consolidated with REQ-2026-0002', 4,  'Tapered Roller Bearing 30206',              25,  17000.00);

-- 4. Quotations (14 total; competing quotes for requisitions 1, 2, 3, 4, and 8)
INSERT INTO quotation (
    quotation_id, quotation_number, supplier_id, requisition_id,
    quotation_date, validity_date, quoted_amount, delivery_days, status
) VALUES
-- Requisition 1 (Mild Steel Plate): 3 competing quotes
(1,  'QT-2026-0001', 1, 1, '2026-11-19', '2026-12-19',  94500.00, 7,  'ACCEPTED'),
(2,  'QT-2026-0002', 2, 1, '2026-11-20', '2026-12-20',  98200.00, 5,  'REJECTED'),
(3,  'QT-2026-0003', 3, 1, '2026-11-20', '2026-12-15',  99800.00, 10, 'REJECTED'),
-- Requisition 2 (Ball Bearings): 3 competing quotes
(4,  'QT-2026-0004', 2, 2, '2026-11-21', '2026-12-21',  30800.00, 6,  'ACCEPTED'),
(5,  'QT-2026-0005', 3, 2, '2026-11-22', '2026-12-22',  32400.00, 4,  'REJECTED'),
(6,  'QT-2026-0006', 5, 2, '2026-11-22', '2026-12-10',  33100.00, 9,  'EXPIRED'),
-- Requisition 3 (Hex Bolts): 3 competing quotes (for live comparison view)
(7,  'QT-2026-0007', 3, 3, '2026-11-26', '2026-12-26',  17200.00, 8,  'UNDER_REVIEW'),
(8,  'QT-2026-0008', 1, 3, '2026-11-27', '2026-12-27',  18500.00, 4,  'RECEIVED'),
(9,  'QT-2026-0009', 5, 3, '2026-11-27', '2026-12-29',  17950.00, 6,  'RECEIVED'),
-- Requisition 4 (Hydraulic Hose): 2 competing quotes
(10, 'QT-2026-0010', 4, 4, '2026-11-30', '2026-12-30',  16600.00, 5,  'UNDER_REVIEW'),
(11, 'QT-2026-0011', 2, 4, '2026-12-01', '2026-12-31',  17850.00, 9,  'RECEIVED'),
-- Requisition 8 (Stainless Steel Sheet): 2 competing quotes
(12, 'QT-2026-0012', 1, 8, '2026-11-14', '2026-12-25',  72500.00, 7,  'ACCEPTED'),
(13, 'QT-2026-0013', 4, 8, '2026-11-15', '2026-12-25',  75900.00, 12, 'REJECTED'),
-- Requisition 7 (Synthetic Cutting Fluid - closed)
(14, 'QT-2026-0014', 6, 7, '2026-11-11', '2026-12-01',  24800.00, 5,  'ACCEPTED');

-- 5. Purchase Orders (6 across statuses; PO-2026-0002 & PO-2026-0003 are overdue relative to 2026-12-20)
INSERT INTO purchase_order (
    purchase_order_id, po_number, supplier_id, requisition_id,
    order_date, expected_delivery_date, total_amount, status
) VALUES
(1, 'PO-2026-0001', 6, 7, '2026-11-12', '2026-11-26', 24800.00, 'RECEIVED'),
(2, 'PO-2026-0002', 1, 1, '2026-11-22', '2026-12-10', 94500.00, 'ISSUED'),
(3, 'PO-2026-0003', 2, 2, '2026-11-24', '2026-12-15', 30800.00, 'PARTIALLY_RECEIVED'),
(4, 'PO-2026-0004', 1, 8, '2026-12-16', '2026-12-24', 72500.00, 'ISSUED'),
(5, 'PO-2026-0005', 4, 4, '2026-12-18', '2026-12-27', 16600.00, 'DRAFT'),
(6, 'PO-2026-0006', 3, 10,'2026-11-23', '2026-12-08', 16900.00, 'CANCELLED');
