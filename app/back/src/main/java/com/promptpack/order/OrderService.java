package com.promptpack.order;

import com.promptpack.order.dto.CreateOrderRequest;
import com.promptpack.order.dto.OrderView;
import com.promptpack.pack.Pack;
import com.promptpack.pack.PackRepository;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import java.math.BigDecimal;
import java.util.List;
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
        List<String> slugs = request.packSlugs().stream().distinct().toList();
        if (slugs.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Panier vide");
        }
        Order order = new Order();
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING);
        BigDecimal total = BigDecimal.ZERO;
        for (String slug : slugs) {
            Pack pack = packs.findBySlug(slug)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "Pack introuvable : " + slug));
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setPack(pack);
            item.setPackSlugSnapshot(pack.getSlug());
            item.setPackNameSnapshot(pack.getName());
            item.setPrixSnapshot(pack.getPrix());
            order.getItems().add(item);
            total = total.add(pack.getPrix());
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
}
