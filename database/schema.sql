-- Procurement and Purchase Order Management System
-- MySQL 8.x Schema (InnoDB, utf8mb4)
-- WARNING: DROP TABLE statements below remove existing data. Run only on a fresh database or after backing up.

CREATE DATABASE IF NOT EXISTS procurement_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE procurement_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS purchase_order;
DROP TABLE IF EXISTS quotation;
DROP TABLE IF EXISTS purchase_requisition;
DROP TABLE IF EXISTS delivery_site;
DROP TABLE IF EXISTS product;
DROP TABLE IF EXISTS supplier;
DROP TABLE IF EXISTS app_user;
SET FOREIGN_KEY_CHECKS = 1;

-- 0. Application User (JWT Auth + RBAC)
CREATE TABLE app_user (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name       VARCHAR(120) NOT NULL,
    email           VARCHAR(150) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    role            ENUM('REQUESTER', 'EXECUTIVE', 'MANAGER', 'DATA_ADMIN', 'ADMIN') NOT NULL,
    department      VARCHAR(100) NOT NULL,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    failed_attempts INT          NOT NULL DEFAULT 0,
    locked_until    DATETIME     NULL,
    last_login      DATETIME     NULL,
    CONSTRAINT uq_app_user_email UNIQUE (email),
    INDEX idx_app_user_role (role),
    INDEX idx_app_user_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1. Supplier
CREATE TABLE supplier (
    supplier_id    BIGINT AUTO_INCREMENT PRIMARY KEY,
    supplier_code  VARCHAR(50)  NOT NULL,
    company_name   VARCHAR(150) NOT NULL,
    contact_person VARCHAR(120) NOT NULL,
    email          VARCHAR(150) NOT NULL,
    phone          VARCHAR(30)  NOT NULL,
    address        VARCHAR(255) NOT NULL,
    city           VARCHAR(100) NOT NULL,
    state          VARCHAR(100) NULL,
    latitude       DOUBLE       NULL,
    longitude      DOUBLE       NULL,
    status         ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT uq_supplier_code UNIQUE (supplier_code),
    INDEX idx_supplier_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1b. Delivery Site (Receiving Plants)
CREATE TABLE delivery_site (
    delivery_site_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name             VARCHAR(150) NOT NULL,
    city             VARCHAR(100) NOT NULL,
    state            VARCHAR(100) NOT NULL,
    latitude         DOUBLE       NOT NULL,
    longitude        DOUBLE       NOT NULL,
    CONSTRAINT uq_delivery_site_name UNIQUE (name),
    INDEX idx_delivery_site_state (state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Product
CREATE TABLE product (
    product_id     BIGINT AUTO_INCREMENT PRIMARY KEY,
    sku            VARCHAR(50)   NOT NULL,
    product_name   VARCHAR(150)  NOT NULL,
    description    VARCHAR(500)  NULL,
    unit           VARCHAR(40)   NOT NULL,
    standard_price DECIMAL(12,2) NOT NULL,
    active         BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_product_sku UNIQUE (sku),
    CONSTRAINT chk_product_price CHECK (standard_price >= 0),
    INDEX idx_product_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Purchase Requisition (one requisition = one requested item)
CREATE TABLE purchase_requisition (
    requisition_id   BIGINT AUTO_INCREMENT PRIMARY KEY,
    request_number   VARCHAR(50)   NOT NULL,
    request_date     DATE          NOT NULL,
    required_date    DATE          NOT NULL,
    department       VARCHAR(100)  NOT NULL,
    requested_by     VARCHAR(120)  NOT NULL,
    status           ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'CLOSED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    remarks          VARCHAR(500)  NULL,
    product_id       BIGINT        NULL,
    item_description VARCHAR(255)  NOT NULL,
    quantity         INT           NOT NULL,
    estimated_price  DECIMAL(12,2) NOT NULL,
    CONSTRAINT uq_requisition_number UNIQUE (request_number),
    CONSTRAINT fk_requisition_product FOREIGN KEY (product_id) REFERENCES product(product_id) ON DELETE RESTRICT,
    CONSTRAINT chk_req_dates CHECK (required_date >= request_date),
    CONSTRAINT chk_req_quantity CHECK (quantity > 0),
    CONSTRAINT chk_req_estimated_price CHECK (estimated_price >= 0),
    INDEX idx_requisition_product (product_id),
    INDEX idx_requisition_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Quotation
CREATE TABLE quotation (
    quotation_id     BIGINT AUTO_INCREMENT PRIMARY KEY,
    quotation_number VARCHAR(50)   NOT NULL,
    supplier_id      BIGINT        NOT NULL,
    requisition_id   BIGINT        NOT NULL,
    quotation_date   DATE          NOT NULL,
    validity_date    DATE          NOT NULL,
    quoted_amount    DECIMAL(14,2) NOT NULL,
    delivery_days    INT           NOT NULL,
    status           ENUM('RECEIVED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'EXPIRED') NOT NULL DEFAULT 'RECEIVED',
    CONSTRAINT uq_quotation_number UNIQUE (quotation_number),
    CONSTRAINT fk_quotation_supplier FOREIGN KEY (supplier_id) REFERENCES supplier(supplier_id) ON DELETE RESTRICT,
    CONSTRAINT fk_quotation_requisition FOREIGN KEY (requisition_id) REFERENCES purchase_requisition(requisition_id) ON DELETE RESTRICT,
    CONSTRAINT chk_quote_dates CHECK (validity_date >= quotation_date),
    CONSTRAINT chk_quote_amount CHECK (quoted_amount > 0),
    CONSTRAINT chk_quote_delivery_days CHECK (delivery_days >= 0),
    INDEX idx_quotation_supplier (supplier_id),
    INDEX idx_quotation_requisition (requisition_id),
    INDEX idx_quotation_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Purchase Order
CREATE TABLE purchase_order (
    purchase_order_id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    po_number              VARCHAR(50)   NOT NULL,
    supplier_id            BIGINT        NOT NULL,
    requisition_id         BIGINT        NOT NULL,
    delivery_site_id       BIGINT        NULL,
    order_date             DATE          NOT NULL,
    expected_delivery_date DATE          NOT NULL,
    total_amount           DECIMAL(14,2) NOT NULL,
    status                 ENUM('DRAFT', 'ISSUED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    CONSTRAINT uq_po_number UNIQUE (po_number),
    CONSTRAINT fk_po_supplier FOREIGN KEY (supplier_id) REFERENCES supplier(supplier_id) ON DELETE RESTRICT,
    CONSTRAINT fk_po_requisition FOREIGN KEY (requisition_id) REFERENCES purchase_requisition(requisition_id) ON DELETE RESTRICT,
    CONSTRAINT fk_po_delivery_site FOREIGN KEY (delivery_site_id) REFERENCES delivery_site(delivery_site_id) ON DELETE RESTRICT,
    CONSTRAINT chk_po_dates CHECK (expected_delivery_date >= order_date),
    CONSTRAINT chk_po_amount CHECK (total_amount > 0),
    INDEX idx_po_supplier (supplier_id),
    INDEX idx_po_requisition (requisition_id),
    INDEX idx_po_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
