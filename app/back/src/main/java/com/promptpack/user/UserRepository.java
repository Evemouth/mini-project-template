package com.promptpack.user;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByRole(Role role);

    /**
     * Trouve tous les administrateurs
     */
    List<User> findByRole(Role role);

    /**
     * Trouve les acheteurs d'un pack (via OrderItem)
     * Cette méthode nécessite une injection de OrderItemRepository
     * Pour l'instant, on utilise une requête native
     */
    @Query(value = "SELECT DISTINCT u.* FROM users u " +
           "JOIN orders o ON o.user_id = u.id " +
           "JOIN order_items oi ON oi.order_id = o.id " +
           "WHERE oi.pack_id = :packId", nativeQuery = true)
    List<User> findBuyersOfPack(@Param("packId") Long packId);

    /**
     * Trouve les utilisateurs avec un pack dans leur panier
     * (À implémenter quand Cart sera disponible dans le backend)
     * Pour l'instant, retourne une liste vide
     */
    default List<User> findUsersWithPackInCart(Long packId) {
        // TODO: Implémenter quand Cart sera disponible
        return List.of();
    }

    /**
     * Compte les utilisateurs par rôle
     */
    long countByRole(Role role);

    /**
     * Trouve les utilisateurs avec pagination
     */
    Page<User> findAll(Pageable pageable);

    /**
     * Trouve les utilisateurs par email (recherche)
     */
    Page<User> findByEmailContainingIgnoreCase(Pageable pageable, String email);

    /**
     * Trouve les utilisateurs par rôle avec pagination
     */
    Page<User> findByRole(Pageable pageable, Role role);
}
