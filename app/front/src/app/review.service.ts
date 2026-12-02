import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ReviewView {
  id: number;
  authorId: number;
  authorName: string;
  /** @deprecated encore renvoyé par l'API le temps de la migration — ne plus utiliser côté front (retiré en M3) */
  userEmail?: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface ReviewRequest {
  rating: number;
  comment?: string;
}

export interface ReviewPage {
  content: ReviewView[];
  totalElements: number;
  totalPages: number;
  last: boolean;
  first: boolean;
  size: number;
  number: number;
}

export interface LikeStatus {
  reviewId: number;
  likeCount: number;
  likedByCurrentUser: boolean;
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
   * Récupère tous les avis pour un pack (avec pagination).
   */
  list(slug: string, page: number = 0, size: number = 10): Observable<ReviewPage> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<ReviewPage>(`${API}/packs/${slug}/reviews`, { params });
  }

  /**
   * Récupère tous les avis pour un pack (sans pagination).
   */
  listAll(slug: string): Observable<ReviewView[]> {
    return this.http.get<ReviewView[]>(`${API}/packs/${slug}/reviews/all`);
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

  /**
   * Like/unlike un avis (toggle).
   */
  toggleLike(slug: string, reviewId: number): Observable<LikeStatus> {
    return this.http.post<LikeStatus>(`${API}/packs/${slug}/reviews/${reviewId}/like`, {});
  }

  /**
   * Récupère le statut de like pour un avis.
   */
  getLikeStatus(slug: string, reviewId: number): Observable<LikeStatus> {
    return this.http.get<LikeStatus>(`${API}/packs/${slug}/reviews/${reviewId}/like`);
  }

  /**
   * Récupère les avis de l'utilisateur avec pagination.
   */
  getMyReviews(offset: number = 0, limit: number = 10): Observable<ReviewView[]> {
    return this.http.get<ReviewView[]>(`${API}/reviews/my?offset=${offset}&limit=${limit}`);
  }
}
