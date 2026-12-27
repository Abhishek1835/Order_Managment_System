# ProcureFlow — Procurement and Purchase Order Management System

A full-stack Manufacturing / Procurement application built with **Angular 19 (standalone)**, **Spring Boot 3.4 (Java 17)**, and **MySQL 8 (InnoDB)** featuring JWT authentication with RBAC, side-by-side quotation comparison, a **3D India Delivery Map**, a **Light/Dark theme toggle**, and an animated login scene.

## Problem & Objective
Manufacturing teams often track supplier quotes, department requisitions, and purchase orders across scattered spreadsheets. **ProcureFlow** digitises the end-to-end **procure-to-order** workflow—centralising master data, enforcing approval and status transition rules, comparing competing supplier bids side by side, and visualising supply routes and overdue deliveries across India.

## Key Features
- **JWT Authentication & RBAC**: Stateless Bearer-token auth (`jjwt 0.12.6`, BCrypt password hashing) with 5 roles (`ADMIN`, `MANAGER`, `EXECUTIVE`, `DATA_ADMIN`, `REQUESTER`), account lockout (**15 minutes** after **5 failed logins**, `HTTP 423`), self-service password change (`/profile`), and admin user management (`/users`).
- **Procure-to-Order Workflow**: Manage Suppliers, Products, Purchase Requisitions, Quotations (with side-by-side lowest-price & fastest-delivery comparison), and Purchase Orders with auto-generated IDs (`REQ-YYYY-NNNN`, `QT-YYYY-NNNN`, `PO-YYYY-NNNN`).
- **Operational Dashboard**: KPIs, status distributions, upcoming and delayed deliveries, and recent requisitions powered by pure SVG/CSS charts.
- **3D India Delivery Map (`/delivery-map`)**: Interactive **Three.js + d3-geo** visualization of PO routes between suppliers and 5 receiving plants across 14 Indian states, with *Sending from / Receiving in* modes, status/date/supplier/state/overdue filters, and a table fallback view.
  > **Disclaimer**: There is no live GPS tracking. Parcel positions along route arcs are **date-based estimates** derived from each PO's `orderDate` and `expectedDeliveryDate`.
- **Light / Dark Theme Toggle**: Switch between **Dark (Control Room, default `#0E1613`)** and **Light (Warm Cream `#FAF6EF`)** palettes from the top bar; preference is persisted in `localStorage` (`procureflow_theme`).
- **Interactive Login Scene (`/login`)**: Control-room hero featuring a 3D India route map, animated courier on a scooter, rotating seasonal weather overlay (*Snow*, *Autumn*, *Clear*) with brushable snow caps on cards, and one-click demo credential autofill in `dev`.

## Scope
- **In scope**: Auth & RBAC (`app_user`), Suppliers, Receiving Plants (`delivery_site`), Products, Purchase Requisitions, Quotations & Comparison, Purchase Orders, 3D Delivery Map, Admin User Management, and Dashboard.
- **Out of scope**: Payments, inventory accounting, live GPS telemetry, and external ERP integration.
- **Entities (7 tables)**: `AppUser` (`app_user`), `Supplier` (`supplier`), `DeliverySite` (`delivery_site`), `Product` (`product`), `PurchaseRequisition` (`purchase_requisition`), `Quotation` (`quotation`), `PurchaseOrder` (`purchase_order`).

## Demo Logins (`dev` profile only — seeded by `DevUserSeeder`)
| Role | Name | Email | Password | Capabilities |
|---|---|---|---|---|
| `ADMIN` | Admin User | `admin@procureflow.local` | `Admin@1234` | Full access including Users management (`/users`) |
| `MANAGER` | Priya Deshmukh | `manager@procureflow.local` | `Manager@1234` | Approve/reject requisitions, accept quotations, view dashboard/map/POs |
| `EXECUTIVE` | Siddharth Joshi | `executive@procureflow.local` | `Exec@1234` | Manage quotations & POs; view requisitions, suppliers, products, map |
| `DATA_ADMIN` | Ananya Kulkarni | `dataadmin@procureflow.local` | `DataAdmin@1234` | Manage suppliers & products; view delivery sites |
| `REQUESTER` | Rohan Patil | `rohan.patil@procureflow.local` | `Requester@1234` | Create, edit & submit own `DRAFT` requisitions; view products |
| `REQUESTER` | Deepa Nair | `deepa.nair@procureflow.local` | `Requester@1234` | Create, edit & submit own `DRAFT` requisitions; view products |

