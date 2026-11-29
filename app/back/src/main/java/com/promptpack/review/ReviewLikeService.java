package com.promptpack.review;

import com.promptpack.review.dto.ReviewLikeView;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Service pour la gestion des likes sur les avis.
 */
@Service
public class ReviewLikeService {

    private final ReviewLikeRepository reviewLikeRepository;
    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;

    public ReviewLikeService(ReviewLikeRepository reviewLikeRepository,
                           ReviewRepository reviewRepository,
                           UserRepository userRepository) {
        this.reviewLikeRepository = reviewLikeRepository;
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
    }

    /**
     * Like ou unlike un avis.
     * Si l'utilisateur a déjà liké, le like est supprimé (toggle).
     *
     * @param reviewId ID de l'avis
     * @param email Email de l'utilisateur
     * @return ReviewLikeView avec le nouveau statut
     */
    @Transactional
    public ReviewLikeView toggleLike(Long reviewId, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));

        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Avis introuvable"));

        // Vérifier si l'utilisateur a déjà liké
        boolean alreadyLiked = reviewLikeRepository.existsByUserAndReview(user, review);

        if (alreadyLiked) {
            // Supprimer le like existant
            reviewLikeRepository.deleteByUserAndReview(user, review);
        } else {
            // Créer un nouveau like
            ReviewLike like = new ReviewLike();
            like.setUser(user);
            like.setReview(review);
            reviewLikeRepository.save(like);
        }

        // Retourner le nouveau statut
        long likeCount = reviewLikeRepository.countByReview(review);
        return ReviewLikeView.from(reviewId, likeCount, !alreadyLiked);
    }

    /**
     * Récupère le statut de like pour un avis.
     *
     * @param reviewId ID de l'avis
     * @param email Email de l'utilisateur (optionnel, null si non connecté)
     * @return ReviewLikeView avec le statut actuel
     */
    @Transactional(readOnly = true)
    public ReviewLikeView getLikeStatus(Long reviewId, String email) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Avis introuvable"));

        long likeCount = reviewLikeRepository.countByReview(review);
        boolean likedByCurrentUser = false;

        if (email != null && !email.isBlank()) {
            User user = userRepository.findByEmail(email).orElse(null);
            if (user != null) {
                likedByCurrentUser = reviewLikeRepository.existsByUserAndReview(user, review);
            }
        }

        return ReviewLikeView.from(reviewId, likeCount, likedByCurrentUser);
    }
}
