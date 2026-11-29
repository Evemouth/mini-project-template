package com.promptpack.review;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/packs/{slug}/reviews/{reviewId}/comments")
@RequiredArgsConstructor
public class ReviewCommentController {

    private final ReviewCommentService commentService;

    @PostMapping
    public ReviewCommentView createComment(
            @PathVariable String slug,
            @PathVariable Long reviewId,
            @AuthenticationPrincipal String email,
            @Valid @RequestBody CommentRequest request) {
        return commentService.createComment(email, reviewId, request.getContent());
    }

    @GetMapping
    public List<ReviewCommentView> getComments(
            @PathVariable String slug,
            @PathVariable Long reviewId) {
        return commentService.getCommentsByReview(reviewId);
    }

    @DeleteMapping("/{commentId}")
    public void deleteComment(
            @PathVariable String slug,
            @PathVariable Long reviewId,
            @PathVariable Long commentId,
            @AuthenticationPrincipal String email) {
        commentService.deleteComment(commentId, email);
    }

    @GetMapping("/count")
    public long getCommentsCount(
            @PathVariable String slug,
            @PathVariable Long reviewId) {
        return commentService.countByReview(reviewId);
    }
}
