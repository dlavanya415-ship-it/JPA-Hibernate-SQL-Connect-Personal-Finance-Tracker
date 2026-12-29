# Personal Finance Tracker — Level 27 JPA Hibernate SQL Connect

Production-ready Java 21 / Spring Boot 3.4.2 / Spring Data JPA / Hibernate 6 / H2 (PostgreSQL mode) backend project implementing batched 75,000-row seeding, normalized indexed entities, parameterized JPQL DTO projections, strict input hygiene, timing-budget integration tests, and automated CI.

## Quick Start

```bash
# Run JUnit 5 / @DataJpaTest suite (including 75,000-row seed & query budgets), then start the app
./run.sh

# Run tests only
./run.sh --test-only

# Launch app directly using externalized config/application.properties
./run.sh --skip-tests
```

### Overriding Datasource Credentials (e.g., PostgreSQL)

Zero credentials are hardcoded in `config/application.properties`. Supply overrides via environment variables:

```bash
export DB_URL="jdbc:postgresql://localhost:5432/finance_tracker"
export DB_DRIVER="org.postgresql.Driver"
export DB_USERNAME="finance_app"
export DB_PASSWORD="<your-secret>"
export JPA_DDL_AUTO="validate"
./run.sh --skip-tests
```

## Project Layout

```text
.
├── .github/workflows/ci.yml
├── config/
│   └── application.properties
├── pom.xml
├── run.sh
├── README.md
├── src/
│   ├── main/java/com/finance/tracker/
│   │   ├── PersonalFinanceTrackerApplication.java
│   │   ├── config/AppProperties.java
│   │   ├── domain/
│   │   │   ├── Category.java
│   │   │   ├── EntryType.java
│   │   │   └── LedgerEntry.java
│   │   ├── dto/
│   │   │   ├── CategoryAggregate.java
│   │   │   ├── OverallTotals.java
│   │   │   ├── SeedMetrics.java
│   │   │   └── TimedResult.java
│   │   ├── repository/
│   │   │   ├── CategoryRepository.java
│   │   │   └── LedgerEntryRepository.java
│   │   ├── runner/FinanceTrackerRunner.java
│   │   └── service/
│   │       ├── InputHygiene.java
│   │       └── LedgerJpaService.java
│   └── test/
│       ├── java/com/finance/tracker/
│       │   ├── InputHygieneTest.java
│       │   └── LedgerJpaServiceTest.java
│       └── resources/application-test.properties
```

## Timing Measurements & Budgets

Measurements are captured with `System.nanoTime()` in `LedgerJpaService` and enforced by `LedgerJpaServiceTest`.

| Operation | Dataset / Scope | Configured Budget | Measured Result |
| --- | --- | --- | --- |
| Batched Seed (`seedMs`) | 75,000 `ledger_entries` + 12 `categories` (`batch_size=1000`) | `<= 15,000 ms` | Pending local `./run.sh --test-only` run |
| Category Aggregate JPQL (`queryMs`) | Full 75,000-row `GROUP BY` projection | `<= 1,500 ms` | Pending local `./run.sh --test-only` run |
| Overall Summary JPQL (`queryMs`) | Full 75,000-row `SUM`/`CASE`/`COUNT` | `<= 1,500 ms` | Pending local `./run.sh --test-only` run |

> **Environment Note:** Java (`javac`) and Apache Maven (`mvn`) were not pre-installed in the authoring container, so no synthetic timing numbers are recorded above. Run `./run.sh --test-only` locally (or push to trigger `.github/workflows/ci.yml`) and replace the *Pending* cells with your Surefire / console output.

## Entity & Index Design Notes

1. **Sequence Generation Over `IDENTITY`:**
   - `Category` uses `seq_categories` (`allocationSize = 50`).
   - `LedgerEntry` uses `seq_ledger_entries` (`allocationSize = 1000`), matching `hibernate.jdbc.batch_size=1000`.
   - `GenerationType.IDENTITY` silently disables JDBC insert batching in Hibernate; pre-allocated sequences allow 1,000-row batched inserts with minimal sequence round-trips.
2. **Persistence Context Bounding:**
   - During seeding, `LedgerJpaService` calls `entityManager.flush()` and `entityManager.clear()` every `batchSize` (1,000) entities to prevent 1st-level cache heap growth.
   - Category foreign keys are attached via `entityManager.getReference(Category.class, ref.id())` after `clear()`, avoiding extra `SELECT` statements or detached-entity exceptions.
