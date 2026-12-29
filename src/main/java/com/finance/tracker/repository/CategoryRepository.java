package com.finance.tracker.repository;

import com.finance.tracker.domain.Category;
import com.finance.tracker.domain.EntryType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Spring Data JPA repository for normalized {@link Category} records.
 */
public interface CategoryRepository extends JpaRepository<Category, Long> {

    Optional<Category> findByNameIgnoreCaseAndEntryType(String name, EntryType entryType);

    List<Category> findAllByOrderByEntryTypeAscNameAsc();

    @Query("""
            SELECT c
            FROM Category c
            WHERE LOWER(c.name) LIKE LOWER(CONCAT('%', :term, '%')) ESCAPE '\\'
            ORDER BY c.entryType ASC, c.name ASC
            """)
    List<Category> searchByNameEscaped(@Param("term") String escapedTerm);
}
