-- Procurement and Purchase Order Management System
-- Extended Sample Seed Data (MySQL 8.x, utf8mb4)
-- Preserves original seed rows (SUP 1-8, PRD 1-15, REQ 1-10, QT 1-14, PO 1-6)
-- Totals: 20 suppliers, 40 products, 35 requisitions, 60 quotations, 25 purchase orders
-- Date span: Oct 2026 – Feb 2027 (relative to 2026-12-26 for overdue & upcoming 7-day deliveries)
-- Note: Every non-cancelled PO matches its ACCEPTED quotation's supplier_id and quoted_amount.

USE procurement_db;

-- ============================================================
-- 1. Suppliers (20 total: 16 ACTIVE, 4 INACTIVE)
-- ============================================================
INSERT INTO supplier (supplier_id, supplier_code, company_name, contact_person, email, phone, address, city, status) VALUES
(1,  'SUP-001', 'Apex Steel & Alloys Ltd',          'Rajesh Nair',      'rajesh@apexsteel.example',        '+91-9820112233', '42 Industrial Estate, Phase II',   'Pune',        'ACTIVE'),
(2,  'SUP-002', 'Precision Bearings Corp',          'Meera Kulkarni',   'meera@precisionbearings.example', '+91-9845023344', '17 Peenya Manufacturing Zone',     'Bengaluru',   'ACTIVE'),
(3,  'SUP-003', 'Atlas Fasteners & Bolts',          'Vikram Deshmukh',  'vikram@atlasfasteners.example',   '+91-9822034455', '88 Chakan MIDC Road',              'Pune',        'ACTIVE'),
(4,  'SUP-004', 'FlexFlow Hydraulics Pvt Ltd',      'Anita Sharma',     'anita@flexflow.example',          '+91-9811045566', '104 Okhla Industrial Area',        'New Delhi',   'ACTIVE'),
(5,  'SUP-005', 'Kaveri Cutting Tools',             'Suresh Iyer',      'suresh@kavericutting.example',    '+91-9840056677', '25 Ambattur Industrial Estate',    'Chennai',     'ACTIVE'),
(6,  'SUP-006', 'SafeGuard Industrial PPE',         'Priya Menon',      'priya@safeguardppe.example',      '+91-9895067788', '12 Kakkanad Tech Park Road',       'Kochi',       'ACTIVE'),
(7,  'SUP-007', 'Deccan Industrial Lubricants',     'Arjun Rao',        'arjun@deccanlubes.example',       '+91-9849078899', '61 Balanagar Industrial Area',     'Hyderabad',   'INACTIVE'),
(8,  'SUP-008', 'PackRight Corrugated Systems',     'Kavita Joshi',     'kavita@packright.example',        '+91-9825089900', '33 Vatva GIDC Estate',             'Ahmedabad',   'INACTIVE'),
(9,  'SUP-009', 'Bharat Industrial Valves',         'Sanjay Kulkarni',  'sanjay@bharatvalves.example',     '+91-9822110099', '14 Hadapsar Industrial Estate',    'Pune',        'ACTIVE'),
(10, 'SUP-010', 'PrimeWeld Consumables Pvt Ltd',    'Ritu Malhotra',    'ritu@primeweld.example',          '+91-9810223344', '72 Noida Phase II',                'Noida',       'ACTIVE'),
(11, 'SUP-011', 'ElectroDrive Motors & Controls',   'Harish Shetty',    'harish@electrodrive.example',     '+91-9844332211', '9 Bommasandra Industrial Area',    'Bengaluru',   'ACTIVE'),
(12, 'SUP-012', 'SealTech Gaskets & O-Rings',       'Pooja Deshpande',  'pooja@sealtech.example',          '+91-9823445566', '31 Waluj MIDC Sector E',           'Aurangabad',  'ACTIVE'),
(13, 'SUP-013', 'VayuAir Pneumatics Ltd',           'Nikhil Verma',     'nikhil@vayuair.example',          '+91-9898556677', '48 Naroda GIDC Estate',            'Ahmedabad',   'ACTIVE'),
(14, 'SUP-014', 'MetroCables & Harnessing',         'Swati Chatterjee', 'swati@metrocables.example',       '+91-9830667788', '19 Salt Lake Industrial Sector',   'Kolkata',     'ACTIVE'),
(15, 'SUP-015', 'HydroGauge Instrumentation',       'Karan Bhatia',     'karan@hydrogauge.example',        '+91-9814778899', '55 Focal Point Phase V',           'Ludhiana',    'INACTIVE'),
(16, 'SUP-016', 'Nordic Belt & Conveyor Co',        'Meenal Joshi',     'meenal@nordicbelt.example',       '+91-9820889911', '83 Thane Belapur Industrial Rd',   'Navi Mumbai', 'ACTIVE'),
(17, 'SUP-017', 'Surya Foundries & Castings',       'Mahesh Patil',     'mahesh@suryafoundry.example',     '+91-9823011224', '21 Shiroli MIDC',                  'Kolhapur',    'ACTIVE'),
(18, 'SUP-018', 'Indus Coatings & Paints',          'Snehalata Rao',    'sneha@induscoatings.example',     '+91-9845677889', '66 Jigani Industrial Area',        'Bengaluru',   'ACTIVE'),
(19, 'SUP-019', 'Shree Abrasives & Grinding',       'Vivek Tiwari',     'vivek@shreeabrasives.example',    '+91-9826122334', '10 Pithampur Sector III',          'Indore',      'ACTIVE'),
(20, 'SUP-020', 'Omega Packaging Machinery',        'Tarun Kapoor',     'tarun@omegapack.example',         '+91-9811988776', '44 IMT Manesar Sector 7',          'Gurugram',    'INACTIVE');

