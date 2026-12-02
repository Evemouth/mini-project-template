package com.promptpack.notification;

import com.promptpack.user.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Repository pour gérer les notifications dans la base de données.
 */
@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /**
     * Trouve toutes les notifications d'un utilisateur
     */
    List<Notification> findByRecipientOrderByCreatedAtDesc(User recipient);

    /**
     * Trouve les notifications non lues d'un utilisateur
     */
    List<Notification> findByRecipientAndIsReadFalseOrderByCreatedAtDesc(User recipient);

    /**
     * Compte les notifications non lues d'un utilisateur
     */
    long countByRecipientAndIsReadFalse(User recipient);

    /**
     * Trouve les notifications avec pagination
     */
    Page<Notification> findByRecipientOrderByCreatedAtDesc(User recipient, Pageable pageable);

    /**
     * Trouve les notifications non lues avec pagination
     */
    Page<Notification> findByRecipientAndIsReadFalseOrderByCreatedAtDesc(User recipient, Pageable pageable);

    /**
     * Trouve les notifications par type
     */
    List<Notification> findByRecipientAndTypeOrderByCreatedAtDesc(User recipient, Notification.NotificationType type);

    /**
     * Trouve les notifications liées à une entité spécifique
     */
    List<Notification> findByRelatedEntityOrderByCreatedAtDesc(String relatedEntity);

    /**
     * Trouve les notifications liées à une entité et un utilisateur
     */
    List<Notification> findByRecipientAndRelatedEntityOrderByCreatedAtDesc(User recipient, String relatedEntity);

    /**
     * Supprime toutes les notifications d'un utilisateur
     */
    @Modifying
    @Transactional
    void deleteByRecipient(User recipient);

    /**
     * Supprime les notifications lues d'un utilisateur
     */
    @Modifying
    @Transactional
    void deleteByRecipientAndIsReadTrue(User recipient);

    /**
     * Marque toutes les notifications d'un utilisateur comme lues
     */
    @Modifying
    @Transactional
    @Query("UPDATE Notification n SET n.isRead = true, n.readAt = :now WHERE n.recipient = :recipient AND n.isRead = false")
    void markAllAsReadByRecipient(@Param("recipient") User recipient, @Param("now") LocalDateTime now);

    /**
     * Trouve les notifications créées après une certaine date
     */
    List<Notification> findByRecipientAndCreatedAtAfterOrderByCreatedAtDesc(User recipient, LocalDateTime date);

    /**
     * Trouve les notifications par entité liée et type
     */
    List<Notification> findByRelatedEntityAndType(String relatedEntity, Notification.NotificationType type);

    /**
     * Supprime l'actionUrl des notifications qui pointent vers un pack donné
     * (le pack est supprimé : plus de lien cassé / 404). La notification elle-même
     * est conservée, le compteur de non lues reste donc inchangé.
     */
    @Modifying
    @Transactional
    @Query("UPDATE Notification n SET n.actionUrl = null WHERE n.actionUrl = CONCAT('/packs/', :slug) OR n.actionUrl LIKE CONCAT('/packs/', :slug, '/%')")
    void clearActionUrlByPackSlug(@Param("slug") String slug);
}
