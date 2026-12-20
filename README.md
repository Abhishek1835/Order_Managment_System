# Procurement and Purchase Order Management System

A complete, full-stack Manufacturing / Procurement application built with **Angular 19 (standalone)**, **Spring Boot 3 (Java 17)**, and **MySQL 8 (InnoDB)**.

## Problem & Objective
Manufacturing teams often track supplier quotes, department requisitions, and purchase orders across scattered spreadsheets. This system digitises the end-to-end **procure-to-order** workflow—centralising master data, enforcing approval/status rules, comparing competing supplier bids side by side, and highlighting overdue deliveries.

## Scope
- **In scope**: Suppliers, Products, Purchase Requisitions, Supplier Quotations & Comparison, Purchase Orders, and an operational Dashboard.
- **Out of scope**: Payments, inventory accounting, ERP integration, and login/authentication/authorization (**no Spring Security**; approval is purely a business status field).
- **Entities**: Exactly five persistent entities — `Supplier`, `Product`, `PurchaseRequisition`, `Quotation`, `PurchaseOrder`.

## Target Users
- **Department Requesters** — raise and track purchase requisitions.
- **Procurement Executives** — record competing supplier quotations and compare bids.
- **Procurement Managers** — approve/reject requisitions, accept quotations, and monitor POs.
- **Master Data Admins** — maintain active/inactive suppliers and manufacturing products.

## Workflow
```text
Product / Supplier (Master Data)
   → Purchase Requisition (DRAFT → SUBMITTED → APPROVED / REJECTED → CLOSED)
   → Supplier Quotations (Compare lowest price & fastest delivery → Accept winning quote)
   → Purchase Order (DRAFT → ISSUED → PARTIALLY_RECEIVED → RECEIVED)
```

## Tech Stack
- **Frontend**: Angular 19 (standalone components), Angular Router (lazy routes), Reactive Forms, HttpClient, Angular Material with a fully custom **warm cream & soft pastel SCSS theme** (zero saturated blue), Fraunces + DM Sans typography.
- **Backend**: Java 17+, Spring Boot 3.4.2, Maven, Spring Web, Spring Data JPA, Jakarta Validation, MySQL Connector/J, `springdoc-openapi` (Swagger UI).
- **Database**: MySQL 8.x (`InnoDB`, `utf8mb4`).

## Project Structure
```text
├── backend/              # Spring Boot REST API (Controller → Service → Repository)
├── frontend/             # Angular 19 standalone app with custom cream design system
├── database/
│   ├── schema.sql        # MySQL 8 DDL (5 tables, constraints, indexes)
│   └── sample-data.sql   # 8 suppliers, 15 products, 10 reqs, 14 quotes, 6 POs
├── docs/
│   ├── er-diagram.md     # Mermaid ER diagram
│   └── test-report.md    # Functional & rule verification matrix
├── postman/
│   ├── procurement.postman_collection.json
│   └── procurement.postman_environment.json
├── DECISIONS.md
├── BLOCKERS.md
└── PROGRESS.md
```

## Prerequisites
- **Java 17+** (JDK)
- **Apache Maven 3.8+** (`mvn`)
- **Node.js 20+** and **npm**
- **MySQL 8.x** server

## Environment Variables
| Variable | Default | Purpose |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/procurement_db?createDatabaseIfNotExist=true&serverTimezone=UTC&useSSL=false&allowPublicKeyRetrieval=true` | MySQL JDBC connection URL |
| `DB_USER` | `root` | MySQL username |
| `DB_PASSWORD` | _(empty)_ | MySQL password |
| `SERVER_PORT` | `8080` | Backend HTTP port |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200` | Allowed frontend origins |

## How to Run (3 Commands)
1. **Load MySQL schema & sample data**:
   ```powershell
   mysql -u root -p < database/schema.sql; mysql -u root -p < database/sample-data.sql
   ```
2. **Start Spring Boot backend** (Swagger UI: `http://localhost:8080/swagger-ui.html`):
   ```powershell
   mvn -f backend/pom.xml spring-boot:run
   ```
3. **Start Angular frontend** (`http://localhost:4200`, design system at `/style-guide`):
   ```powershell
   npm --prefix frontend start
   ```

## REST API Endpoints
| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/dashboard/summary` | KPIs, status counts, upcoming & delayed deliveries, recent requisitions |
| `GET/POST/PUT/DELETE` | `/api/suppliers` (`/{id}`) | Full CRUD with `?search=&status=&page=&size=&sort=` |
| `GET/POST/PUT/DELETE` | `/api/products` (`/{id}`) | Full CRUD with `?search=&status=&page=&size=&sort=` |
| `GET/POST/PUT/DELETE` | `/api/requisitions` (`/{id}`) | Full CRUD + auto-generated `REQ-YYYY-NNNN` |
| `PATCH` | `/api/requisitions/{id}/status` | Legal workflow status transition |
| `GET` | `/api/requisitions/{id}/comparison` | Quotes sorted by price with `lowestPrice` & `fastestDelivery` flags |
| `GET/POST/PUT/DELETE` | `/api/quotations` (`/{id}`) | Full CRUD + auto-generated `QT-YYYY-NNNN` |
| `POST` | `/api/quotations/{id}/accept` | Accept quote and reject competing non-expired quotes |
| `GET/POST/PUT/DELETE` | `/api/purchase-orders` (`/{id}`) | Full CRUD + auto-generated `PO-YYYY-NNNN` |
| `PATCH` | `/api/purchase-orders/{id}/status` | Legal PO workflow transition |

All errors return `{ timestamp, status, error, message, path, fieldErrors[] }`.

## Status & Deletion Rules
- **Requisition transitions**: `DRAFT → SUBMITTED → APPROVED | REJECTED → CLOSED`; `CANCELLED` from `DRAFT | SUBMITTED | APPROVED`.
- **PO transitions**: `DRAFT → ISSUED → PARTIALLY_RECEIVED → RECEIVED`; `CANCELLED` from `DRAFT | ISSUED`.
- **Delete protection**:
  - Suppliers referenced by quotations or POs → `409 Conflict` with exact counts.
  - Products referenced by requisitions → `409 Conflict`.
  - Only `DRAFT` requisitions, `DRAFT` POs, and `RECEIVED | REJECTED | EXPIRED` quotations can be deleted.

## Postman Import
1. Open Postman → **Import**.
2. Select `postman/procurement.postman_collection.json` and `postman/procurement.postman_environment.json`.
3. Choose the **Procurement Local** environment (`baseUrl = http://localhost:8080/api`).
4. Run the collection to test happy paths and business rule rejections (`400` / `409`).
