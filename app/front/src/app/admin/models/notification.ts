/**
 * Modèle TypeScript pour les notifications.
 * Utilisé pour afficher les notifications dans l'interface admin et utilisateur.
 */
export interface Notification {
  id: number;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  relatedEntity: string;
  relatedEntityId: number;
  /** null si l'entité liée (ex. pack) a été supprimée : aucun lien cassé */
  actionUrl: string | null;
  createdAt: string;
  readAt?: string;
}

/**
 * Types de notifications possibles
 */
export type NotificationType = 
  | 'PACK_DELETED'
  | 'PACK_UPDATED'
  | 'PACK_PURCHASED'
  | 'REVIEW_REPLY'
  | 'REVIEW_APPROVED'
  | 'ORDER_SHIPPED'
  | 'ORDER_CANCELLED'
  | 'CART_ITEM_REMOVED'
  | 'NEW_PACK_AVAILABLE'
  | 'PROMOTION'
  | 'SYSTEM_MESSAGE';

/**
 * DTO pour les statistiques de notifications
 */
export interface NotificationStats {
  unreadCount: number;
  totalCount: number;
}

/**
 * Réponse API pour la liste des notifications
 */
export interface NotificationPage {
  content: Notification[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}
