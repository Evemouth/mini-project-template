import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ReviewView {
  id: number;
  userEmail: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface ReviewRequest {
  rating: number;
  comment?: string;
}

const API = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);

  /**
   * Crée un nouvel avis pour un pack.
   * Requiert l'authentification JWT et que l'utilisateur ait acheté le pack.
   */
  create(slug: string, rating: number, comment: string): Observable<ReviewView> {
    const request: ReviewRequest = { rating, comment };
    return this.http.post<ReviewView>(`${API}/packs/${slug}/reviews`, request);
  }

  /**
   * Récupère tous les avis pour un pack.
   */
  list(slug: string): Observable<ReviewView[]> {
    return this.http.get<ReviewView[]>(`${API}/packs/${slug}/reviews`);
  }

  /**
   * Met à jour un avis existant.
   */
  update(slug: string, reviewId: number, rating: number, comment: string): Observable<ReviewView> {
    return this.http.put<ReviewView>(`${API}/packs/${slug}/reviews/${reviewId}`, { rating, comment });
  }

  /**
   * Supprime un avis existant.
   */
  delete(slug: string, reviewId: number): Observable<void> {
    return this.http.delete<void>(`${API}/packs/${slug}/reviews/${reviewId}`);
  }
}
