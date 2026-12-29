package com.finance.tracker.runner;

import com.finance.tracker.config.AppProperties;
import com.finance.tracker.dto.CategoryAggregate;
import com.finance.tracker.dto.OverallTotals;
import com.finance.tracker.dto.SeedMetrics;
import com.finance.tracker.dto.TimedResult;
import com.finance.tracker.service.LedgerJpaService;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Startup runner that seeds the configured dataset and prints measured timing and category aggregates.
 */
@Component
@ConditionalOnProperty(prefix = "app", name = "seed-on-startup", havingValue = "true", matchIfMissing = true)
public class FinanceTrackerRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(FinanceTrackerRunner.class);

    private final LedgerJpaService ledgerJpaService;
    private final AppProperties appProperties;

    public FinanceTrackerRunner(LedgerJpaService ledgerJpaService, AppProperties appProperties) {
        this.ledgerJpaService = ledgerJpaService;
        this.appProperties = appProperties;
    }

    @Override
    public void run(String... args) {
        log.info(
                "Starting Level 27 JPA Personal Finance Tracker (dataset={}, batchSize={}, maxQueryLength={})",
                appProperties.datasetSize(),
                appProperties.batchSize(),
                appProperties.maxQueryLength()
        );

        SeedMetrics seedMetrics = ledgerJpaService.seedConfiguredDataset();
        log.info(
                "Seed complete: categories={}, entries={}, batchSize={}, seedMs={}ms (budget={}ms, ok={})",
                seedMetrics.categoriesSeeded(),
                seedMetrics.entriesSeeded(),
                seedMetrics.batchSize(),
                seedMetrics.seedMs(),
                seedMetrics.seedBudgetMs(),
                seedMetrics.withinBudget()
        );

        TimedResult<List<CategoryAggregate>> aggregates = ledgerJpaService.queryCategoryAggregates(null, null, null);
        log.info(
                "CategoryAggregate JPQL query: groups={}, queryMs={}ms (budget={}ms, ok={})",
                aggregates.data().size(),
                aggregates.queryMs(),
                aggregates.queryBudgetMs(),
                aggregates.withinBudget()
        );

        for (CategoryAggregate agg : aggregates.data()) {
            log.info(
                    "  {} | {} | count={} | income={} | expense={} | net={}",
                    String.format("%-7s", agg.categoryType()),
                    String.format("%-14s", agg.categoryName()),
                    String.format("%6d", agg.entryCount()),
                    String.format("%12s", agg.totalIncome()),
                    String.format("%12s", agg.totalExpense()),
                    String.format("%12s", agg.netAmount())
            );
        }

        TimedResult<OverallTotals> summary = ledgerJpaService.summarize(null, null);
        OverallTotals t = summary.data();
        log.info(
                "Overall summary (queryMs={}ms): entries={}, totalIncome={}, totalExpense={}, netBalance={}",
                summary.queryMs(),
                t.entryCount(),
                t.totalIncome(),
                t.totalExpense(),
                t.netBalance()
        );
    }
}
