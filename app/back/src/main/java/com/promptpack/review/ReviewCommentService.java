package com.promptpack.review;

import com.promptpack.review.dto.ReviewView;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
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
    private final UserRepository userRepository;

    public ReviewCommentView createComment(String email, Long reviewId, String content) {
        Review review = reviewRepository.findById(reviewId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Avis introuvable"));

        ReviewComment comment = new ReviewComment();
        comment.setReview(review);
        comment.setUserEmail(email); // stockage interne uniquement, jamais exposé
        comment.setContent(content);
        comment.setCreatedAt(LocalDateTime.now());

        return toView(commentRepository.save(comment));
    }

    public List<ReviewCommentView> getCommentsByReview(Long reviewId) {
        return commentRepository.findByReviewId(reviewId).stream()
            .map(this::toView)
            .toList();
    }

    /** Vue publique : authorId + authorName, jamais l'email. */
    private ReviewCommentView toView(ReviewComment c) {
        User author = userRepository.findByEmail(c.getUserEmail()).orElse(null);
        return new ReviewCommentView(
            c.getId(),
            author != null ? author.getId() : null,
            ReviewView.displayName(c.getUserEmail()),
            c.getContent(),
            c.getCreatedAt().toString()
        );
    }

    public void deleteComment(Long commentId, String email) {
        ReviewComment comment = commentRepository.findByIdAndUserEmail(commentId, email)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Commentaire introuvable ou non autorisé"));
        commentRepository.delete(comment);
    }

    public long countByReview(Long reviewId) {
        return commentRepository.findByReviewId(reviewId).size();
    }
}
