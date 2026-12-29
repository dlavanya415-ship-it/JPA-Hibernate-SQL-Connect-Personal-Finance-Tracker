package com.finance.tracker;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.finance.tracker.config.AppProperties;
import com.finance.tracker.domain.EntryType;
import com.finance.tracker.domain.LedgerEntry;
import com.finance.tracker.dto.CategoryAggregate;
import com.finance.tracker.dto.OverallTotals;
import com.finance.tracker.dto.SeedMetrics;
import com.finance.tracker.dto.TimedResult;
import com.finance.tracker.repository.CategoryRepository;
import com.finance.tracker.repository.LedgerEntryRepository;
import com.finance.tracker.service.LedgerJpaService;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest
@ActiveProfiles("test")
@EnableConfigurationProperties(AppProperties.class)
@Import(LedgerJpaService.class)
class LedgerJpaServiceTest {

    @Autowired
    private LedgerJpaService ledgerJpaService;

    @Autowired
    private LedgerEntryRepository ledgerEntryRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private AppProperties appProperties;

    @Autowired
    private EntityManager entityManager;

    @Test
    void bindsExternalizedBatchHygieneAndBudgetProperties() {
        assertThat(appProperties.datasetSize()).isEqualTo(75_000);
        assertThat(appProperties.batchSize()).isEqualTo(1_000);
        assertThat(appProperties.maxQueryLength()).isEqualTo(64);
        assertThat(appProperties.maxDescriptionLength()).isEqualTo(140);
        assertThat(appProperties.timing().seedBudgetMs()).isEqualTo(15_000L);
        assertThat(appProperties.timing().queryBudgetMs()).isEqualTo(1_500L);
    }

    @Test
    void seeds75000EntriesWithinTimingBudgetAndAggregatesAccurately() {
        SeedMetrics seedMetrics = ledgerJpaService.seedConfiguredDataset();

        assertThat(seedMetrics.categoriesSeeded()).isEqualTo(12);
        assertThat(seedMetrics.entriesSeeded()).isEqualTo(75_000L);
        assertThat(seedMetrics.batchSize()).isEqualTo(1_000);
        assertThat(ledgerEntryRepository.count()).isEqualTo(75_000L);
        assertThat(seedMetrics.seedMs())
                .as("seedMs (%dms) must stay within seedBudgetMs (%dms)",
                        seedMetrics.seedMs(), seedMetrics.seedBudgetMs())
                .isLessThanOrEqualTo(seedMetrics.seedBudgetMs());

        TimedResult<List<CategoryAggregate>> aggResult = ledgerJpaService.queryCategoryAggregates(null, null, null);
        assertThat(aggResult.queryMs())
                .as("queryMs (%dms) must stay within queryBudgetMs (%dms)",
                        aggResult.queryMs(), aggResult.queryBudgetMs())
                .isLessThanOrEqualTo(aggResult.queryBudgetMs());
        assertThat(aggResult.data()).hasSize(12);

        long totalCount = aggResult.data().stream().mapToLong(CategoryAggregate::entryCount).sum();
        assertThat(totalCount).isEqualTo(75_000L);

        BigDecimal incomeSum = BigDecimal.ZERO;
        BigDecimal expenseSum = BigDecimal.ZERO;
        for (CategoryAggregate agg : aggResult.data()) {
            assertThat(agg.netAmount()).isEqualByComparingTo(agg.totalIncome().subtract(agg.totalExpense()));
            incomeSum = incomeSum.add(agg.totalIncome());
            expenseSum = expenseSum.add(agg.totalExpense());
        }

        TimedResult<OverallTotals> summary = ledgerJpaService.summarize(null, null);
        assertThat(summary.queryMs()).isLessThanOrEqualTo(summary.queryBudgetMs());
        assertThat(summary.data().entryCount()).isEqualTo(75_000L);
        assertThat(summary.data().totalIncome()).isEqualByComparingTo(incomeSum);
        assertThat(summary.data().totalExpense()).isEqualByComparingTo(expenseSum);
        assertThat(summary.data().netBalance()).isEqualByComparingTo(incomeSum.subtract(expenseSum));
    }

