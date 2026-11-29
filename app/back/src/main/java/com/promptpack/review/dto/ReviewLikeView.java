package com.promptpack.review.dto;

/**
 * DTO pour l'affichage des likes sur un avis.
 */
public record ReviewLikeView(
    Long reviewId,
    long likeCount,
    boolean likedByCurrentUser
) {
    public static ReviewLikeView from(Long reviewId, long likeCount, boolean likedByCurrentUser) {
        return new ReviewLikeView(reviewId, likeCount, likedByCurrentUser);
    }
}