> **Security note**: Demo users and location backfills (`DevUserSeeder`, `DevLocationSeeder`) only run when `SPRING_PROFILES_ACTIVE=dev`. Accounts lock for **15 minutes** after **5 failed logins**. Always override `JWT_SECRET` in production.

## Target Users
- **Department Requesters** — raise, submit, and track purchase requisitions.
- **Procurement Executives** — record competing supplier quotations, compare bids, and manage POs.
- **Procurement Managers** — approve/reject requisitions, accept winning quotations, and monitor deliveries on the dashboard and 3D map.
- **Master Data Admins** — maintain active/inactive suppliers (with geo coordinates) and manufacturing products.
- **System Administrators** — manage user accounts, roles, activations, and password resets.

## Workflow
```text
Product / Supplier / Delivery Site (Master Data)
   → Purchase Requisition (DRAFT → SUBMITTED → APPROVED / REJECTED → CLOSED)
   → Supplier Quotations (Compare lowest price & fastest delivery → Accept winning quote)
   → Purchase Order (DRAFT → ISSUED → PARTIALLY_RECEIVED → RECEIVED)
   → 3D Delivery Map (Track estimated transit & overdue routes to receiving plants)
```

## Tech Stack
- **Frontend**: Angular 19.2 (standalone components, lazy-loaded routes, Reactive Forms, HttpClient), Angular Material with a custom dual **Dark Control Room / Light Warm Cream** SCSS design system (zero saturated blue), Fraunces + DM Sans typography, **Three.js 0.188 + d3-geo 3.1** for `/delivery-map` and `/login`.
- **Map Boundary Data**: `frontend/public/geo/india-states.geojson` (36 states & UTs, Survey of India–aligned boundaries sourced from `udit-001/india-maps-data`, **MIT License**).
- **Backend**: Java 17+, Spring Boot 3.4.2, Maven, Spring Web, Spring Data JPA, Spring Security 6 + JWT (`jjwt 0.12.6`), Jakarta Validation, MySQL Connector/J, `springdoc-openapi 2.7.0` (Swagger UI).
- **Database**: MySQL 8.x (`InnoDB`, `utf8mb4`).

## Project Structure
```text
├── backend/                          # Spring Boot REST API (Controller → Service → Repository)
│   ├── src/main/java/com/procurement/
│   │   ├── config/                   # CORS, OpenAPI, DevUserSeeder, DevLocationSeeder
│   │   ├── controller/               # 11 REST controllers
│   │   ├── dto/                      # Request/response & error DTOs
│   │   ├── entity/                   # 7 JPA entities + enums
│   │   ├── exception/                # Global exception handler & custom exceptions
│   │   ├── repository/               # Spring Data JPA repositories
│   │   ├── security/                 # SecurityConfig, JwtService, JwtAuthenticationFilter
│   │   └── service/                  # Business rules, workflow transitions, map logic
│   └── src/test/java/com/procurement/service/
│                                     # AuthServiceTest, DeliveryMapServiceTest, SupplierServiceTest, WorkflowRulesTest
├── frontend/                         # Angular 19 standalone app
│   ├── public/geo/india-states.geojson
│   └── src/
│       ├── app/core/                 # Guards, interceptors, models, auth/theme/resource services
│       ├── app/features/             # auth, dashboard, delivery-map, products, purchase-orders,
│       │                             # quotations, requisitions, suppliers, users, style-guide
│       ├── app/shared/components/    # Data table, stat card, status badge, dialogs, toasts
│       └── styles/                   # _tokens.scss (dark/light), _theme.scss, _animations.scss
├── database/
│   ├── schema.sql                    # MySQL 8 DDL (7 tables, constraints, indexes)
│   ├── sample-data.sql               # 20 suppliers, 40 products, 35 reqs, 60 quotes, 25 POs
│   ├── more-sample-data.sql          # Safe additive seed script (INSERT IGNORE) for older DBs
│   └── migrate-delivery-map.sql      # Safe additive migration: delivery_site + supplier coords + PO links
├── docs/
│   ├── er-diagram.md                 # Mermaid ER diagram
│   ├── test-report.md                # Functional & rule verification matrix
│   ├── PROJECT_REPORT.md             # Markdown project report
│   ├── ProcureFlow-System-Guide.pdf  # System guide PDF
│   ├── Project-Report-Procurement-System.pdf
│   ├── Project-Report-Procurement-System-FINAL.pdf
│   └── ProcureFlow-Complete-Presentation.pptx  # 22-slide presentation deck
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
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200` | Configured allowed origin property (CORS currently allows `http://localhost:*` and `http://127.0.0.1:*` patterns in `CorsConfig`) |
| `JWT_SECRET` | _(dev default)_ | Strong 256-bit+ secret for signing JWT tokens (override in production) |
| `JWT_EXPIRATION_SECONDS` | `28800` | JWT lifetime in seconds (8 hours) |
| `SPRING_PROFILES_ACTIVE` | `dev` | Set to `prod` to disable demo user and location seeding |

