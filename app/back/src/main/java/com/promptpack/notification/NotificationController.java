package com.promptpack.notification;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Contrôleur REST pour gérer les notifications.
 * Permet aux utilisateurs de récupérer leurs notifications et de les marquer comme lues.
 */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    /**
     * Récupère toutes les notifications d'un utilisateur
     * GET /api/notifications
     * Requiert d'être authentifié (l'utilisateur est déterminé par le JWT)
     */
    @GetMapping
    public ResponseEntity<Page<Notification>> getUserNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        
        // L'utilisateur est récupéré depuis le contexte Spring Security (JWT)
        // Pour l'instant, on retourne une page vide - à implémenter avec SecurityContext
        // Pageable pageable = PageRequest.of(page, size);
        // return ResponseEntity.ok(notificationService.getUserNotifications(userId, pageable));
        
        return ResponseEntity.ok(Page.empty());
    }

    /**
     * Récupère les notifications non lues d'un utilisateur
     * GET /api/notifications/unread
     */
    @GetMapping("/unread")
    public ResponseEntity<List<Notification>> getUnreadNotifications() {
        // À implémenter avec l'ID utilisateur depuis le JWT
        return ResponseEntity.ok(List.of());
    }

    /**
     * Compte les notifications non lues d'un utilisateur
     * GET /api/notifications/count-unread
     */
    @GetMapping("/count-unread")
    public ResponseEntity<Long> countUnreadNotifications() {
        // À implémenter avec l'ID utilisateur depuis le JWT
        return ResponseEntity.ok(0L);
    }

    /**
     * Marque une notification comme lue
     * PUT /api/notifications/{id}/read
     */
    @PutMapping("/{id}/read")
    public ResponseEntity<Notification> markAsRead(@PathVariable Long id) {
        Notification notification = notificationService.markAsRead(id);
        return ResponseEntity.ok(notification);
    }

    /**
     * Marque toutes les notifications de l'utilisateur comme lues
     * PUT /api/notifications/mark-all-read
     */
    @PutMapping("/mark-all-read")
    public ResponseEntity<Void> markAllAsRead() {
        // À implémenter avec l'ID utilisateur depuis le JWT
        return ResponseEntity.ok().build();
    }

    /**
     * Supprime une notification
     * DELETE /api/notifications/{id}
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotification(@PathVariable Long id) {
        notificationService.deleteNotification(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Supprime toutes les notifications de l'utilisateur
     * DELETE /api/notifications
     */
    @DeleteMapping
    public ResponseEntity<Void> deleteAllNotifications() {
        // À implémenter avec l'ID utilisateur depuis le JWT
        return ResponseEntity.noContent().build();
    }

    /**
     * Supprime les notifications lues de l'utilisateur
     * DELETE /api/notifications/read
     */
    @DeleteMapping("/read")
    public ResponseEntity<Void> deleteReadNotifications() {
        // À implémenter avec l'ID utilisateur depuis le JWT
        return ResponseEntity.noContent().build();
    }
}
