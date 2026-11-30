package com.promptpack.admin;

import com.promptpack.user.Role;
import com.promptpack.user.User;
import com.promptpack.user.UserService;
import com.promptpack.user.dto.UserAdminView;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Contrôleur pour la gestion des utilisateurs par l'admin.
 * Permet de lister, promouvoir, rétrograder et désactiver les utilisateurs.
 */
@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final UserService userService;

    public AdminUserController(UserService userService) {
        this.userService = userService;
    }

    /**
     * Récupère tous les utilisateurs (avec pagination)
     */
    @GetMapping
    public ResponseEntity<Page<UserAdminView>> getAllUsers(Pageable pageable) {
        Page<User> usersPage = userService.findAllWithPagination(pageable);
        List<UserAdminView> userViews = usersPage.getContent().stream()
                .map(UserAdminView::from)
                .collect(Collectors.toList());
        return ResponseEntity.ok(new PageImpl<>(userViews, pageable, usersPage.getTotalElements()));
    }

    /**
     * Récupère tous les utilisateurs (sans pagination)
     */
    @GetMapping("/all")
    public ResponseEntity<List<UserAdminView>> getAllUsers() {
        return ResponseEntity.ok(userService.findAll().stream()
                .map(UserAdminView::from)
                .collect(Collectors.toList()));
    }

    /**
     * Récupère un utilisateur par son ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<UserAdminView> getUser(@PathVariable Long id) {
        User user = userService.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        return ResponseEntity.ok(UserAdminView.from(user));
    }

    /**
     * Récupère les administrateurs
     */
    @GetMapping("/admins")
    public ResponseEntity<List<UserAdminView>> getAdmins() {
        return ResponseEntity.ok(userService.findAllAdmins().stream()
                .map(UserAdminView::from)
                .collect(Collectors.toList()));
    }

    /**
     * Récupère les utilisateurs normaux (non-admin)
     */
    @GetMapping("/customers")
    public ResponseEntity<List<UserAdminView>> getCustomers() {
        return ResponseEntity.ok(userService.findAllUsers().stream()
                .map(UserAdminView::from)
                .collect(Collectors.toList()));
    }

    /**
     * Recherche des utilisateurs par email
     */
    @GetMapping("/search")
    public ResponseEntity<List<UserAdminView>> searchUsers(@RequestParam String query) {
        return ResponseEntity.ok(userService.findAll().stream()
                .filter(u -> u.getEmail().toLowerCase().contains(query.toLowerCase()))
                .map(UserAdminView::from)
                .collect(Collectors.toList()));
    }

    /**
     * Promouvoir un utilisateur en ADMIN
     */
    @PutMapping("/{id}/promote")
    public ResponseEntity<UserAdminView> promoteUser(@PathVariable Long id) {
        User user = userService.promoteToAdmin(id);
        return ResponseEntity.ok(UserAdminView.from(user));
    }

    /**
     * Rétrograder un ADMIN en USER
     */
    @PutMapping("/{id}/demote")
    public ResponseEntity<UserAdminView> demoteUser(@PathVariable Long id) {
        User user = userService.demoteToUser(id);
        return ResponseEntity.ok(UserAdminView.from(user));
    }

    /**
     * Met à jour le rôle d'un utilisateur
     */
    @PutMapping("/{id}/role")
    public ResponseEntity<UserAdminView> updateUserRole(
            @PathVariable Long id,
            @RequestParam Role role) {
        User user = userService.updateUserRole(id, role);
        return ResponseEntity.ok(UserAdminView.from(user));
    }

    /**
     * Supprime un utilisateur
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Récupère les statistiques des utilisateurs
     */
    @GetMapping("/stats")
    public ResponseEntity<Map<String, Long>> getUserStats() {
        Map<String, Long> stats = new java.util.HashMap<>();
        stats.put("total", userService.count());
        stats.put("admins", userService.countAdmins());
        stats.put("customers", userService.countUsers());
        return ResponseEntity.ok(stats);
    }
}