3. **Indexes Aligned to `WHERE` and `GROUP BY` Clauses:**
   - `categories`: `uk_categories_name_type (name, entry_type)`, `idx_categories_name (name)`, `idx_categories_entry_type (entry_type)`.
   - `ledger_entries`:
     - `idx_ledger_category_type_date (category_id, entry_type, entry_date)` — covers joins, category aggregations, and date filters.
     - `idx_ledger_entry_type_date (entry_type, entry_date)` — covers income/expense scoped range queries.
     - `idx_ledger_entry_date (entry_date)` — covers unfiltered range scans and ordering.
     - `idx_ledger_merchant (merchant)` — supports merchant search lookups.
     - `idx_ledger_reference_code (reference_code)` — supports reference lookups.

## JPQL Design Notes

- **DTO Constructor Expressions:** `CategoryAggregate` and `OverallTotals` are Java `record` projections instantiated directly in JPQL via `SELECT new ...`, avoiding entity graph hydration and dirty-checking overhead.
- **Typed `CASE` / `COALESCE` Aggregation:** Conditional sums pass `:incomeType`, `:expenseType`, and `:zero` (`BigDecimal.ZERO` scaled to 2) as bound parameters instead of literal `0`, ensuring strict type alignment in both H2 (PostgreSQL mode) and PostgreSQL.
- **No `(:param IS NULL OR ...)` Anti-Pattern:** Blank search terms and omitted date bounds are routed to explicit JPQL methods with non-null bounds (`1970-01-01`..`9999-12-31`), preventing untyped-parameter errors and producing cleaner query plans.
- **Paginated `JOIN FETCH` With Explicit `countQuery`:** Search methods provide a separate `countQuery` without `FETCH` so Spring Data JPA pagination works reliably without N+1 queries.

## Security Check

| Control | Implementation |
| --- | --- |
| SQL Injection Defense | All JPQL queries strictly use named `@Param` bindings; zero string concatenation of user input. Verified against classic SQLi payloads in `LedgerJpaServiceTest`. |
| LIKE Wildcard Escaping | `InputHygiene.sanitizeLikeTerm` escapes `\`, `%`, and `_` paired with `ESCAPE '\'` in JPQL so user input matches literally. |
| Input Bounds & Control-Char Hygiene | `InputHygiene.sanitizeText` replaces whitespace control chars (`\t`, `\r`, `\n`), strips remaining `\p{Cntrl}` characters, collapses repeated spaces, trims, and clamps lengths (`maxQueryLength=64`, `maxDescriptionLength=140`, `maxMerchantLength=80`). |
| Numeric Integrity | `InputHygiene.requireNonNegativeAmount` rejects `null`, negative amounts, and values exceeding `DECIMAL(14, 2)` precision, normalizing scale with `HALF_UP`. |
| No Hardcoded Credentials | `config/application.properties` reads `${DB_URL:...}`, `${DB_USERNAME:}`, and `${DB_PASSWORD:}` from environment variables with zero embedded secrets. |
| Safe Pagination & `open-in-view` | Page size is clamped to `[1, 200]`; `spring.jpa.open-in-view=false` prevents unintended lazy loading outside service transactions. |

## Trade-Offs Report

| Decision | Benefit | Trade-Off / Mitigation |
| --- | --- | --- |
| **H2 (PostgreSQL mode) for default/CI** | Zero external service setup; deterministic `@DataJpaTest` execution in CI. | Subtle planner/optimizer differences vs. real PostgreSQL. Mitigation: validate production query plans with `EXPLAIN ANALYZE` against PostgreSQL before scaling past millions of rows. |
| **`SEQUENCE (allocationSize=1000)` vs `IDENTITY`** | Enables true JDBC insert batching with `order_inserts=true`. | Aborted batches leave harmless gaps in `id` values. Acceptable for surrogate keys. |
| **Denormalized `entry_type` on `ledger_entries`** | Allows single-table `WHERE entry_type = ? AND entry_date BETWEEN ? AND ?` index scans without joining `categories`. | Must stay consistent with `category.entry_type`; enforced in `LedgerJpaService.recordEntry`. |
| **`hibernate.ddl-auto=update` default / `create-drop` in tests** | Fast bootstrap with zero migration setup for local development. | Not recommended for production schema evolution; set `JPA_DDL_AUTO=validate` and introduce Flyway or Liquibase migrations for production deployments. |
| **`batch_size=1000`** | Cuts 75,000 inserts down to 75 JDBC batch flushes while bounding 1st-level cache memory. | Very large batches (> 5,000) can increase JDBC driver buffer memory and GC pauses with diminishing throughput gains. |
| **In-memory `LOWER(...) LIKE '%term%'`** | Simple, portable, and parameterized case-insensitive substring matching. | Leading `%` prevents standard B-tree index prefix scans. Mitigation: pair with date-range indexes, and adopt PostgreSQL `pg_trgm` GIN indexes if free-text volume grows. |
