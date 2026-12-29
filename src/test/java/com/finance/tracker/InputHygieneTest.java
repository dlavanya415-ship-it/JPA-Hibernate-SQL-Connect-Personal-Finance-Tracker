package com.finance.tracker;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.finance.tracker.service.InputHygiene;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class InputHygieneTest {

    @Test
    void sanitizeTextStripsControlCharactersCollapsesSpacesAndClamps() {
        String raw = "  \u0000Salary\t\r\n  Bonus\u0007\u007F  Deposit  ";
        assertThat(InputHygiene.sanitizeText(raw, 64)).isEqualTo("Salary Bonus Deposit");
        assertThat(InputHygiene.sanitizeText("A".repeat(120), 32)).hasSize(32);
        assertThat(InputHygiene.sanitizeText(null, 32)).isEmpty();
    }

    @Test
    void sanitizeLikeTermEscapesWildcardsWithoutTruncatingEscapeSequences() {
        String raw = "100%_match\\path";
        assertThat(InputHygiene.sanitizeLikeTerm(raw, 64)).isEqualTo("100\\%\\_match\\\\path");

        String longInput = "a".repeat(63) + "%ignored";
        assertThat(InputHygiene.sanitizeLikeTerm(longInput, 64)).isEqualTo("a".repeat(63) + "\\%");
    }

    @Test
    void requireNonNegativeAmountValidatesScaleAndBounds() {
        assertThat(InputHygiene.requireNonNegativeAmount(new BigDecimal("0"), "amount"))
                .isEqualByComparingTo("0.00");
        assertThat(InputHygiene.requireNonNegativeAmount(new BigDecimal("19.995"), "amount"))
                .isEqualByComparingTo("20.00");

        assertThatThrownBy(() -> InputHygiene.requireNonNegativeAmount(null, "amount"))
                .isInstanceOf(NullPointerException.class);
        assertThatThrownBy(() -> InputHygiene.requireNonNegativeAmount(new BigDecimal("-0.01"), "amount"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("non-negative");
        assertThatThrownBy(() -> InputHygiene.requireNonNegativeAmount(new BigDecimal("1000000000000.00"), "amount"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("maximum integer precision");
    }

    @Test
    void validateDateRangeRejectsInvertedDates() {
        InputHygiene.validateDateRange(LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31));
        InputHygiene.validateDateRange(null, LocalDate.of(2026, 12, 31));

        assertThatThrownBy(() -> InputHygiene.validateDateRange(
                LocalDate.of(2026, 12, 31),
                LocalDate.of(2026, 1, 1)
        )).isInstanceOf(IllegalArgumentException.class);
    }
}
