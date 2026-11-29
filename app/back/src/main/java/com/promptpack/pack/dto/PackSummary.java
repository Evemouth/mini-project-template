package com.promptpack.pack.dto;

import com.promptpack.pack.Pack;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

public record PackSummary(
        Long id,
        String name,
        String slug,
        String extrait,
        BigDecimal prix,
        List<String> tags,
        double averageRating,
        int reviewCount) {

    public static PackSummary from(Pack p) {
        List<String> tagList = p.getTags() == null || p.getTags().isBlank()
                ? List.of()
                : Arrays.stream(p.getTags().split(",")).map(String::trim).filter(t -> !t.isEmpty()).toList();
        return new PackSummary(
                p.getId(), p.getName(), p.getSlug(), p.getExtrait(), p.getPrix(),
                tagList, p.getAverageRating(), p.getReviewCount());
    }
}
