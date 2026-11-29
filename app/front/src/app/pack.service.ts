import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ReviewView } from './review.service';

export interface PackSummary {
  id: number;
  name: string;
  slug: string;
  extrait: string | null;
  prix: number;
  tags: string[];
  averageRating: number;
  reviewCount: number;
}

export interface PackDetail extends PackSummary {
  description: string;
  version: string;
  createdAt: string;
  reviews: ReviewView[];
}

export interface PackRequest {
  name: string;
  slug: string;
  description: string;
  extrait: string;
  prix: number;
  tags: string;
  contentPath: string;
  version: string;
}

export interface PackAdminView extends PackDetail {
  contentPath: string;
}

const API = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class PackService {
  private readonly http = inject(HttpClient);

  list(query = '', tag = '', sort = 'recent'): Observable<PackSummary[]> {
    let params = new HttpParams().set('sort', sort);
    if (query) params = params.set('query', query);
    if (tag) params = params.set('tag', tag);
    return this.http.get<PackSummary[]>(`${API}/packs`, { params });
  }

  tags(): Observable<string[]> {
    return this.http.get<string[]>(`${API}/packs/tags`);
  }

  detail(slug: string): Observable<PackDetail> {
    return this.http.get<PackDetail>(`${API}/packs/${slug}`);
  }

  adminList(): Observable<PackAdminView[]> {
    return this.http.get<PackAdminView[]>(`${API}/admin/packs`);
  }

  createPack(p: PackRequest): Observable<PackAdminView> {
    return this.http.post<PackAdminView>(`${API}/admin/packs`, p);
  }

  updatePack(id: number, p: PackRequest): Observable<PackAdminView> {
    return this.http.put<PackAdminView>(`${API}/admin/packs/${id}`, p);
  }

  deletePack(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/admin/packs/${id}`);
  }
}
