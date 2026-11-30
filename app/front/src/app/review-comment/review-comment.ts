import { Component, inject, input, signal, effect } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ReviewCommentService, ReviewCommentView } from '../review-comment.service';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-review-comment',
  imports: [CommonModule, DatePipe, FormsModule, TranslateModule],
  templateUrl: './review-comment.html',
  standalone: true
})
export class ReviewComment {
  private readonly commentService = inject(ReviewCommentService);
  readonly auth = inject(AuthService);

  slug = input.required<string>();
  reviewId = input.required<number>();

  comments = signal<ReviewCommentView[]>([]);
  newComment = signal('');
  loading = signal(false);
  error = signal<string | null>(null);
  commentsCount = signal(0);

  constructor() {
    effect(() => {
      this.slug();
      this.reviewId();
      this.loadComments();
    });
  }

  loadComments(): void {
    this.loading.set(true);
    this.commentService.list(this.slug(), this.reviewId()).subscribe({
      next: (comments) => {
        this.comments.set(comments);
        this.commentsCount.set(comments.length);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  addComment(): void {
    const content = this.newComment().trim();
    if (!content) return;

    this.loading.set(true);
    this.error.set(null);
    this.commentService.create(this.slug(), this.reviewId(), content).subscribe({
      next: () => {
        this.newComment.set('');
        this.loadComments();
      },
      error: () => {
        this.error.set('review_comment.add_error');
        this.loading.set(false);
      }
    });
  }

  deleteComment(commentId: number): void {
    if (!confirm('review_comment.confirm_delete')) return;

    this.loading.set(true);
    this.commentService.delete(this.slug(), this.reviewId(), commentId).subscribe({
      next: () => this.loadComments(),
      error: () => this.loading.set(false)
    });
  }

  canDelete(comment: ReviewCommentView): boolean {
    return this.auth.email() === comment.userEmail;
  }

  canReply(): boolean {
    return this.auth.isLoggedIn();
  }
}
