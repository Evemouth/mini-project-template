import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, CurrencyPipe } from '@angular/common';
import { AdminService, AdminOrderView } from './admin.service';

@Component({
  selector: 'app-admin-order-list',
  imports: [DatePipe, CurrencyPipe],
  template: `
    <h2>Commandes</h2>
    @if (loading()) {
      <p class="loading">Chargement…</p>
    } @else if (orders().length === 0) {
      <p class="info">Aucune commande.</p>
    } @else {
      <table class="admin-table">
        <thead>
          <tr>
            <th>#</th><th>Client</th><th>Statut</th><th>Articles</th><th>Total</th><th>Date</th>
          </tr>
        </thead>
        <tbody>
          @for (o of orders(); track o.id) {
            <tr>
              <td>{{ o.id }}</td>
              <td>{{ o.userEmail }}</td>
              <td>
                <span class="order-status" [class.PAID]="o.status === 'PAID'" [class.PENDING]="o.status === 'PENDING'">
                  {{ o.status }}
                </span>
              </td>
              <td>
                @for (item of o.items; track item.id) {
                  <span class="tag">{{ item.packName }}</span>
                }
              </td>
              <td class="prix">{{ o.total | currency:'EUR' }}</td>
              <td>{{ o.createdAt | date:'short' }}</td>
            </tr>
          }
        </tbody>
      </table>
    }
  `
})
export class AdminOrderList implements OnInit {
  private readonly admin = inject(AdminService);
  readonly orders = signal<AdminOrderView[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.admin.adminOrders().subscribe({
      next: (data) => { this.orders.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }
}
