package com.promptpack.review;

import com.promptpack.order.OrderService;
import com.promptpack.pack.Pack;
import com.promptpack.pack.PackRepository;
import com.promptpack.review.dto.ReviewRequest;
import com.promptpack.review.dto.ReviewView;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Service pour la gestion des avis sur les packs.
 * Gère la création, la liste, et la vérification des permissions (achat requis).
 */
@Service
public class ReviewService {

    private final ReviewRepository reviews;
    private final PackRepository packs;
    private final UserRepository users;
    private final OrderService orderService;
    private final ReviewCommentRepository reviewCommentRepository;
    private final ReviewLikeRepository reviewLikeRepository;

    public ReviewService(ReviewRepository reviews, PackRepository packs,
                         UserRepository users, OrderService orderService,
                         ReviewCommentRepository reviewCommentRepository,
                         ReviewLikeRepository reviewLikeRepository) {
        this.reviews = reviews;
        this.packs = packs;
        this.users = users;
        this.orderService = orderService;
        this.reviewCommentRepository = reviewCommentRepository;
        this.reviewLikeRepository = reviewLikeRepository;
    }

    /**
     * Crée un nouvel avis pour un pack.
     * Vérifie que :
     * 1. L'utilisateur existe
     * 2. Le pack existe
     * 3. L'utilisateur a acheté le pack (commande PAID)
     * 4. L'utilisateur n'a pas déjà noté ce pack
     *
     * @param email Email de l'utilisateur
     * @param slug  Slug du pack
     * @param request Requête avec note (1-5) et commentaire optionnel
     * @return ReviewView de l'avis créé
     */
    @Transactional
    public ReviewView createReview(String email, String slug, ReviewRequest request) {
        User user = users.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));

        Pack pack = packs.findBySlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pack introuvable"));

        // Vérification 1: L'utilisateur a-t-il acheté ce pack ?
        if (!orderService.hasPurchased(email, slug)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Vous devez acheter ce pack avant de laisser un avis");
        }

        // Vérification 2: L'utilisateur n'a-t-il pas déjà noté ce pack ?
        if (reviews.existsByUserAndPack(user, pack)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Vous avez déjà laissé un avis pour ce pack");
        }

        // Création de l'avis
        Review review = new Review();
        review.setUser(user);
        review.setPack(pack);
        review.setRating(request.rating());
        review.setComment(request.comment());

        Review savedReview = reviews.save(review);

        // Mise à jour de la note moyenne et du compteur du pack
        updatePackRating(pack);

        return ReviewView.from(savedReview);
    }

    /**
     * Récupère tous les avis pour un pack (avec pagination).
     *
     * @param slug Slug du pack
     * @param pageable Paramètres de pagination
     * @return Page d'avis
     */
    @Transactional(readOnly = true)
    public Page<ReviewView> listReviews(String slug, org.springframework.data.domain.Pageable pageable) {
        Pack pack = packs.findBySlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pack introuvable"));

        return reviews.findByPackOrderByCreatedAtDesc(pack, pageable)
                .map(ReviewView::from);
    }

    /**
     * Récupère tous les avis pour un pack (sans pagination, pour compatibilité).
     *
     * @param slug Slug du pack
     * @return Liste des avis
     */
    @Transactional(readOnly = true)
    public List<ReviewView> listAllReviews(String slug) {
        Pack pack = packs.findBySlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pack introuvable"));

        return reviews.findByPackOrderByCreatedAtDesc(pack).stream()
                .map(ReviewView::from)
                .toList();
    }

    /**
     * Met à jour un avis existant.
     * Vérifie que l'utilisateur est bien le propriétaire de l'avis.
     */
    @Transactional
    public ReviewView updateReview(Long reviewId, String email, ReviewRequest request) {
        Review review = reviews.findByIdAndUserEmail(reviewId, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Avis introuvable ou vous n'êtes pas autorisé"));

        review.setRating(request.rating());
        review.setComment(request.comment());
        Review updatedReview = reviews.save(review);

        updatePackRating(review.getPack());

        return ReviewView.from(updatedReview);
    }

    /**
     * Met à jour la note moyenne et le compteur d'avis d'un pack.
     * Appelé automatiquement après la création ou modification d'un avis.
     */
    private void updatePackRating(Pack pack) {
        List<Review> packReviews = reviews.findByPackOrderByCreatedAtDesc(pack);
        
        if (packReviews.isEmpty()) {
            pack.setAverageRating(0.0);
            pack.setReviewCount(0);
        } else {
            double sum = packReviews.stream()
                    .mapToInt(Review::getRating)
                    .sum();
            double average = sum / packReviews.size();
            pack.setAverageRating(average);
            pack.setReviewCount(packReviews.size());
        }
    }

    /**
     * Supprime un avis.
     * Vérifie que l'utilisateur est bien le propriétaire de l'avis.
     * Supprime aussi les commentaires et les likes associés à cet avis.
     */
    @Transactional
    public void deleteReview(Long reviewId, String email) {
        Review review = reviews.findByIdAndUserEmail(reviewId, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Avis introuvable ou vous n'êtes pas autorisé"));
        
        // Supprimer les commentaires associés à cet avis
        reviewCommentRepository.deleteByReviewId(reviewId);
        
        // Supprimer les likes associés à cet avis
        reviewLikeRepository.deleteByReviewId(reviewId);
        
        reviews.deleteByIdAndUserEmail(reviewId, email);
    }

    /**
     * Supprime tous les avis pour un pack.
     * Appelé quand un pack est supprimé.
     */
    @Transactional
    public void deleteAllByPack(Pack pack) {
        List<Review> reviewsToDelete = reviews.findByPack(pack);
        
        for (Review review : reviewsToDelete) {
            // Supprimer les commentaires associés
            reviewCommentRepository.deleteByReviewId(review.getId());
            
            // Supprimer les likes associés
            reviewLikeRepository.deleteByReviewId(review.getId());
        }
        
        // Supprimer tous les avis du pack
        reviews.deleteByPack(pack);
        
        // Mettre à jour les stats du pack (bien qu'il va être supprimé)
        pack.setAverageRating(0.0);
        pack.setReviewCount(0);
    }
}
