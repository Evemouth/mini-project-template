package com.promptpack.review.dto;

import java.time.Instant;

/**
 * DTO pour l'affichage d'un avis.
 * Utilisé dans GET /api/packs/{slug}/reviews
 */
public record ReviewView(
        Long id,
        String userEmail,
        int rating,
        String comment,
        Instant createdAt
) {
    public static ReviewView from(com.promptpack.review.Review review) {
        return new ReviewView(
                review.getId(),
                review.getUser().getEmail(),
                review.getRating(),
                review.getComment(),
                review.getCreatedAt()
        );
    }
}