## How to Run (3 Commands)
1. **Load MySQL schema & sample data** (warning: `schema.sql` drops existing tables):
   ```powershell
   mysql -u root -p < database/schema.sql; mysql -u root -p < database/sample-data.sql
   ```
   *(Optional on an existing older DB instead of resetting: run `database/more-sample-data.sql` and `database/migrate-delivery-map.sql`, or let `DevLocationSeeder` backfill sites/coordinates in `dev`.)*
2. **Start Spring Boot backend** (Swagger UI: `http://localhost:8080/swagger-ui.html`):
   ```powershell
   mvn -f backend/pom.xml spring-boot:run
   ```
3. **Start Angular frontend** (`http://localhost:4200`, design system at `/style-guide`):
   ```powershell
   npm --prefix frontend start
   ```

## Frontend Routes
| Route | Access | Purpose |
|---|---|---|
| `/login` | Public | Animated sign-in page with 3D India map, courier scene & seasonal weather |
| `/dashboard` | Authenticated | Operational KPIs, status charts, delayed/upcoming deliveries |
| `/profile` | Authenticated | Current user details & password change |
| `/suppliers`, `/suppliers/:id` | `ADMIN`, `MANAGER`, `EXECUTIVE`, `DATA_ADMIN` | View suppliers (create/edit: `ADMIN`, `DATA_ADMIN`) |
| `/products`, `/products/:id` | Authenticated | View products (create/edit: `ADMIN`, `DATA_ADMIN`) |
| `/requisitions`, `/requisitions/:id` | `ADMIN`, `MANAGER`, `EXECUTIVE`, `REQUESTER` | View requisitions (create/edit: `ADMIN`, `REQUESTER`) |
| `/requisitions/:id/comparison` | `ADMIN`, `MANAGER`, `EXECUTIVE` | Side-by-side supplier quote comparison |
| `/quotations` | `ADMIN`, `MANAGER`, `EXECUTIVE` | Manage supplier bids (create/edit: `ADMIN`, `EXECUTIVE`) |
| `/purchase-orders`, `/purchase-orders/:id` | `ADMIN`, `MANAGER`, `EXECUTIVE` | Manage purchase orders (create/edit: `ADMIN`, `EXECUTIVE`) |
| `/delivery-map` | `ADMIN`, `MANAGER`, `EXECUTIVE` | 3D India delivery route map & table view |
| `/users` | `ADMIN` | User CRUD, role assignment, activate/deactivate & password reset |
| `/style-guide` | Authenticated | Design tokens & UI component showcase |

## REST API Endpoints
All `/api/**` routes require `Authorization: Bearer <token>` except `/api/auth/login` and `/api/health`.