-- ============================================================
-- 2. Products (40 total)
-- ============================================================
INSERT INTO product (product_id, sku, product_name, description, unit, standard_price, active) VALUES
(1,  'PRD-STL-001', 'Mild Steel Plate 10mm',            'Hot-rolled IS 2062 structural steel plate, 1250x2500mm', 'sheet',  4850.00, TRUE),
(2,  'PRD-STL-002', 'Stainless Steel Sheet 304 2mm',    'Brushed finish SS 304 sheet for enclosures and panels',  'sheet',  6200.00, TRUE),
(3,  'PRD-BRG-001', 'Deep Groove Ball Bearing 6205',    'Double shielded 25x52x15mm chrome steel bearing',        'pcs',     320.00, TRUE),
(4,  'PRD-BRG-002', 'Tapered Roller Bearing 30206',     'Heavy-duty radial/axial load bearing 30x62x17.25mm',     'pcs',     680.00, TRUE),
(5,  'PRD-FST-001', 'Hex Bolt M12x50 Grade 8.8',        'High tensile zinc-plated hexagonal head bolt',           'box',     450.00, TRUE),
(6,  'PRD-FST-002', 'Nyloc Lock Nut M12',               'Self-locking nylon insert nut, box of 200',              'box',     310.00, TRUE),
(7,  'PRD-HYD-001', 'Hydraulic Hose 1/2" R2AT',         'Double wire braided rubber hydraulic hose, 350 bar',     'meter',   290.00, TRUE),
(8,  'PRD-HYD-002', 'Hydraulic Swivel Elbow 1/2"',      'BSP male to female forged steel 90-degree fitting',      'pcs',     215.00, TRUE),
(9,  'PRD-CUT-001', 'Carbide End Mill 10mm 4-Flute',    'AlTiN coated solid carbide end mill for alloy steels',   'pcs',    1450.00, TRUE),
(10, 'PRD-CUT-002', 'HSS Twist Drill Bit Set 1-13mm',   '25-piece ground flute metric drill bit index set',       'set',    1890.00, TRUE),
(11, 'PRD-PPE-001', 'Safety Helmet Class E',            'Ventilated HDPE industrial helmet with ratchet harness', 'pcs',     380.00, TRUE),
(12, 'PRD-PPE-002', 'Cut-Resistant Gloves Level 5',     'HPPE knit liner with nitrile palm coating (pair)',       'pair',    210.00, TRUE),
(13, 'PRD-LUB-001', 'Synthetic Cutting Fluid 20L',      'Semi-synthetic water-soluble CNC machining coolant',     'drum',   4200.00, TRUE),
(14, 'PRD-LUB-002', 'Hydraulic Oil ISO VG 46 (20L)',    'Anti-wear mineral hydraulic oil for presses & lifts',    'drum',   3950.00, TRUE),
(15, 'PRD-PKG-001', 'Heavy-Duty Stretch Wrap 500mm',    '23-micron clear pallet stretch film roll, 2.5 kg',       'roll',    540.00, FALSE),
(16, 'PRD-VLV-001', 'SS 316 Ball Valve 2" Flanged',     'Full bore flanged industrial ball valve PN40',           'pcs',    3450.00, TRUE),
(17, 'PRD-VLV-002', 'Pressure Relief Valve 1" Brass',   'Adjustable spring-loaded hydraulic relief valve',        'pcs',    1820.00, TRUE),
(18, 'PRD-WLD-001', 'MIG Welding Wire ER70S-6 1.2mm',   'Copper-coated solid mild steel welding wire 15kg spool', 'spool',  2150.00, TRUE),
(19, 'PRD-WLD-002', 'TIG Tungsten Electrodes 2.4mm',    '2% lanthanated tungsten electrode pack of 10',           'pack',    780.00, TRUE),
(20, 'PRD-MTR-001', 'AC Induction Motor 3HP 3-Phase',   'TEFC foot-mounted IE3 efficiency 1440 RPM motor',        'pcs',   14800.00, TRUE),
(21, 'PRD-MTR-002', 'VFD Frequency Inverter 2.2kW',     'Variable frequency drive 415V 3-phase input',            'pcs',   18500.00, TRUE),
(22, 'PRD-GSK-001', 'Spiral Wound Gasket 2" Class 300', 'SS 316 winding with flexible graphite filler',           'pcs',     260.00, TRUE),
(23, 'PRD-GSK-002', 'Viton O-Ring Assortment Kit',      'Metric fluoroelastomer chemical-resistant 382-pc kit',   'kit',    2490.00, TRUE),
(24, 'PRD-PNE-001', 'Pneumatic Cylinder 50x100mm',      'Double acting magnetic aluminum air cylinder ISO',       'pcs',    2750.00, TRUE),
(25, 'PRD-PNE-002', 'Air Filter Regulator Lubricator',  '1/2" BSP FRL unit with pressure gauge & auto drain',     'set',    1980.00, TRUE),
(26, 'PRD-CBL-001', 'Armoured Power Cable 4C x 6sqmm',  'XLPE insulated copper armoured industrial cable',        'meter',   420.00, TRUE),
(27, 'PRD-CBL-002', 'Control Cable 6C x 1.5sqmm',       'Shielded flexible PVC control cable for panels',         'meter',   165.00, TRUE),
(28, 'PRD-GAG-001', 'Glycerin Pressure Gauge 0-400bar', '100mm dial SS case bottom entry 1/2" BSP',               'pcs',     890.00, TRUE),
(29, 'PRD-BLT-001', 'V-Belt Section B-68 Classic',      'Oil & heat resistant wrapped rubber V-belt',             'pcs',     390.00, TRUE),
(30, 'PRD-PKG-002', 'Heavy-Duty Wooden Pallet 1200x1000','ISPM-15 heat-treated export shipping pallet',           'pcs',    1150.00, TRUE),
(31, 'PRD-STL-003', 'Aluminum Sheet 6061 3mm',          'T6 tempered structural aluminum sheet 1220x2440mm',      'sheet',  3650.00, TRUE),
(32, 'PRD-FST-003', 'Socket Head Cap Screw M10x40',     'Class 12.9 black oxide alloy steel screw, box of 100',   'box',     520.00, TRUE),
(33, 'PRD-ABR-001', 'Grinding Wheel 180x6mm WA',        'Vitrified aluminum oxide wheel for surface grinding',    'pcs',     240.00, TRUE),
(34, 'PRD-ABR-002', 'Flap Disc 125mm Grit 60',          'Zirconia alumina abrasive flap disc for weld blending',  'pcs',     145.00, TRUE),
(35, 'PRD-PNT-001', 'Epoxy Primer Grey 20L',            'Two-component zinc phosphate anti-corrosion primer',     'drum',   5600.00, TRUE),
(36, 'PRD-PNT-002', 'PU Industrial Enamel 20L',         'Weather-resistant polyurethane topcoat finish',          'drum',   6400.00, TRUE),
(37, 'PRD-CST-001', 'Grey Cast Iron Flange 4" PN16',    'Machined mounting flange for pump manifold',             'pcs',    1320.00, TRUE),
(38, 'PRD-CST-002', 'SG Iron Bearing Housing P208',     'Pillow block cast housing for 40mm shaft',               'pcs',    1680.00, TRUE),
(39, 'PRD-PPE-003', 'Safety Shoes Steel Toe S3',        'Oil-resistant PU sole industrial safety boot',           'pair',   1490.00, TRUE),
(40, 'PRD-PKG-003', 'Steel Strapping Coil 19mm',        'High-tensile waxed black steel strapping 25 kg coil',    'coil',   2850.00, FALSE);

