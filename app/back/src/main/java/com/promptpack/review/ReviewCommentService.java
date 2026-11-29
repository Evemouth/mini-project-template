package com.promptpack.review;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewCommentService {

    private final ReviewCommentRepository commentRepository;
    private final ReviewRepository reviewRepository;

    public ReviewCommentView createComment(String email, Long reviewId, String content) {
        Review review = reviewRepository.findById(reviewId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Avis introuvable"));

        ReviewComment comment = new ReviewComment();
        comment.setReview(review);
        comment.setUserEmail(email);
        comment.setContent(content);
        comment.setCreatedAt(LocalDateTime.now());

        return commentRepository.save(comment).toView();
    }

    public List<ReviewCommentView> getCommentsByReview(Long reviewId) {
        return commentRepository.findByReviewId(reviewId).stream()
            .map(ReviewComment::toView)
            .toList();
    }

    public void deleteComment(Long commentId, String email) {
        if (!commentRepository.existsByIdAndUserEmail(commentId, email)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Commentaire introuvable ou non autorisé");
        }
        commentRepository.deleteByIdAndUserEmail(commentId, email);
    }

    public long countByReview(Long reviewId) {
        return commentRepository.countByReviewId(reviewId);
    }
}
