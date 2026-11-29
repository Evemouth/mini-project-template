package com.promptpack.pack.dto;

import com.promptpack.pack.Pack;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record PackDetail(
        Long id,
        String name,
        String slug,
        String description,
        String extrait,
        BigDecimal prix,
        List<String> tags,
        String version,
        double averageRating,
        int reviewCount,
        Instant createdAt) {

    public static PackDetail from(Pack p) {
        return new PackDetail(
                p.getId(), p.getName(), p.getSlug(), p.getDescription(), p.getExtrait(), p.getPrix(),
                PackSummary.from(p).tags(), p.getVersion(), p.getAverageRating(), p.getReviewCount(),
                p.getCreatedAt());
    }
}
