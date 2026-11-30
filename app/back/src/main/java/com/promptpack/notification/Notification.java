package com.promptpack.notification;

import com.promptpack.user.User;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Entité représentant une notification pour un utilisateur.
 * Utilisée pour informer les utilisateurs des événements importants
 * (suppression de pack, réponse à un avis, etc.)
 */
@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "notifications")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Titre de la notification (ex: "Pack supprimé", "Nouvelle réponse")
     */
    @Column(nullable = false, length = 255)
    private String title;

    /**
     * Message détaillé de la notification
     */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    /**
     * Type de notification pour le filtrage
     * Ex: PACK_DELETED, PACK_UPDATED, REVIEW_REPLY, ORDER_SHIPPED, CART_ITEM_REMOVED
     */
    @Column(nullable = false, length = 50)
    @Enumerated(EnumType.STRING)
    private NotificationType type;

    /**
     * Utilisateur destinataire de la notification
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User recipient;

    /**
     * Indique si la notification a été lue
     */
    @Column(name = "is_read", nullable = false)
    @Builder.Default
    private boolean isRead = false;

    /**
     * Entité liée à la notification (ex: "pack-123", "order-456", "review-789")
     */
    @Column(name = "related_entity", length = 100)
    private String relatedEntity;

    /**
     * ID de l'entité liée (pour les requêtes directes)
     */
    @Column(name = "related_entity_id")
    private Long relatedEntityId;

    /**
     * URL pour rediriger l'utilisateur quand il clique sur la notification
     */
    @Column(name = "action_url", length = 500)
    private String actionUrl;

    /**
     * Date de création de la notification
     */
    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    /**
     * Date de lecture de la notification
     */
    @Column(name = "read_at")
    private LocalDateTime readAt;

    /**
     * Types de notifications possibles
     */
    public enum NotificationType {
        PACK_DELETED,           // Un pack a été supprimé
        PACK_UPDATED,           // Un pack a été mis à jour
        PACK_PURCHASED,         // Un pack a été acheté
        REVIEW_REPLY,           // L'admin a répondu à un avis
        REVIEW_APPROVED,        // Un avis a été approuvé
        ORDER_SHIPPED,          // Une commande a été expédiée
        ORDER_CANCELLED,        // Une commande a été annulée
        CART_ITEM_REMOVED,      // Un élément du panier n'existe plus
        NEW_PACK_AVAILABLE,     // Un nouveau pack est disponible
        PROMOTION,              // Une promotion est disponible
        SYSTEM_MESSAGE          // Message système
    }

    /**
     * Marque la notification comme lue
     */
    public void markAsRead() {
        this.isRead = true;
        this.readAt = LocalDateTime.now();
    }
}