-- ============================================================
-- 3. Purchase Requisitions (35 total across all 6 statuses)
-- ============================================================
INSERT INTO purchase_requisition (
    requisition_id, request_number, request_date, required_date,
    department, requested_by, status, remarks,
    product_id, item_description, quantity, estimated_price
) VALUES
(1,  'REQ-2026-0001', '2026-11-18', '2026-12-05', 'Fabrication',  'Rohan Patil',        'APPROVED',  'Urgent frame assembly batch for line A',            1,  'Mild Steel Plate 10mm (1250x2500mm)',       20,  97000.00),
(2,  'REQ-2026-0002', '2026-11-20', '2026-12-10', 'Maintenance',  'Deepa Nair',         'APPROVED',  'Quarterly conveyor overhaul spares',                3,  'Deep Groove Ball Bearing 6205',             100, 32000.00),
(3,  'REQ-2026-0003', '2026-11-24', '2026-12-18', 'Assembly',     'Karthik Subramanian','SUBMITTED', 'Monthly fastener replenishment',                    5,  'Hex Bolt M12x50 Grade 8.8 (box of 100)',    40,  18000.00),
(4,  'REQ-2026-0004', '2026-11-28', '2026-12-22', 'Hydraulics',   'Manish Gupta',       'SUBMITTED', 'Press #3 line replacement hose run',                7,  'Hydraulic Hose 1/2" R2AT (350 bar)',        60,  17400.00),
(5,  'REQ-2026-0005', '2026-12-02', '2026-12-28', 'CNC Machining','Sneha Verma',        'DRAFT',     'New die-making order tooling prep',                 9,  'Carbide End Mill 10mm 4-Flute',             18,  26100.00),
(6,  'REQ-2026-0006', '2026-12-05', '2026-12-30', 'EHS',          'Neha Kapoor',        'DRAFT',     'New shift onboarding PPE kit stock',                11, 'Safety Helmet Class E (ventilated)',        35,  13300.00),
(7,  'REQ-2026-0007', '2026-11-10', '2026-11-28', 'CNC Machining','Sneha Verma',        'CLOSED',    'Delivered and closed for November cycle',           13, 'Synthetic Cutting Fluid 20L drum',          6,   25200.00),
(8,  'REQ-2026-0008', '2026-11-12', '2026-12-02', 'Fabrication',  'Rohan Patil',        'APPROVED',  'Enclosure sheet stock for export unit',             2,  'Stainless Steel Sheet 304 2mm',             12,  74400.00),
(9,  'REQ-2026-0009', '2026-11-15', '2026-12-01', 'Packaging',    'Amit Sengupta',      'REJECTED',  'Budget deferred to next quarter',                   15, 'Heavy-Duty Stretch Wrap 500mm roll',        50,  27000.00),
(10, 'REQ-2026-0010', '2026-11-22', '2026-12-12', 'Maintenance',  'Deepa Nair',         'CANCELLED', 'Duplicate request consolidated with REQ-2026-0002', 4,  'Tapered Roller Bearing 30206',              25,  17000.00),
(11, 'REQ-2026-0011', '2026-10-08', '2026-10-28', 'Utilities',    'Rohan Patil',        'CLOSED',    'Cooling header valve upgrade completed',            16, 'SS 316 Ball Valve 2" Flanged',              10,  34500.00),
(12, 'REQ-2026-0012', '2026-10-12', '2026-11-02', 'Welding Shop', 'Rohan Patil',        'CLOSED',    'October welding bay consumable order',              18, 'MIG Welding Wire ER70S-6 1.2mm (15kg)',     20,  43000.00),
(13, 'REQ-2026-0013', '2026-10-15', '2026-11-05', 'Automation',   'Deepa Nair',         'CLOSED',    'Conveyor drive replacement batch',                  20, 'AC Induction Motor 3HP 3-Phase',            3,   44400.00),
(14, 'REQ-2026-0014', '2026-10-20', '2026-11-10', 'Electrical',   'Deepa Nair',         'CLOSED',    'Panel feeder wiring complete',                      26, 'Armoured Power Cable 4C x 6sqmm',           100, 42000.00),
(15, 'REQ-2026-0015', '2026-10-25', '2026-11-15', 'Paint Shop',   'Rohan Patil',        'CLOSED',    'Primer restock for chassis line',                   35, 'Epoxy Primer Grey 20L drum',                8,   44800.00),
(16, 'REQ-2026-0016', '2026-10-29', '2026-11-20', 'Foundry',      'Deepa Nair',         'APPROVED',  'Pump manifold flange production run',               37, 'Grey Cast Iron Flange 4" PN16',             30,  39600.00),
(17, 'REQ-2026-0017', '2026-11-03', '2026-11-26', 'Fabrication',  'Rohan Patil',        'APPROVED',  'Aluminium guard panels for press line',             31, 'Aluminum Sheet 6061 3mm',                   14,  51100.00),
(18, 'REQ-2026-0018', '2026-11-06', '2026-11-30', 'Grinding',     'Rohan Patil',        'APPROVED',  'Surface grinder wheel quarterly batch',             33, 'Grinding Wheel 180x6mm WA',                 80,  19200.00),
(19, 'REQ-2026-0019', '2026-11-09', '2026-12-03', 'Paint Shop',   'Deepa Nair',         'APPROVED',  'Final coat enamel for export batch',                36, 'PU Industrial Enamel 20L drum',             6,   38400.00),
(20, 'REQ-2026-0020', '2026-11-14', '2026-12-08', 'Automation',   'Rohan Patil',        'APPROVED',  'Mixer #4 speed inverter retrofit',                  21, 'VFD Frequency Inverter 2.2kW',              3,   55500.00),
(21, 'REQ-2026-0021', '2026-11-21', '2026-12-14', 'Pneumatics',   'Deepa Nair',         'APPROVED',  'Packaging clamp cylinder replacement',              24, 'Pneumatic Cylinder 50x100mm',               12,  33000.00),
(22, 'REQ-2026-0022', '2026-11-25', '2026-12-19', 'Maintenance',  'Deepa Nair',         'APPROVED',  'Pillow block bearing housing spares',               38, 'SG Iron Bearing Housing P208',              18,  30240.00),
(23, 'REQ-2026-0023', '2026-11-29', '2026-12-23', 'Assembly',     'Rohan Patil',        'APPROVED',  'Socket cap screws for fixture assembly',            32, 'Socket Head Cap Screw M10x40 (box)',        45,  23400.00),
(24, 'REQ-2026-0024', '2026-12-01', '2026-12-29', 'Maintenance',  'Deepa Nair',         'APPROVED',  'Compressor bank V-belt overhaul',                   29, 'V-Belt Section B-68 Classic',               40,  15600.00),
(25, 'REQ-2026-0025', '2026-12-04', '2027-01-02', 'Assembly',     'Rohan Patil',        'APPROVED',  'Air station FRL unit upgrade',                      25, 'Air Filter Regulator Lubricator 1/2"',      14,  27720.00),
(26, 'REQ-2026-0026', '2026-12-06', '2027-01-05', 'Dispatch',     'Deepa Nair',         'APPROVED',  'Export crate pallet requirement Q1',                30, 'Heavy-Duty Wooden Pallet 1200x1000',        35,  40250.00),
(27, 'REQ-2026-0027', '2026-12-09', '2027-01-08', 'EHS',          'Rohan Patil',        'APPROVED',  'Annual safety shoe replacement issue',              39, 'Safety Shoes Steel Toe S3',                 28,  41720.00),
(28, 'REQ-2026-0028', '2026-12-12', '2027-01-12', 'Maintenance',  'Deepa Nair',         'SUBMITTED', 'Annual shutdown gasket replenishment',              22, 'Spiral Wound Gasket 2" Class 300',          90,  23400.00),
(29, 'REQ-2026-0029', '2026-12-15', '2027-01-16', 'Hydraulics',   'Rohan Patil',        'SUBMITTED', 'Test bench pressure gauge spares',                  28, 'Glycerin Pressure Gauge 0-400bar',          15,  13350.00),
(30, 'REQ-2026-0030', '2026-12-17', '2027-01-20', 'Electrical',   'Deepa Nair',         'SUBMITTED', 'Control panel wiring for bay 4',                    27, 'Control Cable 6C x 1.5sqmm',                150, 24750.00),
(31, 'REQ-2026-0031', '2026-12-19', '2027-01-24', 'Grinding',     'Rohan Patil',        'DRAFT',     'Weld blending disc stock for Q1',                   34, 'Flap Disc 125mm Grit 60',                   120, 17400.00),
(32, 'REQ-2026-0032', '2026-12-21', '2027-01-28', 'Hydraulics',   'Deepa Nair',         'DRAFT',     'Hydraulic press oil top-up drums',                  14, 'Hydraulic Oil ISO VG 46 (20L)',             8,   31600.00),
(33, 'REQ-2026-0033', '2026-12-22', '2027-02-02', 'Fabrication',  'Rohan Patil',        'DRAFT',     'Drill bit index replenishment',                     10, 'HSS Twist Drill Bit Set 1-13mm',            12,  22680.00),
(34, 'REQ-2026-0034', '2026-11-16', '2026-12-06', 'Welding Shop', 'Rohan Patil',        'REJECTED',  'Excess tungsten electrode inventory exists',        19, 'TIG Tungsten Electrodes 2.4mm pack',        25,  19500.00),
(35, 'REQ-2026-0035', '2026-11-26', '2026-12-16', 'Packaging',    'Deepa Nair',         'CANCELLED', 'Merged into Q1 corporate blanket order',            40, 'Steel Strapping Coil 19mm',                 10,  28500.00);

