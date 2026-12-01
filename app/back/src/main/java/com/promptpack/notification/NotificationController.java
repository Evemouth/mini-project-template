package com.promptpack.notification;

import com.promptpack.security.SecurityUtils;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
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
    private final UserRepository userRepository;

    public NotificationController(NotificationService notificationService, UserRepository userRepository) {
        this.notificationService = notificationService;
        this.userRepository = userRepository;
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
        
        String email = SecurityUtils.getAuthenticatedUserEmail();
        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(notificationService.getUserNotifications(user.getId(), pageable));
    }

    /**
     * Récupère les notifications non lues d'un utilisateur
     * GET /api/notifications/unread
     */
    @GetMapping("/unread")
    public ResponseEntity<List<Notification>> getUnreadNotifications() {
        String email = SecurityUtils.getAuthenticatedUserEmail();
        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        
        return ResponseEntity.ok(notificationService.getUnreadNotifications(user.getId()));
    }

    /**
     * Compte les notifications non lues d'un utilisateur
     * GET /api/notifications/count-unread
     */
    @GetMapping("/count-unread")
    public ResponseEntity<Long> countUnreadNotifications() {
        String email = SecurityUtils.getAuthenticatedUserEmail();
        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        
        return ResponseEntity.ok(notificationService.countUnreadNotifications(user.getId()));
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
        String email = SecurityUtils.getAuthenticatedUserEmail();
        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        
        notificationService.markAllAsRead(user.getId());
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
        String email = SecurityUtils.getAuthenticatedUserEmail();
        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        
        notificationService.deleteAllUserNotifications(user.getId());
        return ResponseEntity.noContent().build();
    }

    /**
     * Supprime les notifications lues de l'utilisateur
     * DELETE /api/notifications/read
     */
    @DeleteMapping("/read")
    public ResponseEntity<Void> deleteReadNotifications() {
        String email = SecurityUtils.getAuthenticatedUserEmail();
        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        
        notificationService.deleteReadNotifications(user.getId());
        return ResponseEntity.noContent().build();
    }

    /**
     * Marque toutes les notifications comme lues (alternative POST)
     * POST /api/notifications/read-all
     */
    @PostMapping("/read-all")
    public ResponseEntity<Void> markAllAsReadPost() {
        return this.markAllAsRead();
    }
}
