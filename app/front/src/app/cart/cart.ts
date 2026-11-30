import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { CartService } from '../cart.service';
import { OrderService } from '../order.service';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, TranslateModule],
  templateUrl: './cart.html'
})
export class Cart {
  protected readonly cart = inject(CartService);
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  readonly error = signal<string | null>(null);
  readonly busy = signal(false);

  checkout(): void {
    if (this.cart.items().length === 0) return;
    this.busy.set(true);
    this.error.set(null);
    const slugs = this.cart.items().map((p) => p.slug);
    this.orders.create(slugs).subscribe({
      next: (order) => {
        this.orders.pay(order.id).subscribe({
          next: () => {
            this.cart.clear();
            this.busy.set(false);
            this.router.navigate(['/orders']);
          },
          error: () => this.fail()
        });
      },
      error: () => this.fail()
    });
  }

  private fail(): void {
    this.error.set(this.translate.instant('cart.error.order_failed'));
    this.busy.set(false);
  }
}
