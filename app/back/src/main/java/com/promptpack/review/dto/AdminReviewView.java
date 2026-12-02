package com.promptpack.review.dto;

import com.promptpack.review.Review;
import java.time.Instant;

/**
 * Vue admin d'un avis : auteur (id, email), pack (id, slug, nom), note,
 * commentaire, date, et réponse de l'admin.
 * Aucun champ n'expose d'entité JPA.
 *
 * "repliedAt" est un alias de "adminReplyAt" conservé pour compatibilité
 * avec le front existant (admin.service.ts lit "repliedAt").
 */
public record AdminReviewView(
        Long id,
        Long userId,
        String userEmail,
        Long packId,
        String packSlug,
        String packName,
        int rating,
        String comment,
        Instant createdAt,
        String adminReply,
        Instant adminReplyAt,
        Instant repliedAt) {

    public static AdminReviewView from(Review review) {
        return new AdminReviewView(
                review.getId(),
                review.getUser().getId(),
                review.getUser().getEmail(),
                review.getPack().getId(),
                review.getPack().getSlug(),
                review.getPack().getName(),
                review.getRating(),
                review.getComment(),
                review.getCreatedAt(),
                review.getAdminReply(),
                review.getAdminReplyAt(),
                review.getAdminReplyAt());
    }
}
