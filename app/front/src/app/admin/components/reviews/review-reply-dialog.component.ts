import { Component, OnInit, HostListener, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AdminService, AdminReviewView } from '../../admin.service';
import { ModalComponent } from '../shared/modal.component';
import { StarRatingComponent } from '../shared/star-rating.component';
import { ToastService } from '../shared/toast.service';
import { FormatDatePipe } from '../../../shared/pipes/format-date.pipe';

/**
 * Pop-up de réponse admin à un avis (création ou modification).
 * Utilisé par la page Avis et par la carte "Avis récents" du dashboard.
 */
@Component({
  selector: 'app-review-reply-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    ModalComponent,
    StarRatingComponent,
    FormatDatePipe
  ],
  template: `
    <app-modal
      [open]="true"
      [title]="(editMode() ? 'admin.reviews.edit_reply_title' : 'admin.reviews.reply_title') | translate"
      size="md"
      (closeEvent)="cancelled.emit()"
    >
      <div class="reply-dialog">
        <!-- Rappel de l'avis -->
        <div class="review-recap">
          <div class="recap-head">
            <span class="avatar" [style.background]="avatarColor(review().userEmail)">
              {{ initial(review().userEmail) }}
            </span>
            <div class="recap-id">
              <strong>{{ review().userEmail }}</strong>
              <span class="recap-pack">{{ 'admin.reviews.on' | translate }} {{ review().packName }}</span>
            </div>
            <app-star-rating [value]="review().rating" [editable]="false" [size]="16" color="warning" />
          </div>
          <p class="recap-comment">
            {{ review().comment || ('admin.dashboard.no_comment' | translate) }}
          </p>
          <span class="recap-date" [title]="review().createdAt | formatDate:'full'">
            {{ review().createdAt | formatDate }}
          </span>
        </div>

        <!-- Zone de réponse -->
        <label class="reply-label" for="replyText">
          {{ 'admin.reviews.reply_label' | translate }}
        </label>
        <textarea
          id="replyText"
          rows="5"
          maxlength="1000"
          [(ngModel)]="text"
          [placeholder]="'admin.reviews.reply_placeholder' | translate"
        ></textarea>

        <div class="reply-footer">
          <span class="char-count" [class.over]="text.length >= 1000">{{ text.length }}/1000</span>
          <div class="reply-actions">
            <button type="button" class="btn btn-secondary" (click)="cancelled.emit()">
              {{ 'admin.cancel' | translate }}
            </button>
            <button
              type="button"
              class="btn btn-primary"
              [disabled]="!canSend()"
              (click)="submit()"
            >
              {{ (editMode() ? 'admin.reviews.save' : 'admin.reviews.send') | translate }}
            </button>
          </div>
        </div>
      </div>
    </app-modal>
  `,
  styles: [`
    .reply-dialog {
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
    }

    .review-recap {
      background: var(--bg-tertiary);
      border: 1px solid var(--border-light);
      border-radius: var(--radius);
      padding: var(--space-md);
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
    }

    .recap-head {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
    }

    .avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-weight: 700;
      font-size: var(--font-size-sm);
      flex-shrink: 0;
    }

    .recap-id {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }

    .recap-id strong {
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .recap-pack {
      color: var(--text-secondary);
      font-size: var(--font-size-xs, 12px);
    }

    .recap-comment {
      margin: 0;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      line-height: 1.5;
    }

    .recap-date {
      color: var(--text-tertiary);
      font-size: var(--font-size-xs, 12px);
    }

    .reply-label {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    textarea {
      width: 100%;
      resize: vertical;
      min-height: 100px;
      padding: var(--space-sm) var(--space-md);
      border: 1px solid var(--border-light);
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      font-family: inherit;
      box-sizing: border-box;
    }

    textarea:focus {
      outline: none;
      border-color: var(--accent-500);
      box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
    }

    .reply-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-md);
    }

    .char-count {
      font-size: var(--font-size-xs, 12px);
      color: var(--text-tertiary);
    }

    .char-count.over {
      color: var(--danger-500);
      font-weight: 700;
    }

    .reply-actions {
      display: flex;
      gap: var(--space-sm);
      margin-left: auto;
    }
  `]
})
export class ReviewReplyDialogComponent implements OnInit {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly translate = inject(TranslateService);

  readonly review = input.required<AdminReviewView>();
  /** true = modification de la réponse existante, false = nouvelle réponse */
  readonly editMode = input<boolean>(false);
  /** Émis avec l'avis mis à jour quand la réponse est enregistrée */
  readonly saved = output<AdminReviewView>();
  /** Émis quand la pop-up est fermée sans enregistrer */
  readonly cancelled = output<void>();

  text = '';
  readonly sending = signal(false);

  ngOnInit(): void {
    if (this.editMode()) {
      this.text = this.review().adminReply ?? '';
    }
  }

  /** Fermeture de la pop-up avec Échap */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.cancelled.emit();
  }

  canSend(): boolean {
    return !this.sending() && this.text.trim().length > 0 && this.text.length <= 1000;
  }

  submit(): void {
    if (!this.canSend()) return;
    this.sending.set(true);
    const request = { reply: this.text.trim() };
    const call = this.editMode()
      ? this.admin.updateReviewReply(this.review().id, request)
      : this.admin.replyToReview(this.review().id, request);
    call.subscribe({
      next: (updated) => {
        this.sending.set(false);
        this.toast.showSuccess(
          this.translate.instant(this.editMode() ? 'admin.reviews.reply_updated' : 'admin.reviews.reply_saved')
        );
        this.saved.emit(updated);
      },
      error: (err) => {
        this.sending.set(false);
        this.toast.showError(this.apiErrorMessage(err, 'admin.reviews.reply_error'));
      }
    });
  }

  initial(email: string): string {
    return email ? email.charAt(0).toUpperCase() : '?';
  }

  avatarColor(email: string): string {
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = (hash * 31 + email.charCodeAt(i)) >>> 0;
    }
    return `hsl(${hash % 360}, 65%, 45%)`;
  }

  private apiErrorMessage(err: any, fallbackKey: string): string {
    return err?.error?.message || this.translate.instant(fallbackKey);
  }
}
