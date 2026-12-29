package com.finance.tracker.service;

import com.finance.tracker.config.AppProperties;
import com.finance.tracker.domain.Category;
import com.finance.tracker.domain.EntryType;
import com.finance.tracker.domain.LedgerEntry;
import com.finance.tracker.dto.CategoryAggregate;
import com.finance.tracker.dto.OverallTotals;
import com.finance.tracker.dto.SeedMetrics;
import com.finance.tracker.dto.TimedResult;
import com.finance.tracker.repository.CategoryRepository;
import com.finance.tracker.repository.LedgerEntryRepository;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import java.util.concurrent.TimeUnit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Core persistence service coordinating normalized seeding in 1,000-row JDBC batches,
 * input hygiene enforcement, parameterized JPQL aggregations, and {@link System#nanoTime()} timing.
 */
@Service
public class LedgerJpaService {

    private static final LocalDate MIN_DATE = LocalDate.of(1970, 1, 1);
    private static final LocalDate MAX_DATE = LocalDate.of(9999, 12, 31);
    private static final BigDecimal ZERO_SCALED = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final int MAX_PAGE_SIZE = 200;
    private static final int MAX_CATEGORY_NAME_LENGTH = 64;
    private static final int MAX_REFERENCE_LENGTH = 40;

    private record CategoryBlueprint(String name, EntryType type, String description, int minCents, int maxCents, String[] merchants) {
    }

    private static final List<CategoryBlueprint> DEFAULT_CATEGORIES = List.of(
            new CategoryBlueprint("Salary", EntryType.INCOME, "Primary payroll deposits", 280000, 620000,
                    new String[]{"Northwind Payroll", "Acme Systems Payroll", "Helios Corp HR"}),
            new CategoryBlueprint("Freelance", EntryType.INCOME, "Advisory and contract billing", 45000, 185000,
                    new String[]{"Meridian Studio", "Cinder Labs", "Harbor Analytics"}),
            new CategoryBlueprint("Dividends", EntryType.INCOME, "Equity and bond distributions", 4500, 42000,
                    new String[]{"Vanguard ETF Trust", "Fidelity Brokerage", "Schwab Index Fund"}),
            new CategoryBlueprint("Rental Income", EntryType.INCOME, "Property lease payments", 95000, 165000,
                    new String[]{"Oakridge Apartments", "Pineview Tenants", "Clearwater HOA"}),
            new CategoryBlueprint("Housing", EntryType.EXPENSE, "Rent, mortgage, and HOA dues", 120000, 240000,
                    new String[]{"Firstline Mortgage", "City Property Mgmt", "Metro HOA"}),
            new CategoryBlueprint("Groceries", EntryType.EXPENSE, "Household food and staples", 2500, 18500,
                    new String[]{"Fresh Market", "Trader Pantry", "Greenleaf Co-op"}),
            new CategoryBlueprint("Utilities", EntryType.EXPENSE, "Power, water, gas, and fiber", 4500, 21000,
                    new String[]{"Pacific Electric", "City Water Works", "Sonic Fiber"}),
            new CategoryBlueprint("Transportation", EntryType.EXPENSE, "Transit, fuel, and servicing", 1500, 14000,
                    new String[]{"Metro Transit", "Harbor Fuel", "Bay Auto Service"}),
            new CategoryBlueprint("Healthcare", EntryType.EXPENSE, "Clinics, pharmacy, and dental", 2000, 35000,
                    new String[]{"Cedar Clinic", "Wellness Pharmacy", "Oak Dental"}),
            new CategoryBlueprint("Dining", EntryType.EXPENSE, "Restaurants, cafes, and takeout", 1200, 9500,
                    new String[]{"Corner Roasters", "Bistro Nine", "Noodle Bar"}),
            new CategoryBlueprint("Software", EntryType.EXPENSE, "Cloud tools and subscriptions", 900, 12000,
                    new String[]{"JetBrains", "GitHub", "Linear Software"}),
            new CategoryBlueprint("Travel", EntryType.EXPENSE, "Flights, lodging, and rail", 9500, 78000,
                    new String[]{"Amtrak Rail", "Horizon Air", "Linden Hotel"})
    );

    private final EntityManager entityManager;
    private final CategoryRepository categoryRepository;
    private final LedgerEntryRepository ledgerEntryRepository;
    private final AppProperties appProperties;

    public LedgerJpaService(
            EntityManager entityManager,
            CategoryRepository categoryRepository,
            LedgerEntryRepository ledgerEntryRepository,
            AppProperties appProperties
    ) {
        this.entityManager = entityManager;
        this.categoryRepository = categoryRepository;
        this.ledgerEntryRepository = ledgerEntryRepository;
        this.appProperties = appProperties;
    }

    /**
     * Seeds the configured {@code app.dataset-size} (default 75,000) records using batched flush/clear cycles.
     */
    @Transactional
    public SeedMetrics seedConfiguredDataset() {
        return seedDataset(appProperties.datasetSize());
    }

    /**
     * Deterministically seeds {@code targetCount} normalized ledger entries in JDBC batches.
     * Flushes and clears the Hibernate persistence context every {@code app.batch-size} rows
     * to bound heap usage and trigger JDBC batch execution.
     */
    @Transactional
    public SeedMetrics seedDataset(int targetCount) {
        if (targetCount < 0) {
            throw new IllegalArgumentException("targetCount must be non-negative");
        }

        int batchSize = appProperties.batchSize();
        long startNanos = System.nanoTime();

        List<CategoryRef> categoryRefs = ensureDefaultCategories();
        Random random = new Random(appProperties.randomSeed());
        LocalDate anchorDate = LocalDate.of(2026, 12, 1);

        // Flush categories once before clearing the persistence context inside the entry loop.
        entityManager.flush();
        entityManager.clear();

        for (int i = 0; i < targetCount; i++) {
            CategoryRef ref = pickWeightedCategory(categoryRefs, random);
            Category proxy = entityManager.getReference(Category.class, ref.id());

            long cents = ref.minCents() + random.nextInt(ref.maxCents() - ref.minCents() + 1);
            BigDecimal amount = BigDecimal.valueOf(cents, 2);
            LocalDate entryDate = anchorDate.minusDays(random.nextInt(730));
            String merchant = ref.merchants()[random.nextInt(ref.merchants().length)];
            String description = InputHygiene.sanitizeText(
                    ref.name() + " ledger entry " + (i + 1),
                    appProperties.maxDescriptionLength()
            );
            String referenceCode = "TX-" + (100_000L + i);

            LedgerEntry entry = new LedgerEntry(
                    proxy,
                    ref.type(),
                    amount,
                    entryDate,
                    merchant,
                    description,
                    referenceCode
            );
            entityManager.persist(entry);

            if ((i + 1) % batchSize == 0) {
                entityManager.flush();
                entityManager.clear();
            }
        }

        entityManager.flush();
        entityManager.clear();

        long seedMs = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - startNanos);
        return new SeedMetrics(
                categoryRefs.size(),
                targetCount,
                batchSize,
                seedMs,
                appProperties.timing().seedBudgetMs()
        );
    }

    /**
     * Records a single validated ledger entry, creating the normalized category if absent.
     */
    @Transactional
    public LedgerEntry recordEntry(
            String categoryName,
            EntryType entryType,
            BigDecimal amount,
            LocalDate entryDate,
            String merchant,
            String description,
            String referenceCode
    ) {
        Objects.requireNonNull(entryType, "entryType must not be null");
        Objects.requireNonNull(entryDate, "entryDate must not be null");

        String cleanCategory = InputHygiene.requireSanitizedText(
                categoryName, MAX_CATEGORY_NAME_LENGTH, "categoryName");
        String cleanMerchant = InputHygiene.requireSanitizedText(
                merchant, appProperties.maxMerchantLength(), "merchant");
        String cleanDescription = InputHygiene.requireSanitizedText(
                description, appProperties.maxDescriptionLength(), "description");
        String cleanRef = InputHygiene.requireSanitizedText(
                referenceCode, MAX_REFERENCE_LENGTH, "referenceCode");
        BigDecimal cleanAmount = InputHygiene.requireNonNegativeAmount(amount, "amount");

        Category category = categoryRepository
                .findByNameIgnoreCaseAndEntryType(cleanCategory, entryType)
                .orElseGet(() -> categoryRepository.save(
                        new Category(cleanCategory, entryType, "User-defined " + entryType.name().toLowerCase() + " category")
                ));

        if (category.getEntryType() != entryType) {
            throw new IllegalArgumentException("EntryType does not match category classification");
        }

        LedgerEntry entry = new LedgerEntry(
                category,
                entryType,
                cleanAmount,
                entryDate,
                cleanMerchant,
                cleanDescription,
                cleanRef
        );
        return ledgerEntryRepository.save(entry);
    }

    /**
     * Aggregates income, expense, and net amounts per category using parameterized JPQL DTO projections.
     */
    @Transactional(readOnly = true)
    public TimedResult<List<CategoryAggregate>> queryCategoryAggregates(
            LocalDate fromDate,
            LocalDate toDate,
            String rawSearch
    ) {
        InputHygiene.validateDateRange(fromDate, toDate);
        LocalDate effectiveFrom = fromDate != null ? fromDate : MIN_DATE;
        LocalDate effectiveTo = toDate != null ? toDate : MAX_DATE;
        String escapedTerm = InputHygiene.sanitizeLikeTerm(rawSearch, appProperties.maxQueryLength());

        long startNanos = System.nanoTime();
        List<CategoryAggregate> aggregates = escapedTerm.isEmpty()
                ? ledgerEntryRepository.aggregateByDateRange(
                        effectiveFrom, effectiveTo, EntryType.INCOME, EntryType.EXPENSE, ZERO_SCALED)
                : ledgerEntryRepository.aggregateByDateRangeAndSearch(
                        effectiveFrom, effectiveTo, escapedTerm, EntryType.INCOME, EntryType.EXPENSE, ZERO_SCALED);
        long queryMs = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - startNanos);

        return new TimedResult<>(aggregates, queryMs, appProperties.timing().queryBudgetMs());
    }

    /**
     * Computes overall income, expense, net balance, and entry count for a date window.
     */
    @Transactional(readOnly = true)
    public TimedResult<OverallTotals> summarize(LocalDate fromDate, LocalDate toDate) {
        InputHygiene.validateDateRange(fromDate, toDate);
        LocalDate effectiveFrom = fromDate != null ? fromDate : MIN_DATE;
        LocalDate effectiveTo = toDate != null ? toDate : MAX_DATE;

        long startNanos = System.nanoTime();
        OverallTotals totals = ledgerEntryRepository.summarizeRange(
                effectiveFrom, effectiveTo, EntryType.INCOME, EntryType.EXPENSE, ZERO_SCALED);
        long queryMs = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - startNanos);

        return new TimedResult<>(totals, queryMs, appProperties.timing().queryBudgetMs());
    }

    /**
     * Executes a paginated, parameterized JPQL search over ledger entries with eager category fetch.
     */
    @Transactional(readOnly = true)
    public TimedResult<Page<LedgerEntry>> searchEntries(
            LocalDate fromDate,
            LocalDate toDate,
            EntryType entryType,
            String rawSearch,
            int page,
            int size
    ) {
        InputHygiene.validateDateRange(fromDate, toDate);
        LocalDate effectiveFrom = fromDate != null ? fromDate : MIN_DATE;
        LocalDate effectiveTo = toDate != null ? toDate : MAX_DATE;
        String escapedTerm = InputHygiene.sanitizeLikeTerm(rawSearch, appProperties.maxQueryLength());
        int safePage = Math.max(0, page);
        int safeSize = Math.min(MAX_PAGE_SIZE, Math.max(1, size));
        PageRequest pageable = PageRequest.of(safePage, safeSize);

        long startNanos = System.nanoTime();
        Page<LedgerEntry> results = entryType == null
                ? ledgerEntryRepository.searchAllTypesByTerm(effectiveFrom, effectiveTo, escapedTerm, pageable)
                : ledgerEntryRepository.searchByTypeAndTerm(effectiveFrom, effectiveTo, entryType, escapedTerm, pageable);
        long queryMs = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - startNanos);

        return new TimedResult<>(results, queryMs, appProperties.timing().queryBudgetMs());
    }

    private List<CategoryRef> ensureDefaultCategories() {
        List<CategoryRef> refs = new ArrayList<>(DEFAULT_CATEGORIES.size());
        for (CategoryBlueprint bp : DEFAULT_CATEGORIES) {
            Category category = categoryRepository
                    .findByNameIgnoreCaseAndEntryType(bp.name(), bp.type())
                    .orElseGet(() -> categoryRepository.save(
                            new Category(bp.name(), bp.type(), bp.description())
                    ));
            refs.add(new CategoryRef(
                    category.getId(),
                    bp.name(),
                    bp.type(),
                    bp.minCents(),
                    bp.maxCents(),
                    bp.merchants()
            ));
        }
        return refs;
    }

    private CategoryRef pickWeightedCategory(List<CategoryRef> refs, Random random) {
        // ~20% income categories, ~80% expense categories mirrors personal finance distributions.
        int roll = random.nextInt(100);
        if (roll < 20) {
            return refs.get(random.nextInt(4));
        }
        return refs.get(4 + random.nextInt(refs.size() - 4));
    }

    private record CategoryRef(Long id, String name, EntryType type, int minCents, int maxCents, String[] merchants) {
    }
}
