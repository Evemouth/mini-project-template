import { Component, inject, signal, OnInit, computed, DestroyRef } from '@angular/core';
import { Router, RouterLink, RouterOutlet, ActivatedRoute, NavigationEnd } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from './auth/auth.service';
import { CartService } from './cart.service';
import { MessageService } from './messaging/message.service';
import { LanguageSelectorComponent } from './language-selector/language-selector.component';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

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
  private readonly destroyRef = inject(DestroyRef);
  
  unreadCount = signal(0);
  isAdminRoute = signal(false);

  constructor() {
    // Check initial URL
    this.updateAdminRoute();
    
    // Listen to navigation events
    this.router.events.pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.updateAdminRoute();
      }
    });
  }

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.loadUnreadCount();
    }
  }

  private updateAdminRoute(): void {
    this.isAdminRoute.set(
      this.router.url.startsWith('/admin') || 
      window.location.pathname.startsWith('/admin')
    );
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
