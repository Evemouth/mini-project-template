package com.promptpack.review.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Requête pour ajouter/modifier une réponse admin à un avis.
 */
public record ReviewReplyRequest(
        @NotBlank(message = "Le texte de la réponse ne peut pas être vide")
        @Size(max = 1000, message = "La réponse ne peut pas dépasser 1000 caractères")
        String reply
) {
}
