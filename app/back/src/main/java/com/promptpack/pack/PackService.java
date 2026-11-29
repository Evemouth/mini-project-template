package com.promptpack.pack;

import com.promptpack.pack.dto.PackDetail;
import com.promptpack.pack.dto.PackSummary;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PackService {

    private final PackRepository packs;

    public PackService(PackRepository packs) {
        this.packs = packs;
    }

    public List<PackSummary> search(String query, String tag, String sort) {
        String q = (query == null || query.isBlank()) ? null : query.trim();
        String t = (tag == null || tag.isBlank()) ? null : tag.trim();
        List<Pack> result = packs.search(q, t);
        Comparator<Pack> comparator = switch (sort == null ? "recent" : sort) {
            case "prix_asc" -> Comparator.comparing(Pack::getPrix);
            case "prix_desc" -> Comparator.comparing(Pack::getPrix).reversed();
            case "note" -> Comparator.comparing(Pack::getAverageRating).reversed()
                    .thenComparing(Pack::getReviewCount).reversed();
            case "populaire" -> Comparator.comparing(Pack::getReviewCount).reversed();
            default -> Comparator.comparing(Pack::getCreatedAt).reversed();
        };
        return result.stream().sorted(comparator).map(PackSummary::from).toList();
    }

    public PackDetail detail(String slug) {
        Pack pack = packs.findBySlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pack introuvable"));
        return PackDetail.from(pack);
    }

    public List<String> allTags() {
        return packs.findAll().stream()
                .flatMap(p -> PackSummary.from(p).tags().stream())
                .distinct()
                .sorted()
                .toList();
    }
}
