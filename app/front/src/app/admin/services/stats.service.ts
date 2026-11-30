import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  DashboardStats,
  PackStats,
  FinancialStats,
  OrdersByStatus,
  ReviewStats,
  UserStats,
  DailySales,
  MonthlySales,
  SalesByCategory,
  UsersByPeriod,
  AdminOrder
} from '../models/admin-stats';

/**
 * Service pour récupérer les statistiques de l'admin.
 * Fournit les données pour le dashboard et les analyses.
 */
@Injectable({
  providedIn: 'root'
})
export class StatsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/api/admin';

  /**
   * Récupère les statistiques globales du dashboard
   */
  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.baseUrl}/dashboard/stats`);
  }

  /**
   * Récupère les statistiques des packs
   */
  getPackStats(): Observable<PackStats[]> {
    return this.http.get<PackStats[]>(`${this.baseUrl}/dashboard/packs/stats`);
  }

  /**
   * Récupère les statistiques financières
   */
  getFinancialStats(): Observable<FinancialStats> {
    return this.http.get<FinancialStats>(`${this.baseUrl}/stats/financial`);
  }

  /**
   * Récupère les commandes par statut
   */
  getOrdersByStatus(): Observable<OrdersByStatus> {
    return this.http.get<OrdersByStatus>(`${this.baseUrl}/dashboard/orders/by-status`);
  }

  /**
   * Récupère les statistiques des avis
   */
  getReviewStats(): Observable<ReviewStats> {
    return this.http.get<ReviewStats>(`${this.baseUrl}/stats/reviews/stats`);
  }

  /**
   * Récupère les statistiques des utilisateurs
   */
  getUserStats(): Observable<UserStats> {
    return this.http.get<UserStats>(`${this.baseUrl}/users/stats`);
  }

  /**
   * Récupère les ventes par jour
   */
  getDailySales(days: number = 30): Observable<DailySales> {
    return this.http.get<DailySales>(`${this.baseUrl}/stats/sales/daily?days=${days}`);
  }

  /**
   * Récupère les ventes par mois
   */
  getMonthlySales(months: number = 12): Observable<MonthlySales> {
    return this.http.get<MonthlySales>(`${this.baseUrl}/stats/sales/monthly?months=${months}`);
  }

  /**
   * Récupère les ventes par catégorie
   */
  getSalesByCategory(): Observable<SalesByCategory> {
    return this.http.get<SalesByCategory>(`${this.baseUrl}/stats/packs/by-category`);
  }

  /**
   * Récupère les utilisateurs par période
   */
  getUsersByPeriod(months: number = 12): Observable<UsersByPeriod> {
    return this.http.get<UsersByPeriod>(`${this.baseUrl}/stats/users/by-period?months=${months}`);
  }

  /**
   * Récupère les commandes récentes (pour le dashboard)
   */
  getRecentOrders(limit: number = 5): Observable<AdminOrder[]> {
    return this.http.get<AdminOrder[]>(`${this.baseUrl}/orders/recent?limit=${limit}`);
  }

  /**
   * Récupère les packs les plus vendus
   */
  getTopSellingPacks(limit: number = 5): Observable<PackStats[]> {
    return this.http.get<PackStats[]>(`${this.baseUrl}/dashboard/packs/stats`);
  }
}
