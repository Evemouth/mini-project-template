package com.promptpack.review.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * DTO pour la création d'un avis.
 * Utilisé dans POST /api/packs/{slug}/reviews
 */
public record ReviewRequest(
        @NotNull(message = "La note est obligatoire")
        @Min(value = 1, message = "La note doit être au moins 1")
        @Max(value = 5, message = "La note doit être au maximum 5")
        int rating,

        @Size(max = 500, message = "Le commentaire ne peut pas dépasser 500 caractères")
        String comment
) {}
