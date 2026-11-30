/**
 * Modèles TypeScript pour les statistiques de l'admin.
 */

/**
 * Statistiques globales du dashboard
 */
export interface DashboardStats {
  totalPacks: number;
  totalRevenue: number;
  totalOrders: number;
  paidOrders: number;
  pendingOrders: number;
  totalUsers: number;
  totalAdmins: number;
}

/**
 * Statistiques d'un pack
 */
export interface PackStats {
  packId: number;
  packName: string;
  packSlug: string;
  salesCount: number;
  totalRevenue: number;
  averageRating: number;
  reviewCount: number;
}

/**
 * Statistiques financières
 */
export interface FinancialStats {
  total: number;
  PAID: number;
  PENDING: number;
}

/**
 * Statistiques des commandes par statut
 */
export interface OrdersByStatus {
  PAID: number;
  PENDING: number;
}

/**
 * Statistiques des avis
 */
export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  totalRatedPacks: number;
}

/**
 * Statistiques des utilisateurs
 */
export interface UserStats {
  total: number;
  admins: number;
  customers: number;
}

/**
 * Données pour les graphiques de ventes (par jour)
 */
export interface DailySales {
  [date: string]: number;
}

/**
 * Données pour les graphiques de ventes (par mois)
 */
export interface MonthlySales {
  [month: string]: number;
}

/**
 * Données pour les graphiques par catégorie
 */
export interface SalesByCategory {
  [category: string]: number;
}

/**
 * Données pour les graphiques d'utilisateurs par période
 */
export interface UsersByPeriod {
  [period: string]: number;
}

/**
 * Commande pour l'admin (avec email utilisateur)
 */
export interface AdminOrder {
  id: number;
  userEmail: string;
  status: string;
  total: number;
  createdAt: string;
  items: AdminOrderItem[];
}

/**
 * Élément de commande pour l'admin
 */
export interface AdminOrderItem {
  id: number;
  packSlug: string;
  packName: string;
  prix: number;
}

/**
 * Utilisateur pour l'admin
 */
export interface AdminUser {
  id: number;
  email: string;
  role: string;
  createdAt: string;
}

/**
 * Avis pour l'admin (avec possibilité de répondre)
 */
export interface AdminReview {
  id: number;
  userEmail: string;
  packSlug: string;
  packName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  hasAdminReply: boolean;
  adminReply?: string;
  adminReplyAt?: string;
}