-- ============================================================
-- 4. Quotations (60 total)
-- ============================================================
INSERT INTO quotation (
    quotation_id, quotation_number, supplier_id, requisition_id,
    quotation_date, validity_date, quoted_amount, delivery_days, status
) VALUES
-- Original 14
(1,  'QT-2026-0001', 1,  1,  '2026-11-19', '2026-12-19',  94500.00, 7,  'ACCEPTED'),
(2,  'QT-2026-0002', 2,  1,  '2026-11-20', '2026-12-20',  98200.00, 5,  'REJECTED'),
(3,  'QT-2026-0003', 3,  1,  '2026-11-20', '2026-12-15',  99800.00, 10, 'REJECTED'),
(4,  'QT-2026-0004', 2,  2,  '2026-11-21', '2026-12-21',  30800.00, 6,  'ACCEPTED'),
(5,  'QT-2026-0005', 3,  2,  '2026-11-22', '2026-12-22',  32400.00, 4,  'REJECTED'),
(6,  'QT-2026-0006', 5,  2,  '2026-11-22', '2026-12-10',  33100.00, 9,  'EXPIRED'),
(7,  'QT-2026-0007', 3,  3,  '2026-11-26', '2026-12-26',  17200.00, 8,  'UNDER_REVIEW'),
(8,  'QT-2026-0008', 1,  3,  '2026-11-27', '2026-12-27',  18500.00, 4,  'RECEIVED'),
(9,  'QT-2026-0009', 5,  3,  '2026-11-27', '2026-12-29',  17950.00, 6,  'RECEIVED'),
(10, 'QT-2026-0010', 4,  4,  '2026-11-30', '2026-12-30',  16600.00, 5,  'UNDER_REVIEW'),
(11, 'QT-2026-0011', 2,  4,  '2026-12-01', '2026-12-31',  17850.00, 9,  'RECEIVED'),
(12, 'QT-2026-0012', 1,  8,  '2026-11-14', '2026-12-25',  72500.00, 7,  'ACCEPTED'),
(13, 'QT-2026-0013', 4,  8,  '2026-11-15', '2026-12-25',  75900.00, 12, 'REJECTED'),
(14, 'QT-2026-0014', 6,  7,  '2026-11-11', '2026-12-01',  24800.00, 5,  'ACCEPTED'),
-- Extended quotes (15–60)
(15, 'QT-2026-0015', 9,  11, '2026-10-10', '2026-11-10',  33200.00, 6,  'ACCEPTED'),
(16, 'QT-2026-0016', 4,  11, '2026-10-11', '2026-11-11',  35800.00, 4,  'REJECTED'),
(17, 'QT-2026-0017', 10, 12, '2026-10-14', '2026-11-14',  41400.00, 5,  'ACCEPTED'),
(18, 'QT-2026-0018', 1,  12, '2026-10-15', '2026-11-15',  43800.00, 8,  'REJECTED'),
(19, 'QT-2026-0019', 11, 13, '2026-10-17', '2026-11-17',  42900.00, 9,  'ACCEPTED'),
(20, 'QT-2026-0020', 14, 13, '2026-10-18', '2026-11-18',  45600.00, 6,  'REJECTED'),
(21, 'QT-2026-0021', 14, 14, '2026-10-22', '2026-11-22',  40500.00, 5,  'ACCEPTED'),
(22, 'QT-2026-0022', 11, 14, '2026-10-23', '2026-11-23',  42900.00, 7,  'REJECTED'),
(23, 'QT-2026-0023', 18, 15, '2026-10-27', '2026-11-27',  43100.00, 6,  'ACCEPTED'),
(24, 'QT-2026-0024', 1,  15, '2026-10-28', '2026-11-28',  46200.00, 10, 'REJECTED'),
(25, 'QT-2026-0025', 17, 16, '2026-11-01', '2026-12-01',  38200.00, 8,  'ACCEPTED'),
(26, 'QT-2026-0026', 9,  16, '2026-11-02', '2026-12-02',  40500.00, 6,  'REJECTED'),
(27, 'QT-2026-0027', 1,  17, '2026-11-05', '2026-12-05',  49400.00, 7,  'ACCEPTED'),
(28, 'QT-2026-0028', 17, 17, '2026-11-06', '2026-12-06',  52100.00, 11, 'REJECTED'),
(29, 'QT-2026-0029', 19, 18, '2026-11-08', '2026-12-08',  18400.00, 4,  'ACCEPTED'),
(30, 'QT-2026-0030', 5,  18, '2026-11-09', '2026-12-09',  19800.00, 6,  'REJECTED'),
(31, 'QT-2026-0031', 18, 19, '2026-11-11', '2026-12-11',  36900.00, 6,  'ACCEPTED'),
(32, 'QT-2026-0032', 19, 19, '2026-11-12', '2026-12-12',  39100.00, 9,  'REJECTED'),
(33, 'QT-2026-0033', 11, 20, '2026-11-16', '2026-12-16',  53900.00, 8,  'ACCEPTED'),
(34, 'QT-2026-0034', 14, 20, '2026-11-17', '2026-12-17',  56400.00, 5,  'REJECTED'),
(35, 'QT-2026-0035', 13, 21, '2026-11-23', '2026-12-23',  31600.00, 5,  'ACCEPTED'),
(36, 'QT-2026-0036', 4,  21, '2026-11-24', '2026-12-24',  33800.00, 4,  'REJECTED'),
(37, 'QT-2026-0037', 17, 22, '2026-11-27', '2026-12-27',  28900.00, 7,  'ACCEPTED'),
(38, 'QT-2026-0038', 2,  22, '2026-11-28', '2026-12-28',  30900.00, 6,  'REJECTED'),
(39, 'QT-2026-0039', 3,  23, '2026-12-01', '2027-01-01',  22200.00, 4,  'ACCEPTED'),
(40, 'QT-2026-0040', 5,  23, '2026-12-02', '2027-01-02',  23900.00, 7,  'REJECTED'),
(41, 'QT-2026-0041', 16, 24, '2026-12-03', '2027-01-03',  14800.00, 5,  'ACCEPTED'),
(42, 'QT-2026-0042', 12, 24, '2026-12-04', '2027-01-04',  16100.00, 8,  'REJECTED'),
(43, 'QT-2026-0043', 13, 25, '2026-12-06', '2027-01-06',  26400.00, 6,  'ACCEPTED'),
(44, 'QT-2026-0044', 9,  25, '2026-12-07', '2027-01-07',  28200.00, 5,  'REJECTED'),
(45, 'QT-2026-0045', 16, 26, '2026-12-08', '2027-01-08',  38900.00, 8,  'ACCEPTED'),
(46, 'QT-2026-0046', 18, 26, '2026-12-09', '2027-01-09',  41200.00, 10, 'REJECTED'),
(47, 'QT-2026-0047', 6,  27, '2026-12-11', '2027-01-11',  39900.00, 6,  'ACCEPTED'),
(48, 'QT-2026-0048', 10, 27, '2026-12-12', '2027-01-12',  42500.00, 9,  'REJECTED'),
-- Open comparison quotes on SUBMITTED requisitions 28, 29, 30
(49, 'QT-2026-0049', 12, 28, '2026-12-14', '2027-01-14',  22100.00, 5,  'UNDER_REVIEW'),
(50, 'QT-2026-0050', 3,  28, '2026-12-15', '2027-01-15',  23600.00, 3,  'RECEIVED'),
(51, 'QT-2026-0051', 9,  28, '2026-12-15', '2027-01-20',  24100.00, 7,  'RECEIVED'),
(52, 'QT-2026-0052', 4,  29, '2026-12-17', '2027-01-17',  12700.00, 6,  'UNDER_REVIEW'),
(53, 'QT-2026-0053', 13, 29, '2026-12-18', '2027-01-18',  13500.00, 4,  'RECEIVED'),
(54, 'QT-2026-0054', 14, 30, '2026-12-19', '2027-01-19',  23800.00, 6,  'UNDER_REVIEW'),
(55, 'QT-2026-0055', 11, 30, '2026-12-20', '2027-01-20',  25100.00, 4,  'RECEIVED'),
(56, 'QT-2026-0056', 1,  30, '2026-12-20', '2027-01-25',  26400.00, 9,  'RECEIVED'),
-- Expired historical quotes
(57, 'QT-2026-0057', 19, 18, '2026-11-01', '2026-11-20',  20100.00, 12, 'EXPIRED'),
(58, 'QT-2026-0058', 12, 24, '2026-11-15', '2026-12-01',  16900.00, 10, 'EXPIRED'),
(59, 'QT-2026-0059', 16, 26, '2026-11-18', '2026-12-05',  42300.00, 14, 'EXPIRED'),
(60, 'QT-2026-0060', 6,  27, '2026-11-20', '2026-12-08',  43800.00, 11, 'EXPIRED');

