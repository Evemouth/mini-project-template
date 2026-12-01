package com.promptpack.order;

import com.promptpack.order.dto.AdminOrderView;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AdminOrderService {

    private final OrderRepository orders;
    private final UserRepository userRepository;

    public AdminOrderService(OrderRepository orders, UserRepository userRepository) {
        this.orders = orders;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminOrderView> listAll() {
        return orders.findAll().stream()
                .sorted(Comparator.comparing(Order::getCreatedAt).reversed())
                .map(AdminOrderView::from)
                .toList();
    }

    /**
     * Liste toutes les commandes avec filtres et pagination.
     * @param pageable pagination
     * @param status filtre par statut
     * @param from date de début
     * @param to date de fin
     * @param userId filtre par utilisateur
     * @param query recherche par email utilisateur ou n° de commande
     */
    @Transactional(readOnly = true)
    public Page<AdminOrderView> listAllWithFilters(
            Pageable pageable,
            OrderStatus status,
            Instant from,
            Instant to,
            Long userId,
            String query) {
        
        Page<Order> ordersPage;
        
        if (status != null && from != null && to != null && userId != null && query != null && !query.isEmpty()) {
            // Tous les filtres
            User user = userRepository.findById(userId).orElse(null);
            if (user != null && user.getEmail().toLowerCase().contains(query.toLowerCase())) {
                ordersPage = orders.findByUserAndStatusAndCreatedAtBetween(pageable, user, status, from, to);
            } else {
                ordersPage = Page.empty(pageable);
            }
        } else if (status != null && from != null && to != null && userId != null) {
            // Filtre par statut, période et utilisateur
            User user = userRepository.findById(userId).orElse(null);
            ordersPage = user != null ? 
                orders.findByUserAndStatusAndCreatedAtBetween(pageable, user, status, from, to) : 
                Page.empty(pageable);
        } else if (status != null && from != null && to != null) {
            // Filtre par statut et période
            ordersPage = orders.findByStatusAndCreatedAtBetween(pageable, status, from, to);
        } else if (status != null && userId != null) {
            // Filtre par statut et utilisateur - pas de méthode directe, utiliser findByUser puis filtrer
            User user = userRepository.findById(userId).orElse(null);
            if (user != null) {
                List<Order> userOrders = orders.findByUserAndStatus(user, status);
                ordersPage = new PageImpl<>(userOrders, pageable, userOrders.size());
            } else {
                ordersPage = Page.empty(pageable);
            }
        } else if (from != null && to != null) {
            // Filtre par période
            ordersPage = orders.findByCreatedAtBetween(pageable, from, to);
        } else if (userId != null) {
            // Filtre par utilisateur
            User user = userRepository.findById(userId).orElse(null);
            ordersPage = user != null ? 
                orders.findByUser(pageable, user) : 
                Page.empty(pageable);
        } else if (status != null) {
            // Filtre par statut
            ordersPage = orders.findByStatus(pageable, status);
        } else if (query != null && !query.isEmpty()) {
            // Recherche par email ou n° de commande
            List<Order> filtered = orders.findAll().stream()
                    .filter(o -> o.getId().toString().contains(query) || 
                            o.getUser().getEmail().toLowerCase().contains(query.toLowerCase()))
                    .collect(Collectors.toList());
            ordersPage = new PageImpl<>(filtered, pageable, filtered.size());
        } else {
            // Aucun filtre
            ordersPage = orders.findAll(pageable);
        }
        
        List<AdminOrderView> orderViews = ordersPage.getContent().stream()
                .map(AdminOrderView::from)
                .collect(Collectors.toList());
        
        return new PageImpl<>(orderViews, pageable, ordersPage.getTotalElements());
    }

    /**
     * Exporte les commandes au format CSV.
     */
    @Transactional(readOnly = true)
    public String exportToCsv(OrderStatus status, Instant from, Instant to, Long userId) {
        List<Order> ordersList;
        
        if (status != null && from != null && to != null && userId != null) {
            User user = userRepository.findById(userId).orElse(null);
            ordersList = user != null ? 
                orders.findByUserAndStatusAndCreatedAtBetween(user, status, from, to) : 
                List.of();
        } else if (status != null && from != null && to != null) {
            ordersList = orders.findByStatusAndCreatedAtBetween(status, from, to);
        } else if (status != null && userId != null) {
            User user = userRepository.findById(userId).orElse(null);
            ordersList = user != null ? 
                orders.findByUserAndStatus(user, status) : 
                List.of();
        } else if (from != null && to != null) {
            ordersList = orders.findByCreatedAtBetween(from, to);
        } else if (userId != null) {
            User user = userRepository.findById(userId).orElse(null);
            ordersList = user != null ? 
                orders.findByUserOrderByCreatedAtDesc(user) : 
                List.of();
        } else if (status != null) {
            ordersList = orders.findByStatus(status);
        } else {
            ordersList = orders.findAll();
        }
        
        StringBuilder csv = new StringBuilder();
        csv.append("ID,User Email,Date,Status,Total,Items Count\n");
        
        for (Order order : ordersList) {
            csv.append(String.format("%d,\"%s\",%s,%s,%s,%d\n",
                    order.getId(),
                    order.getUser().getEmail().replace("\"", "\"\""),
                    order.getCreatedAt(),
                    order.getStatus(),
                    order.getTotal(),
                    order.getItems().size()
            ));
        }
        
        return csv.toString();
    }
}
