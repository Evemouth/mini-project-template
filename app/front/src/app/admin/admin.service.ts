import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AdminOrderView {
  id: number;
  userEmail: string;
  status: 'PENDING' | 'PAID';
  total: number;
  createdAt: string;
  items: { id: number; packSlug: string; packName: string; prix: number }[];
}

export interface AdminReviewView {
  id: number;
  userEmail: string;
  packSlug: string;
  packName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

const API = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  adminOrders(): Observable<AdminOrderView[]> {
    return this.http.get<AdminOrderView[]>(`${API}/admin/orders`);
  }

  adminReviews(): Observable<AdminReviewView[]> {
    return this.http.get<AdminReviewView[]>(`${API}/admin/reviews`);
  }

  deleteReview(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/admin/reviews/${id}`);
  }
}