-- ============================================================
-- 5. Purchase Orders (25 total; non-cancelled match ACCEPTED quote & supplier)
-- Relative to 2026-12-26:
--   Overdue open POs: expected_delivery_date < 2026-12-26
--   Upcoming 7-day POs: 2026-12-27 .. 2027-01-02
-- ============================================================
INSERT INTO purchase_order (
    purchase_order_id, po_number, supplier_id, requisition_id,
    order_date, expected_delivery_date, total_amount, status
) VALUES
(1,  'PO-2026-0001', 6,  7,  '2026-11-12', '2026-11-26', 24800.00, 'RECEIVED'),            -- matches QT-0014
(2,  'PO-2026-0002', 1,  1,  '2026-11-22', '2026-12-10', 94500.00, 'ISSUED'),              -- overdue | matches QT-0001
(3,  'PO-2026-0003', 2,  2,  '2026-11-24', '2026-12-15', 30800.00, 'PARTIALLY_RECEIVED'),  -- overdue | matches QT-0004
(4,  'PO-2026-0004', 1,  8,  '2026-12-16', '2026-12-29', 72500.00, 'ISSUED'),              -- upcoming (3d) | matches QT-0012
(5,  'PO-2026-0005', 4,  4,  '2026-12-18', '2027-01-05', 16600.00, 'DRAFT'),               -- matches QT-0010
(6,  'PO-2026-0006', 3,  10, '2026-11-23', '2026-12-08', 16900.00, 'CANCELLED'),
(7,  'PO-2026-0007', 9,  11, '2026-10-12', '2026-10-26', 33200.00, 'RECEIVED'),            -- matches QT-0015
(8,  'PO-2026-0008', 10, 12, '2026-10-16', '2026-10-30', 41400.00, 'RECEIVED'),            -- matches QT-0017
(9,  'PO-2026-0009', 11, 13, '2026-10-19', '2026-11-03', 42900.00, 'RECEIVED'),            -- matches QT-0019
(10, 'PO-2026-0010', 14, 14, '2026-10-24', '2026-11-08', 40500.00, 'RECEIVED'),            -- matches QT-0021
(11, 'PO-2026-0011', 18, 15, '2026-10-29', '2026-11-12', 43100.00, 'RECEIVED'),            -- matches QT-0023
(12, 'PO-2026-0012', 17, 16, '2026-11-03', '2026-11-22', 38200.00, 'RECEIVED'),            -- matches QT-0025
(13, 'PO-2026-0013', 1,  17, '2026-11-07', '2026-12-18', 49400.00, 'ISSUED'),              -- overdue | matches QT-0027
(14, 'PO-2026-0014', 19, 18, '2026-11-10', '2026-12-20', 18400.00, 'PARTIALLY_RECEIVED'),  -- overdue | matches QT-0029
(15, 'PO-2026-0015', 18, 19, '2026-11-13', '2026-12-23', 36900.00, 'ISSUED'),              -- overdue | matches QT-0031
(16, 'PO-2026-0016', 11, 20, '2026-11-18', '2026-12-28', 53900.00, 'ISSUED'),              -- upcoming (2d) | matches QT-0033
(17, 'PO-2026-0017', 13, 21, '2026-11-25', '2026-12-30', 31600.00, 'PARTIALLY_RECEIVED'),  -- upcoming (4d) | matches QT-0035
(18, 'PO-2026-0018', 17, 22, '2026-11-29', '2027-01-01', 28900.00, 'ISSUED'),              -- upcoming (6d) | matches QT-0037
(19, 'PO-2026-0019', 3,  23, '2026-12-03', '2027-01-02', 22200.00, 'ISSUED'),              -- upcoming (7d) | matches QT-0039
(20, 'PO-2026-0020', 16, 24, '2026-12-05', '2027-01-12', 14800.00, 'DRAFT'),               -- matches QT-0041
(21, 'PO-2026-0021', 13, 25, '2026-12-08', '2027-01-18', 26400.00, 'DRAFT'),               -- matches QT-0043
(22, 'PO-2026-0022', 16, 26, '2026-12-10', '2027-01-25', 38900.00, 'DRAFT'),               -- matches QT-0045
(23, 'PO-2026-0023', 6,  27, '2026-12-13', '2027-02-05', 39900.00, 'DRAFT'),               -- matches QT-0047
(24, 'PO-2026-0024', 10, 34, '2026-11-18', '2026-12-04', 18900.00, 'CANCELLED'),
(25, 'PO-2026-0025', 16, 35, '2026-11-28', '2026-12-14', 27400.00, 'CANCELLED');
