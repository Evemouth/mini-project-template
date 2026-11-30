package com.promptpack.review;

import com.promptpack.review.dto.AdminReviewView;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Service admin pour la modération des avis.
 */
@Service
public class AdminReviewService {

    private final ReviewRepository reviews;
    private final ReviewCommentRepository reviewComments;
    private final ReviewLikeRepository reviewLikes;
    private final com.promptpack.pack.PackRepository packs;

    public AdminReviewService(ReviewRepository reviews,
                              ReviewCommentRepository reviewComments,
                              ReviewLikeRepository reviewLikes,
                              com.promptpack.pack.PackRepository packs) {
        this.reviews = reviews;
        this.reviewComments = reviewComments;
        this.reviewLikes = reviewLikes;
        this.packs = packs;
    }

    @Transactional(readOnly = true)
    public List<AdminReviewView> listAll() {
        return reviews.findAll().stream()
                .sorted(Comparator.comparing(Review::getCreatedAt).reversed())
                .map(AdminReviewView::from)
                .toList();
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
