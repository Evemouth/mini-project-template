package com.promptpack.notification;

import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.HashMap;

/**
 * Service pour gérer les notifications.
 * Permet d'envoyer des notifications aux utilisateurs et de les gérer.
 */
@Service
@Transactional
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    /**
     * Envoyer une notification à un seul utilisateur
     */
    public Notification sendNotification(
            User recipient,
            String title,
            String message,
            Notification.NotificationType type,
            String relatedEntity,
            Long relatedEntityId,
            String actionUrl) {
        
        Notification notification = Notification.builder()
                .title(title)
                .message(message)
                .type(type)
                .recipient(recipient)
                .relatedEntity(relatedEntity)
                .relatedEntityId(relatedEntityId)
                .actionUrl(actionUrl)
                .isRead(false)
                .createdAt(LocalDateTime.now())
                .build();
        
        return notificationRepository.save(notification);
    }

    /**
     * Envoyer une notification à plusieurs utilisateurs
     */
    public List<Notification> sendBulkNotification(
            List<User> recipients,
            String title,
            String message,
            Notification.NotificationType type,
            String relatedEntity,
            Long relatedEntityId,
            String actionUrl) {
        
        List<Notification> notifications = new ArrayList<>();
        for (User recipient : recipients) {
            Notification notification = Notification.builder()
                    .title(title)
                    .message(message)
                    .type(type)
                    .recipient(recipient)
                    .relatedEntity(relatedEntity)
                    .relatedEntityId(relatedEntityId)
                    .actionUrl(actionUrl)
                    .isRead(false)
                    .createdAt(LocalDateTime.now())
                    .build();
            notifications.add(notification);
        }
        return notificationRepository.saveAll(notifications);
    }

    /**
     * Envoyer une notification aux acheteurs d'un pack
     */
    public List<Notification> notifyPackBuyers(
            Long packId,
            String packName,
            String title,
            String message,
            String actionUrl) {
        
        // Récupérer tous les utilisateurs qui ont acheté ce pack
        // (à implémenter dans OrderService ou PackService)
        List<User> buyers = userRepository.findBuyersOfPack(packId);
        
        return sendBulkNotification(
                buyers,
                title,
                message,
                Notification.NotificationType.PACK_DELETED,
                "pack-" + packId,
                packId,
                actionUrl
        );
    }

    /**
     * Envoyer une notification aux utilisateurs qui ont un pack dans leur panier
     */
    public List<Notification> notifyCartUsers(
            Long packId,
            String packName,
            String title,
            String message,
            String actionUrl) {
        
        // Récupérer tous les utilisateurs qui ont ce pack dans leur panier
        // (à implémenter dans CartService)
        List<User> cartUsers = userRepository.findUsersWithPackInCart(packId);
        
        return sendBulkNotification(
                cartUsers,
                title,
                message,
                Notification.NotificationType.CART_ITEM_REMOVED,
                "pack-" + packId,
                packId,
                actionUrl
        );
    }

    /**
     * Envoyer une notification de réponse à un avis
     */
    public Notification notifyReviewReply(
            User recipient,
            Long reviewId,
            String packName,
            String replyMessage,
            String actionUrl) {
        
        String message = "L'administrateur a répondu à votre avis sur le pack \"" + packName + "\" : \n\n" + replyMessage;
        
        return sendNotification(
                recipient,
                "Réponse à votre avis",
                message,
                Notification.NotificationType.REVIEW_REPLY,
                "review-" + reviewId,
                reviewId,
                actionUrl
        );
    }

    /**
     * Supprime l'actionUrl des notifications pointant vers le pack supprimé
     * (évite tout lien cassé / 404). Les notifications sont conservées :
     * le compteur de non lues reste inchangé.
     */
    public void clearActionUrlsForPackSlug(String slug) {
        notificationRepository.clearActionUrlByPackSlug(slug);
    }

    /**
     * Récupérer toutes les notifications d'un utilisateur
     */
    public List<Notification> getUserNotifications(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        return notificationRepository.findByRecipientOrderByCreatedAtDesc(user);
    }

    /**
     * Récupérer les notifications non lues d'un utilisateur
     */
    public List<Notification> getUnreadNotifications(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        return notificationRepository.findByRecipientAndIsReadFalseOrderByCreatedAtDesc(user);
    }

    /**
     * Récupérer les notifications avec pagination
     */
    public Page<Notification> getUserNotifications(Long userId, Pageable pageable) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        return notificationRepository.findByRecipientOrderByCreatedAtDesc(user, pageable);
    }

    /**
     * Compter les notifications non lues d'un utilisateur
     */
    public long countUnreadNotifications(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        return notificationRepository.countByRecipientAndIsReadFalse(user);
    }

    /**
     * Marquer une notification comme lue
     */
    public Notification markAsRead(Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new RuntimeException("Notification non trouvée"));
        notification.markAsRead();
        return notificationRepository.save(notification);
    }

    /**
     * Marquer toutes les notifications d'un utilisateur comme lues
     */
    public void markAllAsRead(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        notificationRepository.markAllAsReadByRecipient(user, LocalDateTime.now());
    }

    /**
     * Supprimer une notification
     */
    public void deleteNotification(Long notificationId) {
        notificationRepository.deleteById(notificationId);
    }

    /**
     * Supprimer toutes les notifications d'un utilisateur
     */
    public void deleteAllUserNotifications(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        notificationRepository.deleteByRecipient(user);
    }

    /**
     * Supprimer les notifications lues d'un utilisateur
     */
    public void deleteReadNotifications(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        notificationRepository.deleteByRecipientAndIsReadTrue(user);
    }

    /**
     * Récupérer les notifications par type
     */
    public List<Notification> getNotificationsByType(Long userId, Notification.NotificationType type) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        return notificationRepository.findByRecipientAndTypeOrderByCreatedAtDesc(user, type);
    }

    /**
     * Créer des notifications pour les acheteurs et les paniers
     * (Appelé quand un pack est supprimé)
     */
    public void notifyOnPackDeletion(Long packId, String packName) {
        // Notifier les acheteurs
        notifyPackBuyers(
                packId,
                packName,
                "Pack supprimé",
                "Le pack \"" + packName + "\" que vous avez acheté a été supprimé du catalogue.",
                "/catalog"
        );
        
        // Notifier les utilisateurs avec le pack dans leur panier
        notifyCartUsers(
                packId,
                packName,
                "Pack indisponible",
                "Le pack \"" + packName + "\" dans votre panier n'existe plus et a été retiré.",
                "/cart"
        );
    }
}
