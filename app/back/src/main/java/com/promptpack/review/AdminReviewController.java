package com.promptpack.review;

import com.promptpack.review.dto.AdminReviewView;
import com.promptpack.review.dto.ReviewReplyRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints admin pour la modération des avis et les réponses admin.
 * Protégé par le rôle ADMIN via SecurityConfig (/api/admin/**).
 */
@RestController
@RequestMapping("/api/admin/reviews")
public class AdminReviewController {

    private final AdminReviewService adminReviewService;

    public AdminReviewController(AdminReviewService adminReviewService) {
        this.adminReviewService = adminReviewService;
    }

    /**
     * Liste les avis (tableau JSON, tri par date décroissante par défaut).
     *
     * @param unanswered true = sans réponse admin, false = avec réponse
     * @param maxRating  note maximale incluse
     * @param packId     filtre par pack
     * @param sort       "champ,direction" (createdAt ou rating ; défaut createdAt,desc)
     * @param page       n° de page (0-based), utilisé si size > 0
     * @param size       taille de page ; 0 = tout renvoyer
     * Le total avant pagination est exposé dans l'en-tête X-Total-Count.
     */
    @GetMapping
    public List<AdminReviewView> list(
            @RequestParam(required = false) Boolean unanswered,
            @RequestParam(required = false) Integer maxRating,
            @RequestParam(required = false) Long packId,
            @RequestParam(required = false, defaultValue = "createdAt,desc") String sort,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "0") int size,
            HttpServletResponse response) {
        AdminReviewService.FilteredReviews result =
                adminReviewService.list(unanswered, maxRating, packId, sort, page, size);
        response.setHeader("X-Total-Count", String.valueOf(result.total()));
        return result.items();
    }

    /**
     * Ajoute ou modifie la réponse admin à un avis (texte non vide, max 1000 caractères).
     * Crée une notification REVIEW_REPLY pour l'auteur de l'avis.
     */
    @PutMapping("/{id}/reply")
    public AdminReviewView reply(
            @PathVariable Long id,
            @Valid @RequestBody ReviewReplyRequest request) {
        return adminReviewService.reply(id, request.reply());
    }

    /**
     * Alias POST de PUT /{id}/reply, conservé pour compatibilité avec le front existant
     * (admin.service.replyToReview envoie un POST).
     */
    @PostMapping("/{id}/reply")
    public AdminReviewView replyPost(
            @PathVariable Long id,
            @Valid @RequestBody ReviewReplyRequest request) {
        return adminReviewService.reply(id, request.reply());
    }

    /**
     * Supprime la réponse admin d'un avis.
     */
    @DeleteMapping("/{id}/reply")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReply(@PathVariable Long id) {
        adminReviewService.deleteReply(id);
    }

    /**
     * Supprime un avis (et ses commentaires/likes).
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        adminReviewService.delete(id);
    }
}
