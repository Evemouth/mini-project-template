package com.promptpack.review.dto;

import com.promptpack.review.Review;
import java.time.Instant;

/**
 * Vue admin d'un avis, incluant le pack concerné.
 */
public record AdminReviewView(
        Long id,
        String userEmail,
        String packSlug,
        String packName,
        int rating,
        String comment,
        Instant createdAt) {

    public static AdminReviewView from(Review review) {
        return new AdminReviewView(
                review.getId(),
                review.getUser().getEmail(),
                review.getPack().getSlug(),
                review.getPack().getName(),
                review.getRating(),
                review.getComment(),
                review.getCreatedAt());
    }
}
