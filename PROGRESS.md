# Progress Tracker

- [x] 1. Repo, folders, `.gitignore`, `DECISIONS.md`, `BLOCKERS.md`
- [x] 2. Database scripts (`/database/schema.sql`, `/database/sample-data.sql`) and `/docs/er-diagram.md`
- [x] 3. Spring Boot backend (entities, repositories, DTOs, services with rules, controllers, error handling, Swagger UI)
- [ ] 4. Start backend in background, curl-test all resources and business rule failures, stop backend *(blocked: `mvn` not on PATH — see `BLOCKERS.md`)*
- [x] 5. Angular app in `/frontend`, design system (cream/pastel tokens, Material custom theme, animations), and responsive shell
- [x] 6. Core models, base + resource HttpClient services, error interceptor, toast service, and shared reusable components
- [x] 7. All feature pages (Dashboard, Suppliers, Products, Requisitions, Quotations + Comparison, Purchase Orders, Not Found, Style Guide)
- [ ] 8. `ng build` with zero errors
- [ ] 9. Postman collection `/postman/procurement.postman_collection.json` and environment file
- [ ] 10. Backend unit / MockMvc tests for business rules (`mvn -B test`)
- [ ] 11. `/docs/test-report.md` with honest Actual results
- [ ] 12. `README.md` with full documentation and run instructions
- [ ] 13. Final self-audit against every prompt requirement
