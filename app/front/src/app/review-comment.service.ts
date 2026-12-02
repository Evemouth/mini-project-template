import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ReviewCommentView {
  id: number;
  authorId: number;
  authorName: string;
  content: string;
  createdAt: string;
}

const API = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class ReviewCommentService {
  private readonly http = inject(HttpClient);

  create(slug: string, reviewId: number, content: string): Observable<ReviewCommentView> {
    return this.http.post<ReviewCommentView>(
      `${API}/packs/${slug}/reviews/${reviewId}/comments`,
      { content }
    );
  }

  list(slug: string, reviewId: number): Observable<ReviewCommentView[]> {
    return this.http.get<ReviewCommentView[]>(
      `${API}/packs/${slug}/reviews/${reviewId}/comments`
    );
  }

  delete(slug: string, reviewId: number, commentId: number): Observable<void> {
    return this.http.delete<void>(
      `${API}/packs/${slug}/reviews/${reviewId}/comments/${commentId}`
    );
  }

  getCount(slug: string, reviewId: number): Observable<number> {
    return this.http.get<number>(
      `${API}/packs/${slug}/reviews/${reviewId}/comments/count`
    );
  }
}
