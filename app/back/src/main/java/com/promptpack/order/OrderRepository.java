package com.promptpack.order;

import com.promptpack.user.User;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByUserOrderByCreatedAtDesc(User user);

    @Query("""
            SELECT o FROM Order o
            JOIN FETCH o.user
            LEFT JOIN FETCH o.items i
            LEFT JOIN FETCH i.pack
            WHERE o.id = :id
            """)
    Optional<Order> findWithItemsById(@Param("id") Long id);

    @Query("""
            SELECT COUNT(o) > 0 FROM Order o
            JOIN o.items i
            WHERE o.user = :user AND o.status = com.promptpack.order.OrderStatus.PAID
              AND i.pack.slug = :slug
            """)
    boolean hasPaidPack(@Param("user") User user, @Param("slug") String slug);

    // ==================== Méthodes pour l'admin ====================

    /**
     * Trouve toutes les commandes triées par date décroissante
     */
    List<Order> findAllByOrderByCreatedAtDesc();

    /**
     * Trouve toutes les commandes avec pagination
     */
    Page<Order> findAll(Pageable pageable);

    /**
     * Trouve les commandes par statut
     */
    List<Order> findByStatusOrderByCreatedAtDesc(OrderStatus status);

    /**
     * Compte les commandes par statut
     */
    long countByStatus(OrderStatus status);

    /**
     * Trouve les commandes récentes (limité)
     */
    @Query("SELECT o FROM Order o ORDER BY o.createdAt DESC")
    List<Order> findAllByOrderByCreatedAtDesc(Pageable pageable);

    /**
     * Trouve les commandes par période de dates
     */
    List<Order> findByCreatedAtBetweenOrderByCreatedAtDesc(Instant start, Instant end);

    /**
     * Trouve les commandes par utilisateur et statut
     */
    List<Order> findByUserAndStatusOrderByCreatedAtDesc(User user, OrderStatus status);

    /**
     * Trouve les commandes par statut
     */
    List<Order> findByStatus(OrderStatus status);
}
