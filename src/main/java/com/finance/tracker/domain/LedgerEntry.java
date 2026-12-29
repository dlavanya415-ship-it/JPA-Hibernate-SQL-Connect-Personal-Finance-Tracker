package com.finance.tracker.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;

/**
 * High-volume financial ledger entry mapped for batched JDBC inserts and indexed JPQL analytics.
 *
 * <p>Uses {@link GenerationType#SEQUENCE} with {@code allocationSize = 1000} aligned to
 * {@code hibernate.jdbc.batch_size=1000}; {@code GenerationType.IDENTITY} would silently disable
 * Hibernate insert batching.
 */
@Entity
@Table(
        name = "ledger_entries",
        indexes = {
                @Index(name = "idx_ledger_category_type_date", columnList = "category_id, entry_type, entry_date"),
                @Index(name = "idx_ledger_entry_type_date", columnList = "entry_type, entry_date"),
                @Index(name = "idx_ledger_entry_date", columnList = "entry_date"),
                @Index(name = "idx_ledger_merchant", columnList = "merchant"),
                @Index(name = "idx_ledger_reference_code", columnList = "reference_code")
        }
)
public class LedgerEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "ledger_entry_seq_gen")
    @SequenceGenerator(name = "ledger_entry_seq_gen", sequenceName = "seq_ledger_entries", allocationSize = 1000)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "category_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_ledger_entries_category")
    )
    private Category category;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "entry_type", nullable = false, length = 16)
    private EntryType entryType;

    @NotNull
    @PositiveOrZero
    @Digits(integer = 12, fraction = 2)
    @Column(name = "amount", nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @NotNull
    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @NotBlank
    @Size(max = 80)
    @Column(name = "merchant", nullable = false, length = 80)
    private String merchant;

    @NotBlank
    @Size(max = 160)
    @Column(name = "description", nullable = false, length = 160)
    private String description;

    @NotBlank
    @Size(max = 40)
    @Column(name = "reference_code", nullable = false, length = 40)
    private String referenceCode;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected LedgerEntry() {
        // Required by JPA
    }

    public LedgerEntry(
            Category category,
            EntryType entryType,
            BigDecimal amount,
            LocalDate entryDate,
            String merchant,
            String description,
            String referenceCode
    ) {
        this.category = Objects.requireNonNull(category, "category must not be null");
        this.entryType = Objects.requireNonNull(entryType, "entryType must not be null");
        this.amount = Objects.requireNonNull(amount, "amount must not be null");
        this.entryDate = Objects.requireNonNull(entryDate, "entryDate must not be null");
        this.merchant = Objects.requireNonNull(merchant, "merchant must not be null");
        this.description = Objects.requireNonNull(description, "description must not be null");
        this.referenceCode = Objects.requireNonNull(referenceCode, "referenceCode must not be null");
        this.createdAt = Instant.now();
    }

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public Category getCategory() {
        return category;
    }

    public EntryType getEntryType() {
        return entryType;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public LocalDate getEntryDate() {
        return entryDate;
    }

    public String getMerchant() {
        return merchant;
    }

    public String getDescription() {
        return description;
    }

    public String getReferenceCode() {
        return referenceCode;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
