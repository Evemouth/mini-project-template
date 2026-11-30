package com.promptpack.pack.dto;

import java.math.BigDecimal;

/**
 * DTO pour les statistiques d'un pack.
 * Contient des informations comme le nombre de ventes, le CA généré, etc.
 */
public record PackStats(
        Long packId,
        String packName,
        String packSlug,
        int salesCount,
        BigDecimal totalRevenue,
        double averageRating,
        int reviewCount) {

    public static PackStats from(
            Long packId,
            String packName,
            String packSlug,
            long salesCount,
            BigDecimal totalRevenue,
            double averageRating,
            int reviewCount) {
        return new PackStats(
                packId,
                packName,
                packSlug,
                (int) salesCount,
                totalRevenue,
                averageRating,
                reviewCount
        );
    }
}
