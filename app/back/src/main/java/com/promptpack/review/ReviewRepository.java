package com.promptpack.review;

import com.promptpack.pack.Pack;
import com.promptpack.user.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repository pour la gestion des avis.
 * Permet de récupérer les avis par pack, par utilisateur, et de vérifier
 * si un utilisateur a déjà laissé un avis sur un pack.
 */
@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {

    /**
     * Récupère tous les avis pour un pack, triés par date de création décroissante.
     */
    List<Review> findByPackOrderByCreatedAtDesc(Pack pack);

    /**
     * Récupère tous les avis pour un pack avec pagination, triés par date de création décroissante.
     */
    Page<Review> findByPackOrderByCreatedAtDesc(Pack pack, Pageable pageable);

    /**
     * Récupère l'avis d'un utilisateur pour un pack spécifique.
     */
    Optional<Review> findByUserAndPack(User user, Pack pack);

    /**
     * Vérifie si un utilisateur a déjà laissé un avis sur un pack.
     */
    boolean existsByUserAndPack(User user, Pack pack);

    /**
     * Supprime l'avis d'un utilisateur pour un pack.
     */
    void deleteByUserAndPack(User user, Pack pack);

    /**
     * Compte le nombre d'avis pour un pack.
     */
    long countByPack(Pack pack);

    /**
     * Récupère tous les avis d'un utilisateur.
     */
    List<Review> findByUserOrderByCreatedAtDesc(User user);

    /**
     * Récupère un avis par son ID et l'email de l'utilisateur (pour vérification).
     */
    Optional<Review> findByIdAndUserEmail(Long id, String email);

    /**
     * Supprime un avis par son ID et l'email de l'utilisateur.
     */
    void deleteByIdAndUserEmail(Long id, String email);

    /**
     * Récupère tous les avis pour un pack.
     */
    List<Review> findByPack(Pack pack);

    /**
     * Supprime tous les avis pour un pack.
     */
    void deleteByPack(Pack pack);
}
