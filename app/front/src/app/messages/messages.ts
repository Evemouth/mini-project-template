import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { MessageService, ConversationView, MessageThreadView } from '../messaging/message.service';
import { FormatDatePipe } from '../shared/pipes/format-date.pipe';

/**
 * Messagerie privée : 2 colonnes (liste des conversations / fil de discussion).
 * Identifiants publics uniquement (userId), jamais d'email.
 * Rafraîchissement doux toutes les 15 s quand l'onglet est visible.
 */
@Component({
  selector: 'app-messages',
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, FormatDatePipe],
  templateUrl: './messages.html',
  styleUrl: './messages.css'
})
export class Messages implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly msg = inject(MessageService);
  private readonly translate = inject(TranslateService);

  readonly conversations = signal<ConversationView[]>([]);
  readonly thread = signal<MessageThreadView[]>([]);
  readonly selectedId = signal<number | null>(null);
  readonly selected = computed(() =>
    this.conversations().find((c) => c.otherUserId === this.selectedId()) ?? null
  );
  readonly query = signal('');
  readonly draft = signal('');
  readonly loading = signal(true);
  readonly threadLoading = signal(false);
  readonly sending = signal(false);
  readonly error = signal<string | null>(null);
  readonly showMenu = signal(false);
  readonly mobileShowThread = signal(false);

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.conversations();
    if (!q) return list;
    return list.filter((c) => c.otherUserName.toLowerCase().includes(q));
  });

  private pollTimer: any;
  private wasAtBottom = true;

  ngOnInit(): void {
    this.msg.refreshUnread();
    this.loadConversations();
    // route /messages/:userId -> ouvre la conversation directement
    const param = this.route.snapshot.paramMap.get('userId');
    if (param) this.select(Number(param));
    this.route.paramMap.subscribe((pm) => {
      const id = Number(pm.get('userId'));
      if (id && id !== this.selectedId()) this.select(id);
    });
    // rafraîchissement doux toutes les 15 s si l'onglet est visible
    this.pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.loadConversations(true);
        const id = this.selectedId();
        if (id) this.loadThread(id, true);
      }
    }, 15000);
  }

  ngOnDestroy(): void {
    clearInterval(this.pollTimer);
  }

  loadConversations(silent = false): void {
    if (!silent) this.loading.set(true);
    this.msg.conversations().subscribe({
      next: (list) => {
        this.conversations.set(list);
        this.loading.set(false);
        // si la conversation sélectionnée a disparu (ex. plus de messages), la retirer
        const id = this.selectedId();
        if (id && !list.some((c) => c.otherUserId === id)) {
          // on garde la sélection si la route la demande (fil vide autorisé)
          if (!this.route.snapshot.paramMap.get('userId')) this.selectedId.set(null);
        }
      },
      error: () => { this.loading.set(false); }
    });
  }

  select(userId: number): void {
    this.selectedId.set(userId);
    this.mobileShowThread.set(true);
    this.showMenu.set(false);
    this.error.set(null);
    if (!this.router.url.startsWith(`/messages/${userId}`)) {
      this.router.navigate(['/messages', userId], { replaceUrl: true });
    }
    this.loadThread(userId);
  }

  backToList(): void {
    this.mobileShowThread.set(false);
  }

  loadThread(userId: number, silent = false): void {
    if (!silent) this.threadLoading.set(true);
    this.msg.thread(userId).subscribe({
      next: (t) => {
        const hadNew = t.length > this.thread().length;
        this.thread.set(t);
        this.threadLoading.set(false);
        this.msg.refreshUnread(); // le fil marque comme lus les reçus
        this.loadConversations(true);
        if (hadNew || !silent) this.scrollToBottom();
      },
      error: () => { this.threadLoading.set(false); }
    });
  }

  send(): void {
    const content = this.draft().trim();
    const to = this.selectedId();
    if (!content || !to || this.sending()) return;
    this.sending.set(true);
    this.error.set(null);
    this.msg.sendToUser(to, content).subscribe({
      next: () => {
        this.draft.set('');
        this.sending.set(false);
        this.loadThread(to, true);
        this.loadConversations(true);
      },
      error: (e) => {
        this.sending.set(false);
        this.error.set(this.errorMessage(e));
      }
    });
  }

  private errorMessage(e: { status?: number }): string {
    switch (e?.status) {
      case 429: return this.translate.instant('messages.error.rate_limited');
      case 403: return this.translate.instant('messages.error.blocked');
      case 404: return this.translate.instant('messages.error.not_found');
      case 400: return this.translate.instant('messages.error.bad_request');
      default: return this.translate.instant('messages.error.generic');
    }
  }

  toggleBlock(): void {
    const c = this.selected();
    if (!c) return;
    this.showMenu.set(false);
    const action = c.blocked ? this.msg.unblock(c.otherUserId) : this.msg.block(c.otherUserId);
    action.subscribe({
      next: () => this.loadConversations(true),
      error: () => {}
    });
  }

  onDraftKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  /** textarea qui grandit avec le contenu */
  autoGrow(event: Event): void {
    const el = event.target as HTMLTextAreaElement;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 140) + 'px';
  }

  onScroll(event: Event): void {
    const el = event.target as HTMLElement;
    this.wasAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  scrollToBottom(): void {
    setTimeout(() => {
      const el = document.querySelector('.ms-thread-scroll');
      if (el) el.scrollTop = el.scrollHeight;
    }, 50);
  }

  sameDay(a: string, b: string): boolean {
    return new Date(a).toDateString() === new Date(b).toDateString();
  }

  avatarInitial(name: string): string {
    return (name?.charAt(0) || '?').toUpperCase();
  }

  avatarColor(name: string): string {
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    return `hsl(${hash % 360}, 65%, 45%)`;
  }

  trackById(_: number, m: MessageThreadView): number {
    return m.id;
  }
}