    @Test
    void parameterizedJpqlBlocksSqlInjectionAndEscapesWildcards() {
        ledgerJpaService.seedDataset(500);
        ledgerJpaService.recordEntry(
                "Software",
                EntryType.EXPENSE,
                new BigDecimal("49.00"),
                LocalDate.of(2026, 6, 15),
                "DevOps_100%",
                "Literal wildcard check",
                "TX-WILD-1"
        );

        long baselineCount = ledgerEntryRepository.count();

        List<String> payloads = List.of(
                "' OR 1=1 --",
                "'; DROP TABLE ledger_entries; --",
                "%' UNION SELECT * FROM categories --",
                "\" OR \"\"=\"",
                "admin\u0000\r\n'--"
        );

        for (String payload : payloads) {
            TimedResult<List<CategoryAggregate>> agg = ledgerJpaService.queryCategoryAggregates(null, null, payload);
            assertThat(agg.data()).isEmpty();

            TimedResult<Page<LedgerEntry>> page = ledgerJpaService.searchEntries(null, null, null, payload, 0, 20);
            assertThat(page.data().getContent()).isEmpty();
        }

        // Literal % and _ must only match the single row containing "DevOps_100%".
        TimedResult<Page<LedgerEntry>> wildcardMatch = ledgerJpaService.searchEntries(
                null, null, EntryType.EXPENSE, "_100%", 0, 20);
        assertThat(wildcardMatch.data().getTotalElements()).isEqualTo(1L);
        assertThat(wildcardMatch.data().getContent().getFirst().getMerchant()).isEqualTo("DevOps_100%");

        assertThat(ledgerEntryRepository.count()).isEqualTo(baselineCount);
    }

    @Test
    void recordEntryAppliesInputHygieneAndRejectsInvalidAmounts() {
        LedgerEntry saved = ledgerJpaService.recordEntry(
                "  Groceries\u0000\t ",
                EntryType.EXPENSE,
                new BigDecimal("82.456"),
                LocalDate.of(2026, 5, 20),
                "  Fresh\r\nMarket\u007F  ",
                "D".repeat(220),
                "  REF-99\t"
        );

        assertThat(saved.getCategory().getName()).isEqualTo("Groceries");
        assertThat(saved.getMerchant()).isEqualTo("Fresh Market");
        assertThat(saved.getDescription()).hasSize(appProperties.maxDescriptionLength());
        assertThat(saved.getReferenceCode()).isEqualTo("REF-99");
        assertThat(saved.getAmount()).isEqualByComparingTo("82.46");
        assertThat(categoryRepository.findAll()).hasSize(1);

        assertThatThrownBy(() -> ledgerJpaService.recordEntry(
                "Groceries",
                EntryType.EXPENSE,
                new BigDecimal("-1.00"),
                LocalDate.of(2026, 5, 20),
                "Fresh Market",
                "Negative test",
                "REF-NEG"
        )).isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("non-negative");
    }

    @Test
    void filtersCategoryAggregatesByDateRange() {
        ledgerJpaService.recordEntry(
                "Salary", EntryType.INCOME, new BigDecimal("5000.00"),
                LocalDate.of(2026, 1, 15), "Acme Corp", "Jan payroll", "TX-1"
        );
        ledgerJpaService.recordEntry(
                "Salary", EntryType.INCOME, new BigDecimal("5200.00"),
                LocalDate.of(2026, 6, 15), "Acme Corp", "Jun payroll", "TX-2"
        );
        ledgerJpaService.recordEntry(
                "Housing", EntryType.EXPENSE, new BigDecimal("2100.00"),
                LocalDate.of(2026, 6, 1), "City Mgmt", "Jun rent", "TX-3"
        );

        TimedResult<List<CategoryAggregate>> juneOnly = ledgerJpaService.queryCategoryAggregates(
                LocalDate.of(2026, 6, 1),
                LocalDate.of(2026, 6, 30),
                null
        );

        assertThat(juneOnly.data()).hasSize(2);
        TimedResult<OverallTotals> juneSummary = ledgerJpaService.summarize(
                LocalDate.of(2026, 6, 1),
                LocalDate.of(2026, 6, 30)
        );
        assertThat(juneSummary.data().totalIncome()).isEqualByComparingTo("5200.00");
        assertThat(juneSummary.data().totalExpense()).isEqualByComparingTo("2100.00");
        assertThat(juneSummary.data().netBalance()).isEqualByComparingTo("3100.00");
    }

    @Test
    @SuppressWarnings("unchecked")
    void schemaContainsDeclaredWhereAndGroupByIndexes() {
        List<String> indexNames = entityManager.createNativeQuery("""
                        SELECT LOWER(INDEX_NAME)
                        FROM INFORMATION_SCHEMA.INDEXES
                        WHERE LOWER(TABLE_NAME) IN ('categories', 'ledger_entries')
                        """)
                .getResultList();

        assertThat(indexNames).contains(
                "idx_categories_name",
                "idx_categories_entry_type",
                "idx_ledger_category_type_date",
                "idx_ledger_entry_type_date",
                "idx_ledger_entry_date",
                "idx_ledger_merchant",
                "idx_ledger_reference_code"
        );
    }
}
