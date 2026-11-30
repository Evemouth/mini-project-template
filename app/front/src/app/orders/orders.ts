import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { OrderService, OrderView } from '../order.service';

@Component({
  selector: 'app-orders',
  imports: [RouterLink, DatePipe, TranslateModule],
  templateUrl: './orders.html'
})
export class Orders implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly translate = inject(TranslateService);

  readonly orders = signal<OrderView[]>([]);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.orderService.list().subscribe({
      next: (o) => this.orders.set(o),
      error: () => this.error.set(this.translate.instant('orders.error.load_failed'))
    });
  }

  download(slug: string, name: string): void {
    this.orderService.download(slug).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${slug}.md`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.error.set(this.translate.instant('orders.error.download_failed', {name}))
    });
  }
}
