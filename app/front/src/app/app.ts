import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { Router, RouterLink, RouterOutlet, ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from './auth/auth.service';
import { CartService } from './cart.service';
import { MessageService } from './messaging/message.service';
import { LanguageSelectorComponent } from './language-selector/language-selector.component';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet, LanguageSelectorComponent, TranslateModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('front');
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  
  unreadCount = signal(0);
  isAdminRoute = computed(() => {
    // Check both router.url and window.location.pathname for initial load
    return this.router.url.startsWith('/admin') || 
           window.location.pathname.startsWith('/admin');
  });

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.loadUnreadCount();
    }
  }

  loadUnreadCount(): void {
    this.messageService.getUnreadCount().subscribe({
      next: (count) => this.unreadCount.set(count)
    });
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
