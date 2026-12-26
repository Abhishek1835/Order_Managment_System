# Architectural & Design Decisions

1. **UI Library**: Selected **Angular Material** with a fully custom warm-cream and soft-pastel theme overriding all primary/accent/warn palettes, focus rings, form fields, datepickers, checkboxes, tables, dialogs, snackbars, and chips so zero saturated blue appears anywhere.
2. **Backend Stack**: Spring Boot 3.4.x, Java 17 compatible (`maven.compiler.release=17`), Spring Web, Spring Data JPA, Jakarta Validation, MySQL Connector/J, `springdoc-openapi-starter-webmvc-ui` for Swagger UI at `/swagger-ui.html`.
3. **Database**: MySQL 8 InnoDB (`utf8mb4`), configured strictly via environment variables with safe local defaults (`DB_URL`, `DB_USER`, `DB_PASSWORD`). `spring.jpa.hibernate.ddl-auto=validate` or `update` (using `update` with `schema.sql` as the canonical DDL so fresh MySQL instances work smoothly either way).
4. **Authentication & RBAC (Updated)**: Replaced the initial "no auth / 5 entities only" constraint with **Spring Security 6 + stateless JWT (`jjwt 0.12.6`) + BCrypt** and an `app_user` entity/table (6 tables total: `app_user`, `supplier`, `product`, `purchase_requisition`, `quotation`, `purchase_order`).
   - JWT secret is read from `JWT_SECRET` env variable (safe dev default in `application.yml`).
   - Accounts lock for **15 minutes** after **5 failed login attempts** (`HTTP 423 Locked`).
   - Server-side RBAC enforced via `@PreAuthorize` and service ownership checks (`REQUESTER`, `EXECUTIVE`, `MANAGER`, `DATA_ADMIN`, `ADMIN`).
   - Dev-only `DevUserSeeder` (`@Profile("dev")`) hashes demo passwords properly on startup (never plain-text SQL hashes).
   - `PurchaseRequisition` auto-fills `requestedBy` and `department` from the authenticated user on create.
5. **Auto-generated Numbers**: When `requestNumber`, `quotationNumber`, or `poNumber` is blank/omitted on POST, the backend generates `REQ-YYYY-NNNN`, `QT-YYYY-NNNN`, `PO-YYYY-NNNN` based on the highest existing numeric suffix for that year (or `maxId + 1`).
6. **Delete Policies**:
   - `Supplier`: Cannot delete if referenced by any `Quotation` or `PurchaseOrder` (409 with exact count message).
   - `Product`: Cannot delete if referenced by any `PurchaseRequisition` (409 with message).
   - `PurchaseRequisition`: Only `DRAFT` requisitions can be deleted (400/409 otherwise); also blocked (409) if referenced by quotations or purchase orders.
   - `Quotation`: Only `RECEIVED`, `REJECTED`, or `EXPIRED` quotations can be deleted (409 otherwise).
   - `PurchaseOrder`: Only `DRAFT` purchase orders can be deleted (409 otherwise).
7. **Status Transition Flows**:
   - `PurchaseRequisition`: `DRAFT -> SUBMITTED`, `DRAFT -> CANCELLED`, `SUBMITTED -> APPROVED`, `SUBMITTED -> REJECTED`, `SUBMITTED -> CANCELLED`, `APPROVED -> CLOSED`, `APPROVED -> CANCELLED`, `REJECTED -> CLOSED`. All other transitions return 400.
   - `PurchaseOrder`: `DRAFT -> ISSUED`, `DRAFT -> CANCELLED`, `ISSUED -> PARTIALLY_RECEIVED`, `ISSUED -> RECEIVED`, `ISSUED -> CANCELLED`, `PARTIALLY_RECEIVED -> RECEIVED`. All other transitions return 400.
   - `Quotation`: Accepts transitions via `POST /api/quotations/{id}/accept` (which also marks competing quotes for the same requisition as `REJECTED`) or direct update within allowed states.
8. **Comparison Endpoint**: `GET /api/requisitions/{id}/comparison` returns all quotations for that requisition sorted ascending by `quotedAmount`, with boolean flags `lowestPrice` and `fastestDelivery` computed on the server.
9. **Charts**: Rendered with pure, crisp SVG/CSS bar & donut charts using exclusively the CSS palette tokens (`--primary`, `--accent-sage`, `--accent-sand`, `--accent-blush`, `--accent-clay`, `--accent-mist`) to avoid any external chart library defaults or blue accents.
11. **3D Visualization Libraries & GeoJSON (Updated)**: Added `three` and `d3-geo` (with `@types/*`) for the lazy-loaded 3D India Delivery Map (`/delivery-map`) and the redesigned `/login` hero scene.
    - India boundary GeoJSON stored locally at `frontend/public/geo/india-states.geojson` (36 states & UTs, grouped by `st_nm` and vertex-thinned from `udit-001/india-maps-data`, Survey of India–aligned boundaries, **MIT License**).
    - Because there is **no live GPS tracking**, parcel positions along route arcs are explicitly labeled as **estimated from order and expected delivery dates**.
    - Added `delivery_site` entity/table (7 tables total: `app_user`, `supplier`, `product`, `purchase_requisition`, `quotation`, `purchase_order`, `delivery_site`), `state`/`latitude`/`longitude` on `supplier`, and `delivery_site_id` FK on `purchase_order` (required for new POs).
