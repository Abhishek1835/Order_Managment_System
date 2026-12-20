# Procurement and Purchase Order Management System
**Domain:** Manufacturing / Procurement

---

## 1. Student and Project Details

| Field | Details |
|---|---|
| Group / Team / Batch Name | `[Enter Group/Team/Batch name]` |
| Student Name | `[Enter full name]` |
| Student ID / Register Number | `[Enter ID]` |
| Project Title | 1. Procurement and Purchase Order Management System |
| Course / Lab / Batch | `[Enter details]` |
| Submission Date | `[DD-MM-YYYY]` |

---

## 2. Problem Statement and Proposed Solution

### Problem Statement
Growing organizations often manage purchase requests, supplier details, quotations, and purchase orders through spreadsheets and email. This creates duplicate requests, weak traceability, delayed approvals, and difficulty identifying outstanding orders or supplier performance. Procurement officers and department requesters need one consistent application to track the purchasing lifecycle.

### Proposed Solution
**ProcureFlow** is a centralized web application in which business users (no login/security module is required for this academic scope) maintain suppliers and products, raise purchase requisitions, record and compare supplier quotations, and create purchase orders. The application displays requisition status, order quantities, expected delivery dates, overdue alerts, and outstanding order value. Approval is represented purely as a business status field (`DRAFT → SUBMITTED → APPROVED / REJECTED → CLOSED`) rather than an authentication/authorization workflow.

- **Project Objective & Scope:** Digitise the procure-to-order workflow and maintain traceable master and transaction records across **Suppliers, Products, Purchase Requisitions, Quotations, and Purchase Orders**. Excludes payment processing, inventory accounting, external ERP integration, and login/security.
- **Target Users:** Department requesters, procurement executives, procurement managers, and application administrators maintaining master data.
- **Core Modules:**
  1. Supplier and product master maintenance
  2. Purchase requisition creation, editing, listing, status transitions, and closure
  3. Supplier quotation capture and side-by-side comparison (`Lowest Price` / `Fastest Delivery`)
  4. Purchase order generation, delivery date updates, overdue highlighting, and status tracking
  5. Live dashboard for open requisitions, pending quotations, open orders, outstanding value, and delayed/upcoming deliveries
- **Expected Outcome:** A working Angular 19 + Spring Boot 3 + MySQL 8 application that persists valid data across restarts and enforces all validation and business rules end to end.

---

## 3. Webpage Design and Frontend Implementation

| Angular / UI Area | Implementation & Explanation |
|---|---|
| **Dashboard** | `DashboardComponent` loads `GET /api/dashboard/summary` and displays animated count-up KPI cards (Open Requisitions, Quotations to Review, Open POs, Outstanding Value, Delayed Orders), status bar charts, delayed/upcoming 7-day deliveries, and recent requisitions. |
| **Master Data Pages** | Suppliers (`/suppliers`, `/new`, `/:id`, `/:id/edit`) and Products (`/products`, `/new`, `/:id`, `/:id/edit`) provide list, debounced search, status filter, column sorting, pagination, detail view, add/edit forms, deactivate, and protected delete actions. |
| **Transaction Pages** | Requisitions (`/requisitions`), Quotations (`/quotations`), Quotation Comparison (`/requisitions/:id/comparison`), and Purchase Orders (`/purchase-orders`) include workflow forms, status steppers showing only legal transitions, and editable expected delivery dates. |
| **Angular Components** | Standalone reusable components in `src/app/shared/components/`: `DataTableComponent`, `StatusBadgeComponent`, `ConfirmDialogComponent`, `PageHeaderComponent`, `FormFieldComponent`, `StatCardComponent`, `EmptyStateComponent`, `SkeletonLoaderComponent`, `ToastContainerComponent`. |
| **Angular Services** | Abstract `BaseApiService<T>` centralizes typed `HttpClient` CRUD methods (`list`, `getById`, `create`, `update`, `delete`), extended by `SupplierService`, `ProductService`, `RequisitionService`, `QuotationService`, and `PurchaseOrderService`, plus `DashboardService` and `apiErrorInterceptor`. |
| **Forms & Validation** | Reactive Forms with `required`, `maxLength`, `email`, phone `pattern`, numeric `min` checks, and cross-field `dateNotBefore` validator. Inline field-level messages appear after touch/submit, and Submit stays disabled while invalid. |
| **Styling & Navigation** | Angular Material with a custom warm-cream & soft-pastel SCSS design system (`#FAF6EF`, `#FFFDF9`, `#F3ECE0`, `#C28A5B` terracotta primary, sage/sand/blush/clay/mist accents — zero saturated blue), Fraunces + DM Sans fonts, smooth route transitions, and responsive sidebar-to-drawer navigation via Angular Router (lazy-loaded routes). |

