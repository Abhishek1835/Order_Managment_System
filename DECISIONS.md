# Architectural & Design Decisions

1. **UI Library**: Selected **Angular Material** with a fully custom warm-cream and soft-pastel theme overriding all primary/accent/warn palettes, focus rings, form fields, datepickers, checkboxes, tables, dialogs, snackbars, and chips so zero saturated blue appears anywhere.
2. **Backend Stack**: Spring Boot 3.4.x, Java 17 compatible (`maven.compiler.release=17`), Spring Web, Spring Data JPA, Jakarta Validation, MySQL Connector/J, `springdoc-openapi-starter-webmvc-ui` for Swagger UI at `/swagger-ui.html`.
3. **Database**: MySQL 8 InnoDB (`utf8mb4`), configured strictly via environment variables with safe local defaults (`DB_URL`, `DB_USER`, `DB_PASSWORD`). `spring.jpa.hibernate.ddl-auto=validate` or `update` (using `update` with `schema.sql` as the canonical DDL so fresh MySQL instances work smoothly either way).
4. **No Auth / Security**: Per spec, no Spring Security, no login, no roles/tokens. Approval is purely a business status field on `PurchaseRequisition`.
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
10. **Fonts**: `Fraunces` (display serif for titles and large metric numerals) and `DM Sans` (clean humanist sans-serif for body/UI) loaded via Google Fonts with graceful system fallbacks.
