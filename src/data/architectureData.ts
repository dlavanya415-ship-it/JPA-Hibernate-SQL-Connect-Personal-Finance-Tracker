export interface ConfigSpec {
  key: string;
  defaultValue: string;
  envVar: string;
  binding: string;
  purpose: string;
}

export interface IndexSpec {
  table: 'categories' | 'ledger_entries';
  name: string;
  columns: string;
  kind: 'Unique' | 'Index';
  servesClause: string;
}

export interface JpqlQuerySpec {
  id: string;
  name: string;
  repository: string;
  returns: string;
  summary: string;
  jpql: string;
  params: { name: string; type: string; source: string }[];
  indexUsage: string;
}

export interface SecurityItem {
  control: string;
  mechanism: string;
  verifiedBy: string;
  status: string;
}

export interface TradeOffItem {
  decision: string;
  benefit: string;
  tradeOff: string;
  mitigation: string;
}

export const CONFIG_SPECS: ConfigSpec[] = [
  {
    key: 'spring.datasource.url',
    defaultValue: 'jdbc:h2:mem:finance_tracker;MODE=PostgreSQL;...',
    envVar: 'DB_URL',
    binding: 'Spring Datasource',
    purpose: 'PostgreSQL-compatible H2 in-memory URL; overridable for live PostgreSQL.',
  },
  {
    key: 'spring.datasource.username',
    defaultValue: '(empty)',
    envVar: 'DB_USERNAME',
    binding: 'Spring Datasource',
    purpose: 'Externalized credential with zero hardcoded secret in source.',
  },
  {
    key: 'spring.datasource.password',
    defaultValue: '(empty)',
    envVar: 'DB_PASSWORD',
    binding: 'Spring Datasource',
    purpose: 'Externalized secret injected via environment variable.',
  },
  {
    key: 'hibernate.jdbc.batch_size',
    defaultValue: '1000',
    envVar: 'HIBERNATE_BATCH_SIZE',
    binding: 'Hibernate Core',
    purpose: 'Groups 1,000 INSERT/UPDATE statements per JDBC batch execution.',
  },
  {
    key: 'hibernate.order_inserts / order_updates',
    defaultValue: 'true / true',
    envVar: '—',
    binding: 'Hibernate Core',
    purpose: 'Reorders SQL statements by entity type so batching is never broken.',
  },
  {
    key: 'app.dataset-size',
    defaultValue: '75000',
    envVar: 'APP_DATASET_SIZE',
    binding: 'AppProperties.datasetSize',
    purpose: 'Target deterministic row count seeded in batched flush/clear cycles.',
  },
  {
    key: 'app.max-query-length',
    defaultValue: '64',
    envVar: 'APP_MAX_QUERY_LENGTH',
    binding: 'AppProperties.maxQueryLength',
    purpose: 'Upper character bound applied before LIKE escaping and JPQL binding.',
  },
  {
    key: 'app.timing.seed-budget-ms',
    defaultValue: '15000 ms',
    envVar: 'APP_SEED_BUDGET_MS',
    binding: 'AppProperties.timing.seedBudgetMs',
    purpose: 'Assertion ceiling for 75,000-row seedMs in LedgerJpaServiceTest.',
  },
  {
    key: 'app.timing.query-budget-ms',
    defaultValue: '1500 ms',
    envVar: 'APP_QUERY_BUDGET_MS',
    binding: 'AppProperties.timing.queryBudgetMs',
    purpose: 'Assertion ceiling for 75,000-row aggregation queryMs in tests.',
  },
];