---

## 4. Entities, Tables and CRUD Operations

Exactly **five persistent entities** in MySQL 8 (`InnoDB`, `utf8mb4`):

| Entity / Table | PK, UK & FK Fields | Purpose & Relationships |
|---|---|---|
| **Supplier** (`supplier`) | `supplier_id` PK AI, `supplier_code` UK | Master vendor data (`company_name`, `contact_person`, `email`, `phone`, `address`, `city`, `status`: `ACTIVE`/`INACTIVE`). One supplier submits many quotations and receives many POs. |
| **Product** (`product`) | `product_id` PK AI, `sku` UK | Manufacturing catalog (`product_name`, `description`, `unit`, `standard_price DECIMAL(12,2) >= 0`, `active`). Optionally referenced by many requisitions. |
| **PurchaseRequisition** (`purchase_requisition`) | `requisition_id` PK AI, `request_number` UK, `product_id` FK (nullable) | One requisition per requested item (`request_date`, `required_date`, `department`, `requested_by`, `status`, `remarks`, `item_description`, `quantity > 0`, `estimated_price >= 0`). |
| **Quotation** (`quotation`) | `quotation_id` PK AI, `quotation_number` UK, `supplier_id` FK, `requisition_id` FK | Supplier bid (`quotation_date`, `validity_date`, `quoted_amount > 0`, `delivery_days >= 0`, `status`). Many quotations can be recorded per requisition. |
| **PurchaseOrder** (`purchase_order`) | `purchase_order_id` PK AI, `po_number` UK, `supplier_id` FK, `requisition_id` FK | Confirmed order (`order_date`, `expected_delivery_date`, `total_amount > 0`, `status`). Tracks overdue open deliveries. |

- **Database Design:** `ON DELETE RESTRICT` on all foreign keys, `NOT NULL` on mandatory fields, `CHECK` constraints for amounts/quantities/dates, and indexes on FKs and `status`.
- **ER Diagram:** See [er-diagram.md](er-diagram.md).
- **CRUD & Delete Rules:** Full Create/Read/Update/Delete across all 5 entities. Only `DRAFT` requisitions, `DRAFT` POs, and `RECEIVED`/`REJECTED`/`EXPIRED` quotations can be deleted (after confirmation dialog). Deleting a supplier referenced by quotations or POs returns `409 Conflict` with exact counts.

---

## 5. Frontend, Backend, Database and Connectivity

| Layer | Implementation |
|---|---|
| **Frontend** | Angular 19 standalone components, Angular Router, Reactive Forms, `HttpClient` services, global error interceptor |
| **API / Connectivity** | JSON REST over HTTP (`http://localhost:8080/api`) with CORS enabled for `http://localhost:4200` |
| **Backend** | Spring Boot 3.4.2 (`Controller → Service → Repository`), Spring Data JPA, Jakarta Validation, `@RestControllerAdvice` JSON error bodies, Swagger UI (`/swagger-ui.html`) |
| **Database** | MySQL 8.x (`procurement_db`, InnoDB, utf8mb4) persisting across restarts; configured via `DB_URL`, `DB_USER`, `DB_PASSWORD` |
| **Testing Tools** | Postman collection (`postman/`), Browser DevTools, MySQL CLI/Workbench, JUnit 5 + Mockito, Git |

### REST API Resources
- `GET/POST/PUT/DELETE /api/suppliers` (`/{id}`)
- `GET/POST/PUT/DELETE /api/products` (`/{id}`)
- `GET/POST/PUT/DELETE /api/requisitions` (`/{id}`), `PATCH /{id}/status`, `GET /{id}/comparison`
- `GET/POST/PUT/DELETE /api/quotations` (`/{id}`), `POST /{id}/accept`
- `GET/POST/PUT/DELETE /api/purchase-orders` (`/{id}`), `PATCH /{id}/status`
- `GET /api/dashboard/summary`, `GET /api/health`

---

## 6. Back-end Server
The application uses a **real Spring Boot 3.4.2 REST API** connected to **MySQL 8.0.46** (no JSON Server, no H2, no mock data). Hibernate connects via HikariCP using environment variables with safe local defaults. Sample data is provided in `database/schema.sql` and `database/sample-data.sql` (8 suppliers, 15 products, 10 requisitions, 14 quotations, 6 purchase orders).

---

## 7. Screenshots: Step-by-Step Evidence

Take the following **8 screenshots** and insert each into the matching slot:

