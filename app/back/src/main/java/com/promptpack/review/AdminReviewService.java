package com.promptpack.review;

import com.promptpack.notification.NotificationService;
import com.promptpack.review.dto.AdminReviewView;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Service admin pour la modération des avis (liste, filtres, réponses, suppression).
 */
@Service
public class AdminReviewService {

    private static final int MAX_REPLY_LENGTH = 1000;

    private final ReviewRepository reviews;
    private final ReviewCommentRepository reviewComments;
    private final ReviewLikeRepository reviewLikes;
    private final com.promptpack.pack.PackRepository packs;
    private final NotificationService notificationService;

    public AdminReviewService(ReviewRepository reviews,
                              ReviewCommentRepository reviewComments,
                              ReviewLikeRepository reviewLikes,
                              com.promptpack.pack.PackRepository packs,
                              NotificationService notificationService) {
        this.reviews = reviews;
        this.reviewComments = reviewComments;
        this.reviewLikes = reviewLikes;
        this.packs = packs;
        this.notificationService = notificationService;
    }

    /**
     * Résultat d'une liste filtrée : la page demandée + le total (avant pagination).
     */
    public record FilteredReviews(List<AdminReviewView> items, long total) {
    }

    /**
     * Liste les avis avec filtres optionnels et tri.
     *
     * @param unanswered true = sans réponse admin, false = avec réponse, null = tous
     * @param maxRating  note maximale incluse (null = toutes)
     * @param packId     filtre par pack (null = tous)
     * @param sort       "champ,direction" (createdAt ou rating ; défaut createdAt,desc)
     * @param page       n° de page (0-based), utilisé seulement si size > 0
     * @param size       taille de page ; 0 ou négatif = tout renvoyer
     */
    @Transactional(readOnly = true)
    public FilteredReviews list(Boolean unanswered, Integer maxRating, Long packId,
                                String sort, int page, int size) {
        Comparator<Review> comparator = comparatorFor(sort);

        List<AdminReviewView> all = reviews.findAll().stream()
                .filter(r -> unanswered == null
                        || (unanswered ? r.getAdminReply() == null : r.getAdminReply() != null))
                .filter(r -> maxRating == null || r.getRating() <= maxRating)
                .filter(r -> packId == null || (r.getPack() != null && packId.equals(r.getPack().getId())))
                .sorted(comparator)
                .map(AdminReviewView::from)
                .toList();

        if (size <= 0) {
            return new FilteredReviews(all, all.size());
        }
        int from = Math.min(Math.max(page, 0) * size, all.size());
        int to = Math.min(from + size, all.size());
        return new FilteredReviews(all.subList(from, to), all.size());
    }

    private Comparator<Review> comparatorFor(String sort) {
        String property = "createdAt";
        boolean desc = true;
        if (sort != null && !sort.isBlank()) {
            String[] parts = sort.split(",");
            property = parts[0].trim();
            desc = parts.length < 2 || !parts[1].trim().equalsIgnoreCase("asc");
        }
        Comparator<Review> cmp = property.equals("rating")
                ? Comparator.comparing(Review::getRating)
                : Comparator.comparing(Review::getCreatedAt);
        return desc ? cmp.reversed() : cmp;
    }

    /**
     * Ajoute ou modifie la réponse admin à un avis.
     * Crée une notification REVIEW_REPLY pour l'auteur lorsque l'avis n'avait pas encore de réponse.
     */
    @Transactional
    public AdminReviewView reply(Long reviewId, String text) {
        if (text == null || text.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le texte de la réponse ne peut pas être vide");
        }
        if (text.length() > MAX_REPLY_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La réponse ne peut pas dépasser " + MAX_REPLY_LENGTH + " caractères");
        }
        Review review = reviews.findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Avis introuvable"));

        boolean wasUnanswered = review.getAdminReply() == null;
        review.setAdminReply(text);
        review.setAdminReplyAt(Instant.now());
        Review saved = reviews.save(review);

        if (wasUnanswered) {
            notificationService.notifyReviewReply(
                    saved.getUser(),
                    saved.getId(),
                    saved.getPack().getName(),
                    text,
                    "/packs/" + saved.getPack().getSlug());
        }
        return AdminReviewView.from(saved);
    }

    /**
     * Supprime la réponse admin d'un avis (l'avis lui-même est conservé).
     */
    @Transactional
    public void deleteReply(Long reviewId) {
        Review review = reviews.findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Avis introuvable"));
        review.setAdminReply(null);
        review.setAdminReplyAt(null);
        reviews.save(review);
    }

    @Transactional
    public void delete(Long reviewId) {
        Review review = reviews.findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Avis introuvable"));
        reviewComments.deleteByReviewId(reviewId);
        reviewLikes.deleteByReviewId(reviewId);
        reviews.delete(review);
        // Recalculer la note moyenne du pack
        var pack = review.getPack();
        List<Review> remaining = reviews.findByPackOrderByCreatedAtDesc(pack);
        if (remaining.isEmpty()) {
            pack.setAverageRating(0.0);
            pack.setReviewCount(0);
        } else {
            double avg = remaining.stream().mapToInt(Review::getRating).sum() / (double) remaining.size();
            pack.setAverageRating(avg);
            pack.setReviewCount(remaining.size());
        }
        packs.save(pack);
    }
}
