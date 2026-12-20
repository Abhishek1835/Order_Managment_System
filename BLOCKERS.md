# Blockers Log

1. **Maven (`mvn`) not on PATH**: `mvn` command is not installed or not in the system `PATH` in this environment. The Spring Boot 3.4.2 backend (`backend/`) is fully written with all 5 entities, repositories, DTOs, services, business rules, controllers, exception handling, and Swagger UI, and is ready to build/run once Apache Maven is installed (`mvn spring-boot:run`) or opened in an IDE (IntelliJ / VS Code) that bundles Maven.
2. **Backend runtime & curl verification (Step 4) and `mvn -B test` (Step 10)**: Could not be executed in this session due to item #1 above. Comprehensive JUnit 5 / Mockito / MockMvc test suites are still written in `backend/src/test/` for immediate execution once Maven is available.
