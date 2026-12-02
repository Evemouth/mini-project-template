package com.promptpack.pack;

import com.promptpack.notification.NotificationService;
import com.promptpack.order.OrderItemRepository;
import com.promptpack.order.OrderStatus;
import com.promptpack.pack.dto.PackAdminView;
import com.promptpack.pack.dto.PackDeleteImpact;
import com.promptpack.pack.dto.PackDetail;
import com.promptpack.pack.dto.PackRequest;
import com.promptpack.pack.dto.PackSummary;
import com.promptpack.pack.dto.PackStats;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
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
    private final UserRepository userRepository;

    public PackService(
            PackRepository packs,
            ReviewService reviewService,
            OrderItemRepository orderItemRepository,
            NotificationService notificationService,
            UserRepository userRepository) {
        this.packs = packs;
        this.reviewService = reviewService;
        this.orderItemRepository = orderItemRepository;
        this.notificationService = notificationService;
        this.userRepository = userRepository;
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
        
        // Récupérer l'impact avant la suppression
        PackDeleteImpact impact = getDeleteImpact(id);
        
        // Envoyer des notifications avant la suppression
        if (impact.buyerCount() > 0) {
            notificationService.notifyPackBuyers(
                    pack.getId(),
                    pack.getName(),
                    "Pack supprimé",
                    "Le pack \"" + pack.getName() + "\" a été retiré du catalogue et n'est plus téléchargeable.",
                    "/catalog"
            );
        }
        
        if (impact.cartCount() > 0) {
            notificationService.notifyCartUsers(
                    pack.getId(),
                    pack.getName(),
                    "Pack indisponible",
                    "Le pack \"" + pack.getName() + "\" que vous aviez ajouté au panier n'existe plus.",
                    "/cart"
            );
        }
        
        // Supprimer proprement le pack et ses dépendances
        deletePackWithDependencies(pack);

        // Plus aucun lien vers ce pack : on nettoie l'actionUrl des notifications
        // qui pointaient vers /packs/<slug> (les notifications elles-mêmes sont gardées)
        notificationService.clearActionUrlsForPackSlug(pack.getSlug());

        // TODO: Écrire une ligne dans le journal d'activité
    }

    /**
     * Récupère l'impact de la suppression d'un pack.
     */
    public PackDeleteImpact getDeleteImpact(Long id) {
        Pack pack = packs.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pack introuvable"));
        
        // Compter les acheteurs DISTINCTS (utilisateurs ayant acheté ce pack via des commandes PAID)
        long buyerCount = orderItemRepository.countDistinctBuyersByPackAndOrderStatus(pack, OrderStatus.PAID);
        
        // Compter les paniers (à implémenter quand Cart sera disponible)
        // Pour l'instant, on retourne 0
        long cartCount = 0;
        
        return PackDeleteImpact.of(pack.getId(), pack.getName(), buyerCount, cartCount);
    }

    /**
     * Supprime un pack et ses dépendances de manière propre.
     * Gère les clés étrangères et l'historique financier.
     */
    private void deletePackWithDependencies(Pack pack) {
        // Supprimer les avis liés au pack
        reviewService.deleteAllByPack(pack);
        
        // Supprimer les likes liés au pack
        // TODO: Implémenter quand LikeRepository sera disponible
        
        // Supprimer les commentaires liés au pack
        // TODO: Implémenter quand CommentRepository sera disponible
        
        // Supprimer le fichier de contenu sur disque
        if (pack.getContentPath() != null && !pack.getContentPath().isBlank()) {
            try {
                java.nio.file.Files.deleteIfExists(
                        java.nio.file.Paths.get(pack.getContentPath()));
            } catch (Exception e) {
                System.err.println("Failed to delete content file: " + pack.getContentPath());
            }
        }
        
        // Supprimer le pack
        packs.delete(pack);
    }

    /**
     * Récupère les statistiques pour un pack
     */
    public PackStats getPackStats(Long packId) {
        Pack pack = packs.findById(packId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pack introuvable"));
        
        long salesCount = orderItemRepository.sumQuantityByPackId(packId);
        BigDecimal totalRevenue = orderItemRepository.sumRevenueByPackId(packId);
        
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
                    // "nombre d'achats" = somme des quantités vendues ; CA = SUM(prix unitaire × quantité)
                    long salesCount = orderItemRepository.sumQuantityByPackId(pack.getId());
                    BigDecimal totalRevenue = orderItemRepository.sumRevenueByPackId(pack.getId());
                    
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