| Method | Path | Allowed Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Service health check |
| `POST` | `/api/auth/login` | Public | Authenticate & issue JWT token (`423` when locked) |
| `GET` | `/api/auth/me` | Authenticated | Current user profile |
| `POST` | `/api/auth/change-password` | Authenticated | Change own password |
| `GET` | `/api/dashboard/summary` | Authenticated | KPIs, status counts, upcoming & delayed deliveries, recent requisitions |
| `GET` | `/api/delivery-map` | `ADMIN`, `MANAGER`, `EXECUTIVE` | 3D map routes, summary & state totals (`?status=&from=&to=&supplierId=&state=&overdueOnly=`) |
| `GET` | `/api/delivery-sites` | `ADMIN`, `MANAGER`, `EXECUTIVE`, `DATA_ADMIN` | List receiving plant delivery sites |
| `GET/POST/PUT/DELETE` | `/api/suppliers` (`/{id}`) | Read: `ADMIN`, `MANAGER`, `EXECUTIVE`, `DATA_ADMIN`; Write: `ADMIN`, `DATA_ADMIN` | Supplier CRUD with `?search=&status=&page=&size=&sort=` |
| `GET/POST/PUT/DELETE` | `/api/products` (`/{id}`) | Read: All roles; Write: `ADMIN`, `DATA_ADMIN` | Product CRUD with `?search=&status=&page=&size=&sort=` |
| `GET/POST/PUT/DELETE` | `/api/requisitions` (`/{id}`) | Read: `ADMIN`, `MANAGER`, `EXECUTIVE`, `REQUESTER`; Write: `ADMIN`, `REQUESTER` | Requisition CRUD + auto-generated `REQ-YYYY-NNNN` |
| `PATCH` | `/api/requisitions/{id}/status` | `ADMIN`, `MANAGER`, `REQUESTER` | Legal workflow transition (Requesters: own `DRAFT` → `SUBMITTED`/`CANCELLED`) |
| `GET` | `/api/requisitions/{id}/comparison` | `ADMIN`, `MANAGER`, `EXECUTIVE` | Quotes sorted by price with `lowestPrice` & `fastestDelivery` flags |
| `GET/POST/PUT/DELETE` | `/api/quotations` (`/{id}`) | Read: `ADMIN`, `MANAGER`, `EXECUTIVE`; Write: `ADMIN`, `EXECUTIVE` | Quotation CRUD + auto-generated `QT-YYYY-NNNN` |
| `POST` | `/api/quotations/{id}/accept` | `ADMIN`, `MANAGER` | Accept winning quote & reject competing non-expired quotes |
| `GET/POST/PUT/DELETE` | `/api/purchase-orders` (`/{id}`) | Read: `ADMIN`, `MANAGER`, `EXECUTIVE`; Write: `ADMIN`, `EXECUTIVE` | PO CRUD + auto-generated `PO-YYYY-NNNN` |
| `PATCH` | `/api/purchase-orders/{id}/status` | `ADMIN`, `EXECUTIVE` | Legal PO workflow transition |
| `GET/POST/PUT` | `/api/users` (`/{id}`) | `ADMIN` | List, inspect, create & update users |
| `PATCH` | `/api/users/{id}/activate` & `/deactivate` | `ADMIN` | Toggle user active status |
| `POST` | `/api/users/{id}/reset-password` | `ADMIN` | Reset a user's password |

All errors return `{ timestamp, status, error, message, path, fieldErrors[] }`.

## Status & Deletion Rules
- **Requisition transitions**: `DRAFT → SUBMITTED → APPROVED | REJECTED → CLOSED`; `CANCELLED` from `DRAFT | SUBMITTED | APPROVED`. Requesters can only edit, submit, or cancel their own `DRAFT` requisitions.
- **PO transitions**: `DRAFT → ISSUED → PARTIALLY_RECEIVED → RECEIVED`; `CANCELLED` from `DRAFT | ISSUED`.
- **Quotation acceptance**: Accepting a quotation marks competing non-expired quotes for the same requisition as `REJECTED`.
- **Delete protection**:
  - Suppliers referenced by quotations or POs → `409 Conflict` with exact counts.
  - Products referenced by requisitions → `409 Conflict`.
  - Requisitions referenced by quotations or POs → `409 Conflict`.
  - Only `DRAFT` requisitions, `DRAFT` POs, and `RECEIVED | REJECTED | EXPIRED` quotations can be deleted.

## Testing & Build
```powershell
# Backend unit tests
mvn -f backend/pom.xml test

# Frontend production build
npm --prefix frontend run build
```

## Postman Import
1. Open Postman → **Import**.
2. Select `postman/procurement.postman_collection.json` and `postman/procurement.postman_environment.json`.
3. Choose the **Procurement Local** environment (`baseUrl = http://localhost:8080/api`).
4. Run the collection to authenticate (populates `jwtToken` / `requesterToken`) and test happy paths, RBAC checks, and business rule rejections (`400` / `409`).
