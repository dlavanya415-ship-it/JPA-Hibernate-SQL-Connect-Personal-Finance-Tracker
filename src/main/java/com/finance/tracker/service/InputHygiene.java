package com.finance.tracker.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Objects;
import java.util.regex.Pattern;

/**
 * Pure input hygiene utilities enforced at the service boundary before any JPQL execution or write.
 */
public final class InputHygiene {

    private static final Pattern WHITESPACE_CONTROL = Pattern.compile("[\\t\\n\\x0B\\f\\r]+");
    private static final Pattern OTHER_CONTROL_CHARS = Pattern.compile("[\\p{Cntrl}]+");
    private static final Pattern MULTI_SPACE = Pattern.compile(" {2,}");
    private static final int MAX_INTEGER_DIGITS = 12;
    private static final int MONETARY_SCALE = 2;

    private InputHygiene() {
        // Utility class
    }

    /**
     * Strips control characters, collapses repeated whitespace, trims, and clamps length.
     */
    public static String sanitizeText(String raw, int maxLength) {
        if (maxLength <= 0) {
            throw new IllegalArgumentException("maxLength must be positive");
        }
        if (raw == null || raw.isEmpty()) {
            return "";
        }
        String normalized = WHITESPACE_CONTROL.matcher(raw).replaceAll(" ");
        normalized = OTHER_CONTROL_CHARS.matcher(normalized).replaceAll("");
        normalized = MULTI_SPACE.matcher(normalized).replaceAll(" ").trim();
        if (normalized.length() > maxLength) {
            return normalized.substring(0, maxLength).trim();
        }
        return normalized;
    }

    /**
     * Requires non-blank sanitized text clamped to {@code maxLength}.
     */
    public static String requireSanitizedText(String raw, int maxLength, String fieldName) {
        String sanitized = sanitizeText(raw, maxLength);
        if (sanitized.isEmpty()) {
            throw new IllegalArgumentException(fieldName + " must not be blank");
        }
        return sanitized;
    }

    /**
     * Sanitizes a search query and escapes SQL LIKE wildcards ({@code \}, {@code %}, {@code _})
     * so user input is matched literally under {@code ESCAPE '\'}.
     * Clamping occurs before escaping so trailing escape backslashes are never truncated.
     */
    public static String sanitizeLikeTerm(String raw, int maxQueryLength) {
        String cleaned = sanitizeText(raw, maxQueryLength);
        if (cleaned.isEmpty()) {
            return "";
        }
        return cleaned
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }

    /**
     * Validates non-null, non-negative monetary amount within DECIMAL(14, 2) bounds.
     */
    public static BigDecimal requireNonNegativeAmount(BigDecimal amount, String fieldName) {
        Objects.requireNonNull(amount, fieldName + " must not be null");
        if (amount.signum() < 0) {
            throw new IllegalArgumentException(fieldName + " must be non-negative");
        }
        BigDecimal scaled = amount.setScale(MONETARY_SCALE, RoundingMode.HALF_UP);
        int integerDigits = scaled.precision() - scaled.scale();
        if (integerDigits > MAX_INTEGER_DIGITS) {
            throw new IllegalArgumentException(
                    fieldName + " exceeds maximum integer precision of " + MAX_INTEGER_DIGITS + " digits"
            );
        }
        return scaled;
    }

    /**
     * Ensures {@code fromDate} is not after {@code toDate}.
     */
    public static void validateDateRange(LocalDate fromDate, LocalDate toDate) {
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new IllegalArgumentException("fromDate must not be after toDate");
        }
    }
}
