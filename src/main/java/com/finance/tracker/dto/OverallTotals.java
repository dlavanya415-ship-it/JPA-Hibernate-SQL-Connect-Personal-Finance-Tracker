package com.finance.tracker.dto;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Overall ledger summary across a date range.
 */
public record OverallTotals(
        long entryCount,
        BigDecimal totalIncome,
        BigDecimal totalExpense,
        BigDecimal netBalance
) {
    private static final BigDecimal ZERO_SCALED = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    /**
     * Constructor invoked directly by JPQL {@code SELECT new com.finance.tracker.dto.OverallTotals(...)}.
     */
    public OverallTotals(Long entryCount, BigDecimal totalIncome, BigDecimal totalExpense) {
        this(
                entryCount == null ? 0L : entryCount,
                normalize(totalIncome),
                normalize(totalExpense),
                normalize(totalIncome).subtract(normalize(totalExpense)).setScale(2, RoundingMode.HALF_UP)
        );
    }

    private static BigDecimal normalize(BigDecimal value) {
        return value == null ? ZERO_SCALED : value.setScale(2, RoundingMode.HALF_UP);
    }
}
