import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface OrderItemView {
  id: number;
  packSlug: string;
  packName: string;
  prix: number;
  quantity: number;
  subtotal: number;
}

export interface OrderView {
  id: number;
  status: 'PENDING' | 'PAID';
  total: number;
  createdAt: string;
  items: OrderItemView[];
}

const API = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  create(packSlugs: string[]): Observable<OrderView> {
    return this.http.post<OrderView>(`${API}/orders`, { packSlugs });
  }

  /** Nouvelle forme : lignes { slug, quantity } (1..10). */
  createFromLines(lines: { slug: string; quantity: number }[]): Observable<OrderView> {
    return this.http.post<OrderView>(`${API}/orders`, { items: lines });
  }

  pay(orderId: number): Observable<OrderView> {
    return this.http.post<OrderView>(`${API}/orders/${orderId}/pay`, {});
  }

  list(): Observable<OrderView[]> {
    return this.http.get<OrderView[]>(`${API}/orders`);
  }

  /** Télécharge le contenu d'un pack acheté (blob → lien objet). */
  download(slug: string): Observable<Blob> {
    return this.http.get(`${API}/packs/${slug}/download`, { responseType: 'blob' });
  }

  /** Vérifie si l'utilisateur a acheté un pack. */
  hasPurchased(slug: string): Observable<boolean> {
    return this.http.get<boolean>(`${API}/orders/has-purchased?slug=${slug}`);
  }

  /** Récupère les commandes de l'utilisateur avec pagination. */
  getMyOrders(offset: number = 0, limit: number = 10): Observable<OrderView[]> {
    return this.http.get<OrderView[]>(`${API}/orders/my?offset=${offset}&limit=${limit}`);
  }
}
