package com.promptpack.pack;

import com.promptpack.pack.dto.PackAdminView;
import com.promptpack.pack.dto.PackDetail;
import com.promptpack.pack.dto.PackRequest;
import com.promptpack.pack.dto.PackSummary;
import com.promptpack.review.ReviewService;
import com.promptpack.review.dto.ReviewView;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PackService {

    private final PackRepository packs;
    private final ReviewService reviewService;

    public PackService(PackRepository packs, ReviewService reviewService) {
        this.packs = packs;
        this.reviewService = reviewService;
    }

    public List<PackSummary> search(String query, String tag, String sort) {
        String q = (query == null || query.isBlank()) ? "" : query.trim();
        String t = (tag == null || tag.isBlank()) ? "" : tag.trim();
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
        List<ReviewView> reviews = reviewService.listAllReviews(slug);
        return PackDetail.from(pack, reviews);
    }

    public List<String> allTags() {
        return packs.findAll().stream()
                .flatMap(p -> PackSummary.from(p).tags().stream())
                .distinct()
                .sorted()
                .toList();
    }

    public List<PackAdminView> listAllAdmin() {
        return packs.findAll().stream()
                .sorted(Comparator.comparing(Pack::getCreatedAt).reversed())
                .map(PackAdminView::from)
                .toList();
    }

    public PackAdminView create(PackRequest request) {
        if (packs.findBySlug(request.slug()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug déjà utilisé");
        }
        Pack pack = new Pack();
        apply(pack, request);
        return PackAdminView.from(packs.save(pack));
    }

    public PackAdminView update(Long id, PackRequest request) {
        Pack pack = packs.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pack introuvable"));
        if (!pack.getSlug().equals(request.slug())
                && packs.findBySlug(request.slug()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug déjà utilisé");
        }
        apply(pack, request);
        return PackAdminView.from(packs.save(pack));
    }

    public void delete(Long id) {
        Pack pack = packs.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pack introuvable"));
        packs.delete(pack);
    }

    private void apply(Pack pack, PackRequest request) {
        pack.setName(request.name());
        pack.setSlug(request.slug());
        pack.setDescription(request.description());
        pack.setExtrait(request.extrait());
        pack.setPrix(request.prix());
        pack.setTags(request.tags() == null ? "" : request.tags());
        pack.setContentPath(request.contentPath());
        pack.setVersion(request.version() == null ? "1.0.0" : request.version());
    }
}
