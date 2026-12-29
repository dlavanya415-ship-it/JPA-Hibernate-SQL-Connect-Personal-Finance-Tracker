package com.finance.tracker.dto;

/**
 * Timing and volume telemetry returned by batched seeding.
 */
public record SeedMetrics(
        int categoriesSeeded,
        long entriesSeeded,
        int batchSize,
        long seedMs,
        long seedBudgetMs
) {
    public boolean withinBudget() {
        return seedMs <= seedBudgetMs;
    }
}