1. **Screenshot 1 — Project Setup:** VS Code Explorer expanded showing `backend/`, `frontend/`, `database/`, `docs/`, `postman/`, `pom.xml`, `package.json`.
2. **Screenshot 2 — Home / Dashboard:** `http://localhost:4200/dashboard` showing sidebar navigation, 5 KPI cards, status bars, delayed & upcoming deliveries.
3. **Screenshot 3 — Create:** Valid **Add Supplier** (`/suppliers/new`) or **New Requisition** (`/requisitions/new`) form filled in, plus the saved record page with success toast.
4. **Screenshot 4 — Read / List & Detail:** Searchable **Suppliers** (`/suppliers`) or **Requisitions** (`/requisitions`) list filtered/sorted, plus one detail page (`/requisitions/3/comparison` showing competing quotes with Lowest Price / Fastest Delivery badges).
5. **Screenshot 5 — Update:** Purchase Order detail (`/purchase-orders/4`) after changing `Expected Delivery Date` or advancing status (e.g., `ISSUED`), visible after browser refresh.
6. **Screenshot 6 — Delete / Status & Protection:** Either deleting a `DRAFT` record via the Confirm Dialog OR clicking delete on `SUP-001` showing the `409 Conflict` protection toast + resulting list.
7. **Screenshot 7 — API / Backend (Postman or Swagger):** Postman showing `GET`, `POST`, `PUT`, and `DELETE`/status request + JSON response (e.g. `201 Created`, `200 OK`, `409 Conflict`).
8. **Screenshot 8 — Database (MySQL):** MySQL Workbench or CLI showing `SHOW TABLES;`, sample rows from `purchase_order` / `supplier`, and foreign keys (`SHOW CREATE TABLE purchase_order;`).

---

## 8. Source Code and GitHub Link
Include in ZIP or GitHub repository (`[Enter GitHub URL here]`):
- `README.md` run instructions
- `backend/pom.xml` and `frontend/package.json`
- `database/schema.sql` and `database/sample-data.sql`
- `docs/er-diagram.md` and `docs/test-report.md`
- `postman/procurement.postman_collection.json` and `postman/procurement.postman_environment.json`
- **No passwords, tokens, or secrets committed.**

---

## 9. Testing and Results

| Test Case | Steps / Input | Expected Result | Actual Result | Pass / Fail |
|---|---|---|---|---|
| Create supplier + product & list | Create `SUP-009` and `PRD-NEW-001` via UI/API; open list pages | Both return `201` and appear in list | `[Fill after live run]` | Pass / Fail |
| Requisition → Quotation → PO | Raise req → `SUBMITTED` → `APPROVED` → add quotes → accept → create PO | Workflow completes; competing quotes auto-rejected; PO prefilled | `[Fill after live run]` | Pass / Fail |
| Update delivery date & status | Change PO `expectedDeliveryDate` and status; refresh browser | Updated values persist from MySQL | `[Fill after live run]` | Pass / Fail |
| Duplicate supplier code & negative price | Submit existing `SUP-001` and `standardPrice: -50` | `409 Conflict` for duplicate; `400` field error for negative price | `[Fill after live run]` | Pass / Fail |
| Delete referenced supplier | Delete `SUP-001` referenced by quotes & POs | `409 Conflict` message; row preserved | `[Fill after live run]` | Pass / Fail |
| Create / Read | Create valid record and open list/detail | Record persists and displays | `[Fill after live run]` | Pass / Fail |
| Update | Modify existing record | Updated value persists after refresh | `[Fill after live run]` | Pass / Fail |
| Delete / Status | Delete `DRAFT` or cancel/deactivate record | Removed or status updated as designed | `[Fill after live run]` | Pass / Fail |
| Invalid input | Submit missing, malformed, or out-of-range fields | Validation error; no invalid row saved | `[Fill after live run]` | Pass / Fail |
| Business rule | Illegal transition `DRAFT → APPROVED` | `400 Bad Request` rejected cleanly | `[Fill after live run]` | Pass / Fail |

---

## 10. Final Submission Checklist
- [x] Problems, objective, target users, scope, and workflow are explained.
- [x] Angular UI uses standalone components, routing, Reactive Forms, and `HttpClient` services.
- [x] Spring Boot uses strict Controller, Service, and Repository layers.
- [x] MySQL schema, PK/FK relationships, and ER diagram are included.
- [x] CRUD is implemented for all 5 entities, with documented status and deletion rules.
- [x] Postman collection is included and REST APIs are called live from Angular.
- [ ] Insert your 8 captured screenshots and student details before final submission.
