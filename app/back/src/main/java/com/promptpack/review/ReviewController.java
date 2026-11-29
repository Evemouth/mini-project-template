package com.promptpack.review;

import com.promptpack.review.dto.ReviewRequest;
import com.promptpack.review.dto.ReviewView;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Contrôleur REST pour la gestion des avis sur les packs.
 * Endpoints :
 * - POST /api/packs/{slug}/reviews - Créer un avis (auth requis + achat vérifié)
 * - GET  /api/packs/{slug}/reviews - Lister les avis d'un pack
 */
@RestController
@RequestMapping("/api/packs/{slug}/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    /**
     * Crée un nouvel avis pour un pack.
     * Requiert :
     * - Authentification (JWT valide)
     * - Achat du pack par l'utilisateur
     * - L'utilisateur n'a pas déjà noté ce pack
     *
     * @param slug    Slug du pack
     * @param email   Email de l'utilisateur (injected from JWT)
     * @param request Requête avec note (1-5) et commentaire optionnel
     * @return ReviewView de l'avis créé
     */
    @PostMapping
    public ReviewView createReview(
            @PathVariable String slug,
            @AuthenticationPrincipal String email,
            @Valid @RequestBody ReviewRequest request) {
        try {
            return reviewService.createReview(email, slug, request);
        } catch (ResponseStatusException e) {
            throw e;
        }
    }

    /**
     * Récupère tous les avis pour un pack (avec pagination).
     *
     * @param slug Slug du pack
     * @param pageable Paramètres de pagination (page, size, sort)
     * @return Page d'avis
     */
    @GetMapping
    public Page<ReviewView> listReviews(@PathVariable String slug, Pageable pageable) {
        return reviewService.listReviews(slug, pageable);
    }

    /**
     * Récupère tous les avis pour un pack (sans pagination, pour compatibilité).
     *
     * @param slug Slug du pack
     * @return Liste des avis
     */
    @GetMapping("/all")
    public List<ReviewView> listAllReviews(@PathVariable String slug) {
        return reviewService.listAllReviews(slug);
    }

    /**
     * Met à jour un avis existant.
     *
     * @param slug  Slug du pack
     * @param id    ID de l'avis
     * @param email Email de l'utilisateur (injected from JWT)
     * @param request Requête avec note (1-5) et commentaire optionnel
     * @return ReviewView de l'avis modifié
     */
    @PutMapping("/{id}")
    public ReviewView updateReview(
            @PathVariable String slug,
            @PathVariable Long id,
            @AuthenticationPrincipal String email,
            @Valid @RequestBody ReviewRequest request) {
        return reviewService.updateReview(id, email, request);
    }

    /**
     * Supprime un avis existant.
     *
     * @param slug  Slug du pack
     * @param id    ID de l'avis
     * @param email Email de l'utilisateur (injected from JWT)
     */
    @DeleteMapping("/{id}")
    public void deleteReview(
            @PathVariable String slug,
            @PathVariable Long id,
            @AuthenticationPrincipal String email) {
        reviewService.deleteReview(id, email);
    }
}
