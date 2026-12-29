package com.finance.tracker.dto;

import com.finance.tracker.domain.EntryType;
import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * JPQL constructor-expression DTO projection summarizing income, expense, and net balance per category.
 */
public record CategoryAggregate(
        Long categoryId,
        String categoryName,
        EntryType categoryType,
        long entryCount,
        BigDecimal totalIncome,
        BigDecimal totalExpense,
        BigDecimal netAmount
) {
    private static final BigDecimal ZERO_SCALED = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    /**
     * Constructor invoked directly by JPQL {@code SELECT new com.finance.tracker.dto.CategoryAggregate(...)}.
     */
    public CategoryAggregate(
            Long categoryId,
            String categoryName,
            EntryType categoryType,
            Long entryCount,
            BigDecimal totalIncome,
            BigDecimal totalExpense
    ) {
        this(
                categoryId,
                categoryName,
                categoryType,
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
