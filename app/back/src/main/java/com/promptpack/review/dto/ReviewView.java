package com.promptpack.review.dto;

import java.time.Instant;

/**
 * DTO public d'un avis. N'expose JAMAIS l'email de l'auteur :
 * uniquement son identifiant public (authorId) et son nom affiché (authorName).
 */
public record ReviewView(
        Long id,
        Long authorId,
        String authorName,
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
