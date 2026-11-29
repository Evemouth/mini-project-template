package com.promptpack.pack;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PackRepository extends JpaRepository<Pack, Long> {

    Optional<Pack> findBySlug(String slug);

    @Query("""
            SELECT p FROM Pack p
            WHERE (:q IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(p.description) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:tag IS NULL OR LOWER(p.tags) LIKE LOWER(CONCAT('%', :tag, '%')))
            """)
    List<Pack> search(@Param("q") String q, @Param("tag") String tag);
}
