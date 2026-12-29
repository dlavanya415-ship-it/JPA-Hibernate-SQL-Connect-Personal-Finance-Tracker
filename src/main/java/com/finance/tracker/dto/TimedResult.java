package com.finance.tracker.dto;

/**
 * Wrapper pairing a query result with its wall-clock {@link System#nanoTime()} measurement.
 */
public record TimedResult<T>(
        T data,
        long queryMs,
        long queryBudgetMs
) {
    public boolean withinBudget() {
        return queryMs <= queryBudgetMs;
    }
}
