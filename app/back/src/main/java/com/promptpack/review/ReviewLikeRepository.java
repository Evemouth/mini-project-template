package com.promptpack.review;

import com.promptpack.user.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repository pour la gestion des likes sur les avis.
 */
@Repository
public interface ReviewLikeRepository extends JpaRepository<ReviewLike, Long> {

    /**
     * Vérifie si un utilisateur a déjà liké un avis.
     */
    boolean existsByUserAndReview(User user, Review review);

    /**
     * Récupère le like d'un utilisateur pour un avis spécifique.
     */
    Optional<ReviewLike> findByUserAndReview(User user, Review review);

    /**
     * Compte le nombre de likes pour un avis.
     */
    long countByReview(Review review);

    /**
     * Compte le nombre de likes pour un avis par son ID.
     */
    long countByReviewId(Long reviewId);

    /**
     * Supprime un like d'un utilisateur pour un avis.
     */
    void deleteByUserAndReview(User user, Review review);

    /**
     * Supprime tous les likes pour un avis.
     */
    void deleteByReviewId(Long reviewId);
}
