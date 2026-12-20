# Entity-Relationship Diagram

The database contains **exactly five persistent entities** in MySQL 8 (`InnoDB`, `utf8mb4`).

```mermaid
erDiagram
    SUPPLIER {
        bigint supplier_id PK
        varchar supplier_code UK
        varchar company_name
        varchar contact_person
        varchar email
        varchar phone
        varchar address
        varchar city
        enum status "ACTIVE | INACTIVE"
    }

    PRODUCT {
        bigint product_id PK
        varchar sku UK
        varchar product_name
        varchar description
        varchar unit
        decimal standard_price
        boolean active
    }

    PURCHASE_REQUISITION {
        bigint requisition_id PK
        varchar request_number UK
        date request_date
        date required_date
        varchar department
        varchar requested_by
        enum status "DRAFT | SUBMITTED | APPROVED | REJECTED | CLOSED | CANCELLED"
        varchar remarks
        bigint product_id FK "nullable"
        varchar item_description
        int quantity
        decimal estimated_price
    }

    QUOTATION {
        bigint quotation_id PK
        varchar quotation_number UK
        bigint supplier_id FK
        bigint requisition_id FK
        date quotation_date
        date validity_date
        decimal quoted_amount
        int delivery_days
        enum status "RECEIVED | UNDER_REVIEW | ACCEPTED | REJECTED | EXPIRED"
    }

    PURCHASE_ORDER {
        bigint purchase_order_id PK
        varchar po_number UK
        bigint supplier_id FK
        bigint requisition_id FK
        date order_date
        date expected_delivery_date
        decimal total_amount
        enum status "DRAFT | ISSUED | PARTIALLY_RECEIVED | RECEIVED | CANCELLED"
    }

    PRODUCT ||--o{ PURCHASE_REQUISITION : "optional reference (RESTRICT)"
    SUPPLIER ||--o{ QUOTATION : "submits (RESTRICT)"
    PURCHASE_REQUISITION ||--o{ QUOTATION : "receives (RESTRICT)"
    SUPPLIER ||--o{ PURCHASE_ORDER : "fulfills (RESTRICT)"
    PURCHASE_REQUISITION ||--o{ PURCHASE_ORDER : "generates (RESTRICT)"
```

## Referential Integrity Rules
- All foreign keys use `ON DELETE RESTRICT`.
- Deleting a `SUPPLIER` referenced by any `QUOTATION` or `PURCHASE_ORDER` is blocked at both the service layer (HTTP `409 Conflict`) and the database level.
- Deleting a `PURCHASE_REQUISITION` referenced by any `QUOTATION` or `PURCHASE_ORDER` is blocked at both the service layer and the database level.
- `PURCHASE_REQUISITION.product_id` is nullable so ad-hoc manufacturing items can be requested without a pre-existing catalog SKU.
