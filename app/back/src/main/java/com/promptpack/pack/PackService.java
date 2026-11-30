package com.promptpack.pack;

import com.promptpack.notification.NotificationService;
import com.promptpack.order.OrderItemRepository;
import com.promptpack.pack.dto.PackAdminView;
import com.promptpack.pack.dto.PackDetail;
import com.promptpack.pack.dto.PackRequest;
import com.promptpack.pack.dto.PackSummary;
import com.promptpack.pack.dto.PackStats;
import com.promptpack.review.ReviewService;
import com.promptpack.review.dto.ReviewView;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PackService {

    private final PackRepository packs;
    private final ReviewService reviewService;
    private final OrderItemRepository orderItemRepository;
    private final NotificationService notificationService;

    public PackService(
            PackRepository packs,
            ReviewService reviewService,
            OrderItemRepository orderItemRepository,
            NotificationService notificationService) {
        this.packs = packs;
        this.reviewService = reviewService;
        this.orderItemRepository = orderItemRepository;
        this.notificationService = notificationService;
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
        
        // Envoyer des notifications avant la suppression
        notificationService.notifyOnPackDeletion(pack.getId(), pack.getName());
        
        packs.delete(pack);
    }

    /**
     * Récupère les statistiques pour un pack
     */
    public PackStats getPackStats(Long packId) {
        Pack pack = packs.findById(packId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pack introuvable"));
        
        long salesCount = orderItemRepository.countSalesByPackId(packId);
        BigDecimal totalRevenue = orderItemRepository.findByPackId(packId).stream()
                .map(item -> item.getPrixSnapshot())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        return PackStats.from(
                pack.getId(),
                pack.getName(),
                pack.getSlug(),
                salesCount,
                totalRevenue,
                pack.getAverageRating(),
                pack.getReviewCount()
        );
    }

    /**
     * Récupère les statistiques pour tous les packs
     */
    public List<PackStats> getAllPackStats() {
        return packs.findAll().stream()
                .map(pack -> {
                    long salesCount = orderItemRepository.countSalesByPackId(pack.getId());
                    BigDecimal totalRevenue = orderItemRepository.findByPackId(pack.getId()).stream()
                            .map(item -> item.getPrixSnapshot())
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    
                    return PackStats.from(
                            pack.getId(),
                            pack.getName(),
                            pack.getSlug(),
                            salesCount,
                            totalRevenue,
                            pack.getAverageRating(),
                            pack.getReviewCount()
                    );
                })
                .sorted(Comparator.comparing(PackStats::salesCount).reversed())
                .collect(Collectors.toList());
    }

    /**
     * Récupère les packs les plus vendus
     */
    public List<PackStats> getTopSellingPacks(int limit) {
        return getAllPackStats().stream()
                .sorted(Comparator.comparing(PackStats::salesCount).reversed())
                .limit(limit)
                .collect(Collectors.toList());
    }

    /**
     * Récupère les packs avec le meilleur CA
     */
    public List<PackStats> getTopRevenuePacks(int limit) {
        return getAllPackStats().stream()
                .sorted(Comparator.comparing(PackStats::totalRevenue).reversed())
                .limit(limit)
                .collect(Collectors.toList());
    }

    /**
     * Récupère les packs les mieux notés
     */
    public List<PackStats> getTopRatedPacks(int limit) {
        return getAllPackStats().stream()
                .sorted(Comparator.comparing(PackStats::averageRating).reversed())
                .limit(limit)
                .collect(Collectors.toList());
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
