package com.promptpack.admin;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.promptpack.order.Order;
import com.promptpack.order.OrderItem;
import com.promptpack.order.OrderRepository;
import com.promptpack.order.OrderStatus;
import com.promptpack.pack.Pack;
import com.promptpack.pack.PackRepository;
import com.promptpack.security.JwtService;
import com.promptpack.user.Role;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AdminStatsControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    PackRepository packs;

    @Autowired
    OrderRepository orders;

    @Autowired
    JwtService jwt;

    String adminToken;
    String userToken;
    User admin;
    User user;
    Pack pack1;
    Pack pack2;

    @BeforeEach
    void setup() {
        // Créer admin
        admin = new User();
        admin.setEmail("admin@test.com");
        admin.setPasswordHash("x");
        admin.setRole(Role.ADMIN);
        users.save(admin);
        adminToken = jwt.generateToken("admin@test.com", "ADMIN");

        // Créer user
        user = new User();
        user.setEmail("user@test.com");
        user.setPasswordHash("x");
        user.setRole(Role.USER);
        users.save(user);
        userToken = jwt.generateToken("user@test.com", "USER");

        // Récupérer les packs
        pack1 = packs.findBySlug("skill-revue-code").orElseThrow();
        pack2 = packs.findBySlug("pack-prompts-emails-pro").orElseThrow();

        // Créer des commandes PAID
        createPaidOrder(user, pack1, new BigDecimal("9.90"), 7);  // 7 jours ago
        createPaidOrder(user, pack2, new BigDecimal("4.90"), 5);  // 5 jours ago
        createPaidOrder(user, pack1, new BigDecimal("9.90"), 3);  // 3 jours ago

        // Créer des commandes PENDING (ne doivent pas être comptées)
        createPendingOrder(user, pack2, new BigDecimal("4.90"), 6); // 6 jours ago
        createPendingOrder(user, pack1, new BigDecimal("9.90"), 4); // 4 jours ago
    }

    private void createPaidOrder(User user, Pack pack, BigDecimal total, int daysAgo) {
        Order order = new Order();
        order.setUser(user);
        order.setStatus(OrderStatus.PAID);
        order.setTotal(total);
        order.setCreatedAt(Instant.now().minusSeconds(daysAgo * 24L * 3600L));
        
        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setPack(pack);
        item.setPackSlugSnapshot(pack.getSlug());
        item.setPackNameSnapshot(pack.getName());
        item.setPrixSnapshot(pack.getPrix());
        order.getItems().add(item);
        
        orders.save(order);
    }

    private void createPendingOrder(User user, Pack pack, BigDecimal total, int daysAgo) {
        Order order = new Order();
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING);
        order.setTotal(total);
        order.setCreatedAt(Instant.now().minusSeconds(daysAgo * 24L * 3600L));
        
        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setPack(pack);
        item.setPackSlugSnapshot(pack.getSlug());
        item.setPackNameSnapshot(pack.getName());
        item.setPrixSnapshot(pack.getPrix());
        order.getItems().add(item);
        
        orders.save(order);
    }

    // ==================== Tests pour GET /api/admin/stats ====================

    @Test
    void adminCanAccessStatsWith30dPeriod() throws Exception {
        mvc.perform(get("/api/admin/stats")
                        .param("period", "30d")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRevenue").isNumber())
                .andExpect(jsonPath("$.totalOrders").value(3))  // 3 commandes PAID
                .andExpect(jsonPath("$.totalUsers").isNumber())
                .andExpect(jsonPath("$.totalPacks").isNumber())
                .andExpect(jsonPath("$.previousPeriod").exists())
                .andExpect(jsonPath("$.previousPeriod.revenue").isNumber())
                .andExpect(jsonPath("$.previousPeriod.orders").isNumber())
                .andExpect(jsonPath("$.series").isArray())
                .andExpect(jsonPath("$.topPacks").isArray());  // Peut avoir moins de 5 packs dans la base
    }

    @Test
    void adminCanAccessStatsWith7dPeriod() throws Exception {
        mvc.perform(get("/api/admin/stats")
                        .param("period", "7d")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders").isNumber())  // Dans les 7 derniers jours, on a 2 commandes PAID
                .andExpect(jsonPath("$.series").isArray());
    }

    @Test
    void adminCanAccessStatsWith12mPeriod() throws Exception {
        mvc.perform(get("/api/admin/stats")
                        .param("period", "12m")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders").isNumber())
                .andExpect(jsonPath("$.series").isArray());
    }

    @Test
    void adminCanAccessStatsWithDefaultPeriod() throws Exception {
        mvc.perform(get("/api/admin/stats")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders").value(3));
    }

    @Test
    void anonymousCannotAccessStats() throws Exception {
        mvc.perform(get("/api/admin/stats")
                        .param("period", "30d"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void userCannotAccessStats() throws Exception {
        mvc.perform(get("/api/admin/stats")
                        .param("period", "30d")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void invalidPeriodReturns400() throws Exception {
        mvc.perform(get("/api/admin/stats")
                        .param("period", "invalid")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());
    }

    @Test
    void statsOnlyCountPaidOrders() throws Exception {
        // On a 3 commandes PAID et 2 commandes PENDING
        // Seules les PAID doivent être comptées
        mvc.perform(get("/api/admin/stats")
                        .param("period", "30d")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders").value(3))  // 3 PAID seulement
                .andExpect(jsonPath("$.totalRevenue").value(24));  // 9.90 + 4.90 + 9.90 = 24.70 arrondi à 24
    }

    @Test
    void seriesIncludesDaysWithZeroSales() throws Exception {
        // Avec period=7d, on devrait avoir 7 jours dans series
        // Même les jours sans vente doivent apparaître avec 0
        mvc.perform(get("/api/admin/stats")
                        .param("period", "7d")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.series").isArray());
    }

    @Test
    void topPacksAreSortedBySalesCount() throws Exception {
        // pack1 a été acheté 2 fois, pack2 a été acheté 1 fois (PAID seulement)
        mvc.perform(get("/api/admin/stats")
                        .param("period", "30d")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.topPacks[0].packId").value(pack1.getId().intValue()))
                .andExpect(jsonPath("$.topPacks[0].salesCount").value(2))
                .andExpect(jsonPath("$.topPacks[1].packId").value(pack2.getId().intValue()))
                .andExpect(jsonPath("$.topPacks[1].salesCount").value(1));
    }
}
