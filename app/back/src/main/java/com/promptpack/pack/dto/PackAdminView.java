package com.promptpack.pack.dto;

import com.promptpack.pack.Pack;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record PackAdminView(
        Long id,
        String name,
        String slug,
        String description,
        String extrait,
        BigDecimal prix,
        List<String> tags,
        String version,
        String contentPath,
        double averageRating,
        int reviewCount,
        Instant createdAt) {

    public static PackAdminView from(Pack p) {
        return new PackAdminView(
                p.getId(), p.getName(), p.getSlug(), p.getDescription(), p.getExtrait(), p.getPrix(),
                PackSummary.from(p).tags(), p.getVersion(), p.getContentPath(),
                p.getAverageRating(), p.getReviewCount(), p.getCreatedAt());
    }
}