export const INDEX_SPECS: IndexSpec[] = [
  {
    table: 'categories',
    name: 'uk_categories_name_type',
    columns: '(name, entry_type)',
    kind: 'Unique',
    servesClause: 'Prevents duplicate category names per EntryType.',
  },
  {
    table: 'categories',
    name: 'idx_categories_name',
    columns: '(name)',
    kind: 'Index',
    servesClause: 'WHERE LOWER(c.name) lookups & ORDER BY c.name.',
  },
  {
    table: 'categories',
    name: 'idx_categories_entry_type',
    columns: '(entry_type)',
    kind: 'Index',
    servesClause: 'GROUP BY c.entry_type and ORDER BY c.entry_type.',
  },
  {
    table: 'ledger_entries',
    name: 'idx_ledger_category_type_date',
    columns: '(category_id, entry_type, entry_date)',
    kind: 'Index',
    servesClause: 'JOIN e.category c + GROUP BY + date-range aggregations.',
  },
  {
    table: 'ledger_entries',
    name: 'idx_ledger_entry_type_date',
    columns: '(entry_type, entry_date)',
    kind: 'Index',
    servesClause: 'WHERE e.entryType = :type AND e.entryDate BETWEEN ...',
  },
  {
    table: 'ledger_entries',
    name: 'idx_ledger_entry_date',
    columns: '(entry_date)',
    kind: 'Index',
    servesClause: 'Unfiltered date-window scans and ORDER BY entry_date DESC.',
  },
  {
    table: 'ledger_entries',
    name: 'idx_ledger_merchant',
    columns: '(merchant)',
    kind: 'Index',
    servesClause: 'Merchant filtering and lookup queries.',
  },
  {
    table: 'ledger_entries',
    name: 'idx_ledger_reference_code',
    columns: '(reference_code)',
    kind: 'Index',
    servesClause: 'Exact transaction reference lookups.',
  },
];

