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
            WHERE (LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(p.description) LIKE LOWER(CONCAT('%', :q, '%')))
              AND LOWER(p.tags) LIKE LOWER(CONCAT('%', :tag, '%'))
            """)
    List<Pack> search(@Param("q") String q, @Param("tag") String tag);

    /**
     * Top 5 packs les plus vendus
     */
    @Query("""
        SELECT p.id, p.name, COALESCE(SUM(oi.quantity), 0) as purchaseCount,
               COALESCE(SUM(oi.prixSnapshot * oi.quantity), 0) as totalRevenue
        FROM Pack p
        LEFT JOIN OrderItem oi ON oi.pack = p
        LEFT JOIN Order o ON oi.order = o
        WHERE o.status = com.promptpack.order.OrderStatus.PAID
        GROUP BY p.id, p.name
        ORDER BY purchaseCount DESC, totalRevenue DESC
        LIMIT 5
        """)
    List<Object[]> findTop5ByPurchaseCount();
}
