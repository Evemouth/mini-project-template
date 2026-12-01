package com.promptpack.order;

import com.promptpack.order.dto.AdminOrderView;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

/**
 * Endpoints admin pour la gestion des commandes (lecture seule).
 * Protégé par le rôle ADMIN via SecurityConfig (/api/admin/**).
 */
@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final AdminOrderService adminOrderService;

    public AdminOrderController(AdminOrderService adminOrderService) {
        this.adminOrderService = adminOrderService;
    }

    /**
     * Liste toutes les commandes (ancien endpoint pour compatibilité).
     */
    @GetMapping
    public List<AdminOrderView> listAll() {
        return adminOrderService.listAll();
    }

    /**
     * Liste toutes les commandes avec filtres et pagination.
     * @param pageable pagination
     * @param status filtre par statut (PENDING, PAID)
     * @param from date de début (ISO)
     * @param to date de fin (ISO)
     * @param userId filtre par utilisateur
     * @param query recherche par email utilisateur ou n° de commande
     */
    @GetMapping("/filtered")
    public ResponseEntity<Page<AdminOrderView>> listAllWithFilters(
            Pageable pageable,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) String query) {
        return ResponseEntity.ok(adminOrderService.listAllWithFilters(
                pageable, status, from, to, userId, query));
    }

    /**
     * Exporte les commandes filtrées au format CSV.
     */
    @GetMapping("/export.csv")
    public ResponseEntity<String> exportCsv(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false) Long userId) {
        String csv = adminOrderService.exportToCsv(status, from, to, userId);
        return ResponseEntity.ok()
                .header("Content-Type", "text/csv")
                .header("Content-Disposition", "attachment; filename=orders.csv")
                .body(csv);
    }

    /**
     * Récupère une commande par ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<AdminOrderView> getOrder(@PathVariable Long id) {
        return adminOrderService.listAll().stream()
                .filter(o -> o.id().equals(id))
                .findFirst()
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
