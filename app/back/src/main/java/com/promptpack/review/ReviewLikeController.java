package com.promptpack.review;

import com.promptpack.review.dto.ReviewLikeView;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Contrôleur REST pour la gestion des likes sur les avis.
 * Endpoints :
 * - POST /api/packs/{slug}/reviews/{reviewId}/like - Like/unlike un avis
 * - GET  /api/packs/{slug}/reviews/{reviewId}/like - Statut de like pour un avis
 */
@RestController
@RequestMapping("/api/packs/{slug}/reviews")
public class ReviewLikeController {

    private final ReviewLikeService reviewLikeService;

    public ReviewLikeController(ReviewLikeService reviewLikeService) {
        this.reviewLikeService = reviewLikeService;
    }

    /**
     * Like ou unlike un avis (toggle).
     * Requiert l'authentification.
     *
     * @param slug Slug du pack
     * @param reviewId ID de l'avis
     * @param email Email de l'utilisateur (injected from JWT)
     * @return ReviewLikeView avec le nouveau statut
     */
    @PostMapping("/{reviewId}/like")
    public ReviewLikeView toggleLike(
            @PathVariable String slug,
            @PathVariable Long reviewId,
            @AuthenticationPrincipal String email) {
        return reviewLikeService.toggleLike(reviewId, email);
    }

    /**
     * Récupère le statut de like pour un avis.
     *
     * @param slug Slug du pack
     * @param reviewId ID de l'avis
     * @param email Email de l'utilisateur (injected from JWT, peut être null si non connecté)
     * @return ReviewLikeView avec le statut actuel
     */
    @GetMapping("/{reviewId}/like")
    public ReviewLikeView getLikeStatus(
            @PathVariable String slug,
            @PathVariable Long reviewId,
            @AuthenticationPrincipal String email) {
        return reviewLikeService.getLikeStatus(reviewId, email);
    }
}
