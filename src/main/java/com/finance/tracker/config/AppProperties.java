package com.finance.tracker.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

/**
 * Strongly typed configuration bound from {@code config/application.properties}.
 */
@Validated
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @Min(1) @Max(1_000_000) @DefaultValue("75000") int datasetSize,
        @Min(1) @Max(10_000) @DefaultValue("1000") int batchSize,
        @Min(1) @Max(256) @DefaultValue("64") int maxQueryLength,
        @Min(1) @Max(160) @DefaultValue("140") int maxDescriptionLength,
        @Min(1) @Max(80) @DefaultValue("80") int maxMerchantLength,
        @DefaultValue("27042026") long randomSeed,
        @DefaultValue("true") boolean seedOnStartup,
        @Valid @NotNull @DefaultValue Timing timing
) {
    /**
     * Latency budgets (milliseconds) enforced in integration tests and reported on startup.
     */
    public record Timing(
            @Positive @DefaultValue("15000") long seedBudgetMs,
            @Positive @DefaultValue("1500") long queryBudgetMs
    ) {
    }
}
