package com.finance.tracker.repository;

import com.finance.tracker.domain.EntryType;
import com.finance.tracker.domain.LedgerEntry;
import com.finance.tracker.dto.CategoryAggregate;
import com.finance.tracker.dto.OverallTotals;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Spring Data JPA repository for {@link LedgerEntry} with parameterized JPQL aggregations and searches.
 *
 * <p>Avoids {@code (:param IS NULL OR ...)} predicates so H2 (PostgreSQL mode) and PostgreSQL
 * receive cleanly typed parameters and can choose index range scans deterministically.
 */
public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {

    @Query("""
            SELECT new com.finance.tracker.dto.CategoryAggregate(
                c.id,
                c.name,
                c.entryType,
                COUNT(e.id),
                COALESCE(SUM(CASE WHEN e.entryType = :incomeType THEN e.amount ELSE :zero END), :zero),
                COALESCE(SUM(CASE WHEN e.entryType = :expenseType THEN e.amount ELSE :zero END), :zero)
            )
            FROM LedgerEntry e
            JOIN e.category c
            WHERE e.entryDate BETWEEN :fromDate AND :toDate
            GROUP BY c.id, c.name, c.entryType
            ORDER BY c.entryType ASC, c.name ASC
            """)
    List<CategoryAggregate> aggregateByDateRange(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("incomeType") EntryType incomeType,
            @Param("expenseType") EntryType expenseType,
            @Param("zero") BigDecimal zero
    );

    @Query("""
            SELECT new com.finance.tracker.dto.CategoryAggregate(
                c.id,
                c.name,
                c.entryType,
                COUNT(e.id),
                COALESCE(SUM(CASE WHEN e.entryType = :incomeType THEN e.amount ELSE :zero END), :zero),
                COALESCE(SUM(CASE WHEN e.entryType = :expenseType THEN e.amount ELSE :zero END), :zero)
            )
            FROM LedgerEntry e
            JOIN e.category c
            WHERE e.entryDate BETWEEN :fromDate AND :toDate
              AND (
                  LOWER(c.name) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                  OR LOWER(e.merchant) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
              )
            GROUP BY c.id, c.name, c.entryType
            ORDER BY c.entryType ASC, c.name ASC
            """)
    List<CategoryAggregate> aggregateByDateRangeAndSearch(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("term") String escapedTerm,
            @Param("incomeType") EntryType incomeType,
            @Param("expenseType") EntryType expenseType,
            @Param("zero") BigDecimal zero
    );

    @Query("""
            SELECT new com.finance.tracker.dto.OverallTotals(
                COUNT(e.id),
                COALESCE(SUM(CASE WHEN e.entryType = :incomeType THEN e.amount ELSE :zero END), :zero),
                COALESCE(SUM(CASE WHEN e.entryType = :expenseType THEN e.amount ELSE :zero END), :zero)
            )
            FROM LedgerEntry e
            WHERE e.entryDate BETWEEN :fromDate AND :toDate
            """)
    OverallTotals summarizeRange(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("incomeType") EntryType incomeType,
            @Param("expenseType") EntryType expenseType,
            @Param("zero") BigDecimal zero
    );

    @Query(
            value = """
                    SELECT e
                    FROM LedgerEntry e
                    JOIN FETCH e.category c
                    WHERE e.entryDate BETWEEN :fromDate AND :toDate
                      AND e.entryType = :entryType
                      AND (
                          LOWER(e.merchant) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                          OR LOWER(e.description) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                          OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                      )
                    ORDER BY e.entryDate DESC, e.id DESC
                    """,
            countQuery = """
                    SELECT COUNT(e.id)
                    FROM LedgerEntry e
                    JOIN e.category c
                    WHERE e.entryDate BETWEEN :fromDate AND :toDate
                      AND e.entryType = :entryType
                      AND (
                          LOWER(e.merchant) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                          OR LOWER(e.description) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                          OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                      )
                    """
    )
    Page<LedgerEntry> searchByTypeAndTerm(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("entryType") EntryType entryType,
            @Param("term") String escapedTerm,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT e
                    FROM LedgerEntry e
                    JOIN FETCH e.category c
                    WHERE e.entryDate BETWEEN :fromDate AND :toDate
                      AND (
                          LOWER(e.merchant) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                          OR LOWER(e.description) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                          OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                      )
                    ORDER BY e.entryDate DESC, e.id DESC
                    """,
            countQuery = """
                    SELECT COUNT(e.id)
                    FROM LedgerEntry e
                    JOIN e.category c
                    WHERE e.entryDate BETWEEN :fromDate AND :toDate
                      AND (
                          LOWER(e.merchant) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                          OR LOWER(e.description) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                          OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
                      )
                    """
    )
    Page<LedgerEntry> searchAllTypesByTerm(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("term") String escapedTerm,
            Pageable pageable
    );

    long countByEntryDateBetween(LocalDate fromDate, LocalDate toDate);
}
