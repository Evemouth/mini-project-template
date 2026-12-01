package com.promptpack.order;

import com.promptpack.user.User;
import java.math.BigDecimal;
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

    /**
     * Chiffre d'affaires total (PAID seulement)
     */
    @Query("SELECT COALESCE(SUM(o.total), 0) FROM Order o WHERE o.status = com.promptpack.order.OrderStatus.PAID")
    BigDecimal sumTotalByStatusPaid();

    /**
     * Chiffre d'affaires par jour
     */
    @Query("""
        SELECT DATE(o.createdAt) as date, COALESCE(SUM(o.total), 0) as revenue
        FROM Order o
        WHERE o.status = com.promptpack.order.OrderStatus.PAID
          AND o.createdAt BETWEEN :start AND :end
        GROUP BY DATE(o.createdAt)
        ORDER BY DATE(o.createdAt)
        """)
    List<Object[]> findRevenueByDate(@Param("start") Instant start, @Param("end") Instant end);

    /**
     * Nombre de commandes par jour
     */
    @Query("""
        SELECT DATE(o.createdAt) as date, COUNT(o) as count
        FROM Order o
        WHERE o.createdAt BETWEEN :start AND :end
        GROUP BY DATE(o.createdAt)
        ORDER BY DATE(o.createdAt)
        """)
    List<Object[]> findOrdersByDate(@Param("start") Instant start, @Param("end") Instant end);



    /**
     * Trouve les commandes par utilisateur avec pagination
     */
    Page<Order> findByUser(Pageable pageable, User user);

    /**
     * Trouve les commandes par statut avec pagination
     */
    Page<Order> findByStatus(Pageable pageable, OrderStatus status);

    /**
     * Trouve les commandes par période avec pagination
     */
    Page<Order> findByCreatedAtBetween(Pageable pageable, Instant start, Instant end);

    /**
     * Trouve les commandes par utilisateur et période
     */
    Page<Order> findByUserAndCreatedAtBetween(Pageable pageable, User user, Instant start, Instant end);

    /**
     * Trouve les commandes par utilisateur, statut et période
     */
    Page<Order> findByUserAndStatusAndCreatedAtBetween(Pageable pageable, User user, OrderStatus status, Instant start, Instant end);

    /**
     * Trouve les commandes par statut et période
     */
    Page<Order> findByStatusAndCreatedAtBetween(Pageable pageable, OrderStatus status, Instant start, Instant end);

    /**
     * Compte les commandes par utilisateur
     */
    long countByUser(User user);

    /**
     * Trouve les commandes PAID par utilisateur
     */
    List<Order> findByUserAndStatus(User user, OrderStatus status);

    /**
     * Trouve les commandes par période (sans pagination)
     */
    List<Order> findByCreatedAtBetween(Instant start, Instant end);

    /**
     * Trouve les commandes par statut et période (sans pagination)
     */
    List<Order> findByStatusAndCreatedAtBetween(OrderStatus status, Instant start, Instant end);

    /**
     * Trouve les commandes par utilisateur et période (sans pagination)
     */
    List<Order> findByUserAndCreatedAtBetween(User user, Instant start, Instant end);

    /**
     * Trouve les commandes par utilisateur, statut et période (sans pagination)
     */
    List<Order> findByUserAndStatusAndCreatedAtBetween(User user, OrderStatus status, Instant start, Instant end);
}
