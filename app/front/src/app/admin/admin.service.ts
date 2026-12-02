import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

// ============ INTERFACES ============

export interface AdminOrderView {
  id: number;
  userEmail: string;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'SHIPPED';
  total: number;
  createdAt: string;
  items: { id: number; packSlug: string; packName: string; prix: number; quantity: number }[];
}

export interface AdminReviewView {
  id: number;
  userId: number;
  userEmail: string;
  packId: number;
  packSlug: string;
  packName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  adminReply: string | null;
  adminReplyAt: string | null;
  /** Alias de adminReplyAt (compat) */
  repliedAt: string | null;
}

export interface PackAdminView {
  id: number;
  name: string;
  slug: string;
  description: string;
  extrait?: string;
  prix: number;
  tags?: string[];
  version?: string;
  contentPath?: string;
  averageRating?: number;
  reviewCount?: number;
  createdAt?: string;
}

export interface UserAdminView {
  id: number;
  email: string;
  /** Champ réellement renvoyé par le back (GET /api/admin/users) */
  role?: string;
  firstName: string | null;
  lastName: string | null;
  roles: string[];
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  totalOrders: number;
  totalSpent: number;
}

export interface PreviousPeriod {
  revenue: number;
  orders: number;
}

export interface DashboardStats {
  totalUsers: number;
  totalPacks: number;
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  activePacks: number;
  newUsersLast30Days: number;
  revenueLast30Days: number;
  previousPeriod?: PreviousPeriod;
}

export interface SalesChartData {
  labels: string[];
  data: number[];
  label: string;
}

export interface TopPackStats {
  packId: number;
  name: string;
  salesCount: number;
  revenue: number;
}

export interface SeriesData {
  label: string;
  revenue: number;
  orders: number;
}

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  totalUsers: number;
  totalPacks: number;
  previousPeriod: PreviousPeriod;
  series: SeriesData[];
  topPacks: TopPackStats[];
  // Champs pour la compatibilité avec admin-analytics.component
  salesByDay?: SalesChartData;
  salesByCategory?: SalesChartData;
  dashboard?: DashboardStats;
  topUsers?: UserAdminView[];
  recentOrders?: AdminOrderView[];
  pendingReviews?: AdminReviewView[];
}

export interface PackStats {
  salesCount: number;
  revenue: number;
  ratingAverage: number;
  reviewCount: number;
  inCartCount: number;
  wishlistCount: number;
}

export interface PackDeleteImpact {
  packId: number;
  packName: string;
  buyerCount: number;
  cartCount: number;
  warningMessage: string;
}

export interface Notification {
  id: number;
  userId: number;
  userEmail: string;
  title: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';
  isRead: boolean;
  createdAt: string;
  data: Record<string, unknown>;
}

export interface CreatePackRequest {
  name: string;
  slug: string;
  description: string;
  prix: number;
  tags: string;
  contentPath: string;
  extrait?: string;
  version?: string;
}

export interface UpdatePackRequest extends CreatePackRequest {
}

export interface ReviewReplyRequest {
  reply: string;
}

export interface UserRoleUpdate {
  roles: string[];
}

export interface AuditLog {
  id: number;
  adminId: number;
  adminEmail: string;
  action: string;
  entityType: string;
  entityId: number;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  timestamp: string;
}

// ============ SERVICE ============

