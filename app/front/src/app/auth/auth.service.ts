import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface AuthResponse {
  token: string;
  email: string;
  role: string;
}

const TOKEN_KEY = 'pp_token';

interface JwtPayload {
  sub?: string;
  role?: string;
  exp?: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/api/auth';

  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));

  readonly email = computed(() => this.payload()?.sub ?? null);
  readonly role = computed(() => this.payload()?.role ?? null);

  readonly isLoggedIn = computed(() => !!this.token());

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/login`, { email, password })
      .pipe(tap((r) => this.setSession(r)));
  }

  register(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/register`, { email, password })
      .pipe(tap((r) => this.setSession(r)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.token.set(null);
  }

  private setSession(r: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, r.token);
    this.token.set(r.token);
  }

  private payload(): JwtPayload | null {
    const t = this.token();
    if (!t) return null;
    try {
      const base64 = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return null;
    }
  }
}
