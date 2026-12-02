package com.promptpack.review.dto;

import java.time.Instant;

/**
 * DTO pour l'affichage d'un avis.
 * Utilisé dans GET /api/packs/{slug}/reviews
 *
 * authorId + authorName permettent d'identifier/écrire à l'auteur sans exposer son email.
 */
public record ReviewView(
        Long id,
        Long authorId,
        String authorName,
        /**
         * DÉPRÉCIÉ : exposé pour compatibilité front le temps de la migration — à retirer à l'étape M3.
         * Ne plus utiliser côté client : utiliser authorId/authorName.
         */
        String userEmail,
        int rating,
        String comment,
        Instant createdAt
) {
    public static ReviewView from(com.promptpack.review.Review review) {
        String email = review.getUser().getEmail();
        return new ReviewView(
                review.getId(),
                review.getUser().getId(),
                displayName(email),
                email,
                review.getRating(),
                review.getComment(),
                review.getCreatedAt()
        );
    }

    /** nom affiché public = partie avant le @ de l'email */
    public static String displayName(String email) {
        int at = email == null ? -1 : email.indexOf('@');
        return at > 0 ? email.substring(0, at) : email;
    }
}