export const JPQL_QUERIES: JpqlQuerySpec[] = [
  {
    id: 'aggregate-range',
    name: 'aggregateByDateRange',
    repository: 'LedgerEntryRepository',
    returns: 'List<CategoryAggregate>',
    summary: 'Computes income, expense, and net balance per category directly into a Java record DTO without entity hydration.',
    jpql: `SELECT new com.finance.tracker.dto.CategoryAggregate(
    c.id,
    c.name,
    c.entryType,
    COUNT(e.id),
    COALESCE(SUM(CASE WHEN e.entryType = :incomeType THEN e.amount ELSE :zero END), :zero),
    COALESCE(SUM(CASE WHEN e.entryType = :expenseType THEN e.amount ELSE :zero END), :zero)
)
FROM LedgerEntry e
JOIN e.category c
WHERE e.entryDate BETWEEN :fromDate AND :toDate
GROUP BY c.id, c.name, c.entryType
ORDER BY c.entryType ASC, c.name ASC`,
    params: [
      { name: ':fromDate', type: 'LocalDate', source: 'Validated non-null lower bound (default 1970-01-01)' },
      { name: ':toDate', type: 'LocalDate', source: 'Validated non-null upper bound (default 9999-12-31)' },
      { name: ':incomeType', type: 'EntryType', source: 'EntryType.INCOME enum constant' },
      { name: ':expenseType', type: 'EntryType', source: 'EntryType.EXPENSE enum constant' },
      { name: ':zero', type: 'BigDecimal', source: 'BigDecimal.ZERO scaled to 2 (HALF_UP)' },
    ],
    indexUsage: 'Uses idx_ledger_entry_date for date filtering and idx_ledger_category_type_date to satisfy JOIN + GROUP BY without full entity materialization.',
  },
  {
    id: 'aggregate-search',
    name: 'aggregateByDateRangeAndSearch',
    repository: 'LedgerEntryRepository',
    returns: 'List<CategoryAggregate>',
    summary: 'Category/merchant filtered aggregation using escaped literal LIKE matching paired with ESCAPE \'\\\'.',
    jpql: `SELECT new com.finance.tracker.dto.CategoryAggregate(
    c.id,
    c.name,
    c.entryType,
    COUNT(e.id),
    COALESCE(SUM(CASE WHEN e.entryType = :incomeType THEN e.amount ELSE :zero END), :zero),
    COALESCE(SUM(CASE WHEN e.entryType = :expenseType THEN e.amount ELSE :zero END), :zero)
)
FROM LedgerEntry e
JOIN e.category c
WHERE e.entryDate BETWEEN :fromDate AND :toDate
  AND (
      LOWER(c.name) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
      OR LOWER(e.merchant) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
  )
GROUP BY c.id, c.name, c.entryType
ORDER BY c.entryType ASC, c.name ASC`,
    params: [
      { name: ':fromDate', type: 'LocalDate', source: 'Validated range start' },
      { name: ':toDate', type: 'LocalDate', source: 'Validated range end' },
      { name: ':term', type: 'String', source: 'InputHygiene.sanitizeLikeTerm(raw, maxQueryLength)' },
      { name: ':incomeType', type: 'EntryType', source: 'EntryType.INCOME' },
      { name: ':expenseType', type: 'EntryType', source: 'EntryType.EXPENSE' },
      { name: ':zero', type: 'BigDecimal', source: '0.00' },
    ],
    indexUsage: 'Narrows rows with date range index first; LIKE wildcards are escaped so % and _ cannot alter predicate selectivity.',
  },
  {
    id: 'summarize-range',
    name: 'summarizeRange',
    repository: 'LedgerEntryRepository',
    returns: 'OverallTotals',
    summary: 'Single-pass table summary returning entry count, total income, total expense, and computed net balance.',
    jpql: `SELECT new com.finance.tracker.dto.OverallTotals(
    COUNT(e.id),
    COALESCE(SUM(CASE WHEN e.entryType = :incomeType THEN e.amount ELSE :zero END), :zero),
    COALESCE(SUM(CASE WHEN e.entryType = :expenseType THEN e.amount ELSE :zero END), :zero)
)
FROM LedgerEntry e
WHERE e.entryDate BETWEEN :fromDate AND :toDate`,
    params: [
      { name: ':fromDate', type: 'LocalDate', source: 'Validated range start' },
      { name: ':toDate', type: 'LocalDate', source: 'Validated range end' },
      { name: ':incomeType', type: 'EntryType', source: 'EntryType.INCOME' },
      { name: ':expenseType', type: 'EntryType', source: 'EntryType.EXPENSE' },
      { name: ':zero', type: 'BigDecimal', source: '0.00' },
    ],
    indexUsage: 'Single-table scan over idx_ledger_entry_date without joining categories.',
  },
  {
    id: 'search-paginated',
    name: 'searchByTypeAndTerm',
    repository: 'LedgerEntryRepository',
    returns: 'Page<LedgerEntry>',
    summary: 'Paginated entry lookup using JOIN FETCH e.category c and an explicit countQuery to avoid N+1 selects.',
    jpql: `SELECT e
FROM LedgerEntry e
JOIN FETCH e.category c
WHERE e.entryDate BETWEEN :fromDate AND :toDate
  AND e.entryType = :entryType
  AND (
      LOWER(e.merchant) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
      OR LOWER(e.description) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
      OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
  )
ORDER BY e.entryDate DESC, e.id DESC`,
    params: [
      { name: ':fromDate', type: 'LocalDate', source: 'Validated range start' },
      { name: ':toDate', type: 'LocalDate', source: 'Validated range end' },
      { name: ':entryType', type: 'EntryType', source: 'EntryType filter' },
      { name: ':term', type: 'String', source: 'Sanitized and LIKE-escaped query string' },
    ],
    indexUsage: 'Uses idx_ledger_entry_type_date; page size clamped to [1, 200] in LedgerJpaService.',
  },
];

