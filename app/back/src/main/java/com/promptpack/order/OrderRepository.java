package com.promptpack.order;

import com.promptpack.user.User;
import java.util.List;
import java.util.Optional;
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
}
