package com.promptpack.order;

import com.promptpack.order.dto.CreateOrderRequest;
import com.promptpack.order.dto.OrderView;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public OrderView create(@AuthenticationPrincipal String email,
                            @Valid @RequestBody CreateOrderRequest request) {
        return orderService.create(email, request);
    }

    @PostMapping("/{id}/pay")
    public OrderView pay(@AuthenticationPrincipal String email, @PathVariable Long id) {
        return orderService.pay(email, id);
    }

    @GetMapping
    public List<OrderView> list(@AuthenticationPrincipal String email) {
        return orderService.list(email);
    }

    @GetMapping("/{id}")
    public OrderView get(@AuthenticationPrincipal String email, @PathVariable Long id) {
        return orderService.get(email, id);
    }

    /**
     * Verifie si l'utilisateur a achete un pack specifique.
     */
    @GetMapping("/has-purchased")
    public boolean hasPurchased(@AuthenticationPrincipal String email, 
                               @RequestParam String slug) {
        return orderService.hasPurchased(email, slug);
    }
}
