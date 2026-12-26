# Blockers Log

_No active blockers._

- Resolved: Apache Maven 3.9.9 is installed at `C:\tools\apache-maven-3.9.9\bin`.
- Resolved: Angular 19 production build (`npm --prefix frontend run build`) passes with zero errors (`fonts: false` configured in `angular.json` so builds succeed offline as well).
- Pending manual confirmation: Loading `database/schema.sql` (contains `DROP TABLE` statements!) and `database/sample-data.sql` onto any existing MySQL database should only be done after backing up or confirming you want a fresh reset.