const API = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  // ============ DASHBOARD ============

  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${API}/admin/dashboard/stats`);
  }

  getAdminStats(period?: string): Observable<AdminStats> {
    const url = period ? `${API}/admin/stats?period=${period}` : `${API}/admin/stats`;
    return this.http.get<AdminStats>(url);
  }

  // ============ ORDERS ============

  adminOrders(): Observable<AdminOrderView[]> {
    return this.http.get<AdminOrderView[]>(`${API}/admin/orders`);
  }

  getOrdersByUser(userId: number): Observable<AdminOrderView[]> {
    return this.http.get<AdminOrderView[]>(`${API}/admin/users/${userId}/orders`);
  }

  updateOrderStatus(orderId: number, status: string): Observable<AdminOrderView> {
    return this.http.patch<AdminOrderView>(`${API}/admin/orders/${orderId}/status`, { status });
  }

  // ============ REVIEWS ============

  adminReviews(): Observable<AdminReviewView[]> {
    return this.http.get<AdminReviewView[]>(`${API}/admin/reviews`);
  }

  /**
   * Récupère les avis récents (3 derniers)
   */
  getRecentReviews(limit: number = 3): Observable<AdminReviewView[]> {
    return this.adminReviews().pipe(
      map(reviews => reviews
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, limit)
      )
    );
  }

  /**
   * Récupère les commandes récentes (5 dernières)
   */
  getRecentOrders(limit: number = 5): Observable<AdminOrderView[]> {
    return this.adminOrders().pipe(
      map(orders => orders
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, limit)
      )
    );
  }

  deleteReview(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/admin/reviews/${id}`);
  }

  replyToReview(id: number, request: ReviewReplyRequest): Observable<AdminReviewView> {
    return this.http.post<AdminReviewView>(`${API}/admin/reviews/${id}/reply`, request);
  }

  updateReviewReply(id: number, request: ReviewReplyRequest): Observable<AdminReviewView> {
    return this.http.put<AdminReviewView>(`${API}/admin/reviews/${id}/reply`, request);
  }

  deleteReviewReply(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/admin/reviews/${id}/reply`);
  }

  approveReview(id: number): Observable<AdminReviewView> {
    return this.http.post<AdminReviewView>(`${API}/admin/reviews/${id}/approve`, {});
  }

  // ============ PACKS ============

  getAllPacksAdmin(): Observable<PackAdminView[]> {
    return this.http.get<PackAdminView[]>(`${API}/admin/packs`);
  }

  /**
   * Récupère l'impact de la suppression d'un pack.
   */
  getDeleteImpact(packId: number): Observable<PackDeleteImpact> {
    return this.http.get<PackDeleteImpact>(`${API}/admin/packs/${packId}/delete-impact`);
  }

  getPackStats(packId: number): Observable<PackStats> {
    return this.http.get<PackStats>(`${API}/admin/packs/${packId}/stats`);
  }

  createPack(request: CreatePackRequest): Observable<PackAdminView> {
    return this.http.post<PackAdminView>(`${API}/admin/packs`, request);
  }

  updatePack(packId: number, request: UpdatePackRequest): Observable<PackAdminView> {
    return this.http.put<PackAdminView>(`${API}/admin/packs/${packId}`, request);
  }

  deletePack(packId: number): Observable<void> {
    return this.http.delete<void>(`${API}/admin/packs/${packId}`);
  }

  togglePackActive(packId: number, isActive: boolean): Observable<PackAdminView> {
    return this.http.patch<PackAdminView>(`${API}/admin/packs/${packId}/active`, { isActive });
  }

  // ============ USERS ============

  getAllUsersAdmin(): Observable<UserAdminView[]> {
    return this.http.get<UserAdminView[]>(`${API}/admin/users`);
  }

  getUserById(userId: number): Observable<UserAdminView> {
    return this.http.get<UserAdminView>(`${API}/admin/users/${userId}`);
  }

  updateUserRoles(userId: number, request: UserRoleUpdate): Observable<UserAdminView> {
    return this.http.patch<UserAdminView>(`${API}/admin/users/${userId}/roles`, request);
  }

  toggleUserActive(userId: number, isActive: boolean): Observable<UserAdminView> {
    return this.http.patch<UserAdminView>(`${API}/admin/users/${userId}/active`, { isActive });
  }

  // ============ NOTIFICATIONS ============

  getAdminNotifications(): Observable<Notification[]> {
    return this.http.get<Notification[]>(`${API}/admin/notifications`);
  }

  sendNotification(request: Omit<Notification, 'id' | 'createdAt' | 'isRead'>): Observable<Notification> {
    return this.http.post<Notification>(`${API}/admin/notifications/send`, request);
  }

  broadcastNotification(request: Omit<Notification, 'id' | 'userId' | 'userEmail' | 'createdAt' | 'isRead'>): Observable<Notification[]> {
    return this.http.post<Notification[]>(`${API}/admin/notifications/broadcast`, request);
  }

  markNotificationAsRead(notificationId: number): Observable<Notification> {
    return this.http.patch<Notification>(`${API}/admin/notifications/${notificationId}/read`, {});
  }

  // ============ AUDIT ============

  getAuditLogs(): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${API}/admin/audit`);
  }

  // ============ EXPORT ============

  exportUsers(): Observable<Blob> {
    return this.http.get(`${API}/admin/export/users`, { responseType: 'blob' });
  }

  exportOrders(): Observable<Blob> {
    return this.http.get(`${API}/admin/export/orders`, { responseType: 'blob' });
  }

  exportPacks(): Observable<Blob> {
    return this.http.get(`${API}/admin/export/packs`, { responseType: 'blob' });
  }

  // ============ SETTINGS ============

  getSettings(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${API}/admin/settings`);
  }

  updateSettings(settings: Record<string, unknown>): Observable<Record<string, unknown>> {
    return this.http.put<Record<string, unknown>>(`${API}/admin/settings`, settings);
  }

  // ============ ANALYTICS ============

  getAnalytics(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${API}/admin/analytics`);
  }

  // ============ REWARDS ============

  getRewardsConfig(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${API}/admin/rewards`);
  }

  updateRewardsConfig(config: Record<string, unknown>): Observable<Record<string, unknown>> {
    return this.http.put<Record<string, unknown>>(`${API}/admin/rewards`, config);
  }

  // ============ MULTI-STORE ============

  getStores(): Observable<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(`${API}/admin/stores`);
  }

  createStore(store: Record<string, unknown>): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(`${API}/admin/stores`, store);
  }

  // ============ AI INTEGRATION ============

  analyzeWithAI(prompt: string): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(`${API}/admin/ai/analyze`, { prompt });
  }

  generateWithAI(prompt: string): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(`${API}/admin/ai/generate`, { prompt });
  }
}

