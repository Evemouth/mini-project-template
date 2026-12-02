import { Component, inject, input, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ReviewCommentService, ReviewCommentView } from '../review-comment.service';
import { AuthService } from '../auth/auth.service';
import { FormatDatePipe } from '../shared/pipes/format-date.pipe';

@Component({
  selector: 'app-review-comment',
  imports: [CommonModule, FormsModule, TranslateModule, FormatDatePipe],
  templateUrl: './review-comment.html',
  styleUrl: './review-comment.css',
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

  /** propre réponse : comparaison sur le nom affiché, jamais sur l'email */
  canDelete(comment: ReviewCommentView): boolean {
    const me = this.auth.email()?.split('@')[0];
    return !!me && comment.authorName === me;
  }

  canReply(): boolean {
    return this.auth.isLoggedIn();
  }

  avatarInitial(name: string): string {
    return (name?.charAt(0) || '?').toUpperCase();
  }

  avatarColor(name: string): string {
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    return `hsl(${hash % 360}, 65%, 45%)`;
  }
}
