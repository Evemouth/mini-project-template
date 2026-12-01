package com.promptpack.order;

import com.promptpack.pack.Pack;
import com.promptpack.user.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository pour gérer les éléments de commande (OrderItem).
 */
@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    /**
     * Trouve tous les OrderItem pour un pack spécifique
     */
    List<OrderItem> findByPack(Pack pack);

    /**
     * Trouve tous les OrderItem pour un pack ID
     */
    List<OrderItem> findByPackId(Long packId);

    /**
     * Trouve les utilisateurs distincts qui ont acheté un pack
     */
    @Query("SELECT DISTINCT o.user FROM OrderItem oi JOIN oi.order o WHERE oi.pack.id = :packId")
    List<User> findDistinctBuyersByPackId(@Param("packId") Long packId);

    /**
     * Trouve les utilisateurs distincts qui ont acheté un pack (par slug)
     */
    @Query("SELECT DISTINCT o.user FROM OrderItem oi JOIN oi.order o WHERE oi.pack.slug = :packSlug")
    List<User> findDistinctBuyersByPackSlug(@Param("packSlug") String packSlug);

    /**
     * Compte le nombre de ventes pour un pack
     */
    @Query("SELECT COUNT(oi) FROM OrderItem oi WHERE oi.pack.id = :packId")
    long countSalesByPackId(@Param("packId") Long packId);

    /**
     * Compte le nombre de ventes pour un pack (par slug)
     */
    @Query("SELECT COUNT(oi) FROM OrderItem oi WHERE oi.pack.slug = :packSlug")
    long countSalesByPackSlug(@Param("packSlug") String packSlug);

    /**
     * Compte les OrderItem d'un pack avec un statut de commande spécifique
     */
    @Query("""
        SELECT COUNT(oi) 
        FROM OrderItem oi
        JOIN oi.order o
        WHERE oi.pack = :pack AND o.status = :status
        """)
    long countByPackAndOrderStatus(@Param("pack") Pack pack, @Param("status") OrderStatus status);
}
