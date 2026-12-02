package com.promptpack.review;

/**
 * DTO public d'une réponse à un avis. N'expose JAMAIS l'email :
 * uniquement authorId (id public) et authorName (nom affiché).
 */
public record ReviewCommentView(
    Long id,
    Long authorId,
    String authorName,
    String content,
    String createdAt
) {}