export const SECURITY_ITEMS: SecurityItem[] = [
  {
    control: 'SQL Injection Prevention',
    mechanism: 'All JPQL queries strictly use named @Param bindings; zero string concatenation of user input.',
    verifiedBy: 'LedgerJpaServiceTest.parameterizedJpqlBlocksSqlInjectionAndEscapesWildcards',
    status: 'Implemented',
  },
  {
    control: 'LIKE Wildcard Escaping',
    mechanism: 'InputHygiene.sanitizeLikeTerm escapes \\, %, and _ paired with ESCAPE \'\\\' after clamping length.',
    verifiedBy: 'InputHygieneTest + LedgerJpaServiceTest',
    status: 'Implemented',
  },
  {
    control: 'Control-Character & Length Hygiene',
    mechanism: 'Replaces tab/CR/LF with spaces, strips \\p{Cntrl}, collapses whitespace, trims, and clamps to AppProperties bounds.',
    verifiedBy: 'InputHygieneTest.sanitizeTextStripsControlCharactersCollapsesSpacesAndClamps',
    status: 'Implemented',
  },
  {
    control: 'Monetary Precision & Non-Negative Bounds',
    mechanism: 'Rejects null, negative BigDecimal values, and > 12 integer digits; normalizes scale to 2 (HALF_UP).',
    verifiedBy: 'InputHygieneTest.requireNonNegativeAmountValidatesScaleAndBounds',
    status: 'Implemented',
  },
  {
    control: 'Zero Hardcoded Credentials',
    mechanism: 'config/application.properties reads DB_URL, DB_USERNAME, and DB_PASSWORD from environment variables.',
    verifiedBy: 'Static config inspection',
    status: 'Implemented',
  },
  {
    control: 'Transaction & Lazy-Load Containment',
    mechanism: 'spring.jpa.open-in-view=false prevents lazy entity traversal outside service transactions; page size clamped to [1, 200].',
    verifiedBy: 'config/application.properties + LedgerJpaService',
    status: 'Implemented',
  },
];

export const TRADE_OFFS: TradeOffItem[] = [
  {
    decision: 'H2 (PostgreSQL mode) as default & CI database',
    benefit: 'Zero external service dependency; repeatable @DataJpaTest execution on every push.',
    tradeOff: 'Optimizer and execution plans can differ slightly from live PostgreSQL.',
    mitigation: 'Run EXPLAIN ANALYZE against PostgreSQL before scaling into multi-million row tables.',
  },
  {
    decision: 'SEQUENCE (allocationSize=1000) over IDENTITY',
    benefit: 'Enables true JDBC batched inserts alongside hibernate.order_inserts=true.',
    tradeOff: 'Rolled-back transactions leave harmless gaps in surrogate ID values.',
    mitigation: 'Use surrogate keys strictly for joins; display TX-* reference codes to users.',
  },
  {
    decision: 'Denormalized entry_type column on ledger_entries',
    benefit: 'Allows single-table range scans by type + date without joining categories.',
    tradeOff: 'Creates dual source of truth with categories.entry_type.',
    mitigation: 'Enforced in LedgerJpaService.recordEntry; keep writes routed through the service.',
  },
  {
    decision: 'ddl-auto=update default / create-drop in tests',
    benefit: 'Instant zero-migration bootstrap during development and CI tests.',
    tradeOff: 'Unsafe for automated production schema migrations.',
    mitigation: 'Set JPA_DDL_AUTO=validate and adopt Flyway/Liquibase for production rollouts.',
  },
  {
    decision: 'hibernate.jdbc.batch_size=1000',
    benefit: 'Reduces 75,000 inserts to 75 JDBC batch flushes while capping 1st-level cache heap.',
    tradeOff: 'Oversized batches (> 5,000) increase driver buffer memory with diminishing returns.',
    mitigation: 'Keep batch_size tunable via HIBERNATE_BATCH_SIZE and APP_BATCH_SIZE.',
  },
  {
    decision: 'LOWER(...) LIKE \'%term%\' free-text matching',
    benefit: 'Portable, parameterized case-insensitive substring matching across H2 and PostgreSQL.',
    tradeOff: 'Leading wildcard prevents standard B-tree prefix scans on high-cardinality text.',
    mitigation: 'Combine with date bounds; add PostgreSQL pg_trgm GIN indexes if needed at scale.',
  },
];
