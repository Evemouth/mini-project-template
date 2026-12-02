package com.promptpack.order;

import com.promptpack.order.dto.AdminOrderView;
import com.promptpack.order.dto.CreateOrderRequest;
import com.promptpack.order.dto.OrderView;
import com.promptpack.pack.Pack;
import com.promptpack.pack.PackRepository;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OrderService {

    private final OrderRepository orders;
    private final PackRepository packs;
    private final UserRepository users;

    public OrderService(OrderRepository orders, PackRepository packs, UserRepository users) {
        this.orders = orders;
        this.packs = packs;
        this.users = users;
    }

    @Transactional
    public OrderView create(String email, CreateOrderRequest request) {
        User user = userOrThrow(email);
        // Deux formes acceptées (exactement une) : packSlugs (qty 1) ou items {slug, quantity}.
        // Les slugs dupliqués sont fusionnés en additionnant les quantités.
        boolean hasSlugs = request.packSlugs() != null && !request.packSlugs().isEmpty();
        boolean hasItems = request.items() != null && !request.items().isEmpty();
        if (hasSlugs == hasItems) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Envoyez soit \"packSlugs\", soit \"items\" (exactement un des deux)");
        }
        Map<String, Integer> lines = new LinkedHashMap<>();
        if (hasItems) {
            for (CreateOrderRequest.CartLine line : request.items()) {
                lines.merge(line.slug(), line.quantity(), Integer::sum);
            }
        } else {
            for (String slug : request.packSlugs()) {
                lines.merge(slug, 1, Integer::sum);
            }
        }
        if (lines.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Panier vide");
        }
        Order order = new Order();
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING);
        BigDecimal total = BigDecimal.ZERO;
        for (Map.Entry<String, Integer> line : lines.entrySet()) {
            String slug = line.getKey();
            int quantity = line.getValue();
            Pack pack = packs.findBySlug(slug)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "Pack introuvable : " + slug));
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setPack(pack);
            item.setPackSlugSnapshot(pack.getSlug());
            item.setPackNameSnapshot(pack.getName());
            item.setPrixSnapshot(pack.getPrix()); // prix UNITAIRE
            item.setQuantity(quantity);
            order.getItems().add(item);
            total = total.add(pack.getPrix().multiply(BigDecimal.valueOf(quantity)));
        }
        order.setTotal(total);
        return OrderView.from(orders.save(order));
    }

    @Transactional
    public OrderView pay(String email, Long orderId) {
        Order order = ownedOrder(email, orderId);
        if (order.getStatus() == OrderStatus.PAID) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Commande déjà payée");
        }
        order.setStatus(OrderStatus.PAID);
        return OrderView.from(orders.save(order));
    }

    @Transactional(readOnly = true)
    public List<OrderView> list(String email) {
        return orders.findByUserOrderByCreatedAtDesc(userOrThrow(email)).stream()
                .map(OrderView::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderView get(String email, Long orderId) {
        return OrderView.from(ownedOrder(email, orderId));
    }

    /**
     * Vérifie si un utilisateur a acheté un pack spécifique (commande PAID).
     */
    @Transactional(readOnly = true)
    public boolean hasPurchased(String email, String packSlug) {
        User user = userOrThrow(email);
        return orders.hasPaidPack(user, packSlug);
    }

    private Order ownedOrder(String email, Long orderId) {
        Order order = orders.findWithItemsById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Commande introuvable"));
        if (!order.getUser().getEmail().equals(email)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Commande introuvable");
        }
        return order;
    }

    private User userOrThrow(String email) {
        return users.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    // ==================== METHODS POUR ADMIN ====================

    /**
     * Récupère toutes les commandes (pour l'admin)
     */
    @Transactional(readOnly = true)
    public List<AdminOrderView> listAllAdmin() {
        return orders.findAll().stream()
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .map(AdminOrderView::from)
                .collect(Collectors.toList());
    }

    /**
     * Récupère les commandes avec pagination (pour l'admin)
     */
    @Transactional(readOnly = true)
    public Page<AdminOrderView> listAllAdmin(Pageable pageable) {
        Page<Order> ordersPage = orders.findAll(pageable);
        List<AdminOrderView> adminOrders = ordersPage.getContent().stream()
                .map(AdminOrderView::from)
                .collect(Collectors.toList());
        return new PageImpl<>(adminOrders, pageable, ordersPage.getTotalElements());
    }

    /**
     * Récupère les commandes d'un utilisateur spécifique (pour l'admin)
     */
    @Transactional(readOnly = true)
    public List<AdminOrderView> listByUser(Long userId) {
        User user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
        return orders.findByUserOrderByCreatedAtDesc(user).stream()
                .map(AdminOrderView::from)
                .collect(Collectors.toList());
    }

    /**
     * Récupère les commandes par statut (pour l'admin)
     */
    @Transactional(readOnly = true)
    public List<AdminOrderView> listByStatus(OrderStatus status) {
        return orders.findByStatusOrderByCreatedAtDesc(status).stream()
                .map(AdminOrderView::from)
                .collect(Collectors.toList());
    }

    /**
     * Compte le nombre total de commandes
     */
    @Transactional(readOnly = true)
    public long countAll() {
        return orders.count();
    }

    /**
     * Compte le nombre de commandes par statut
     */
    @Transactional(readOnly = true)
    public long countByStatus(OrderStatus status) {
        return orders.countByStatus(status);
    }

    /**
     * Calcul le chiffre d'affaires total
     */
    @Transactional(readOnly = true)
    public BigDecimal getTotalRevenue() {
        return orders.findAll().stream()
                .filter(o -> o.getStatus() == OrderStatus.PAID)
                .map(Order::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Calcul le chiffre d'affaires par période
     */
    @Transactional(readOnly = true)
    public BigDecimal getRevenueByStatus(OrderStatus status) {
        return orders.findByStatus(status).stream()
                .map(Order::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Récupère les commandes récentes (pour le dashboard)
     */
    @Transactional(readOnly = true)
    public List<AdminOrderView> getRecentOrders(int limit) {
        return orders.findAllByOrderByCreatedAtDesc(Pageable.ofSize(limit)).stream()
                .map(AdminOrderView::from)
                .collect(Collectors.toList());
    }
}
