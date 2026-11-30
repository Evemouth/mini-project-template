package com.promptpack.admin;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.promptpack.order.Order;
import com.promptpack.order.OrderItem;
import com.promptpack.order.OrderRepository;
import com.promptpack.order.OrderStatus;
import com.promptpack.pack.Pack;
import com.promptpack.pack.PackRepository;
import com.promptpack.review.Review;
import com.promptpack.review.ReviewRepository;
import com.promptpack.security.JwtService;
import com.promptpack.user.Role;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import java.math.BigDecimal;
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
class AdminControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    PackRepository packs;

    @Autowired
    OrderRepository orders;

    @Autowired
    ReviewRepository reviews;

    @Autowired
    JwtService jwt;

    String adminToken;
    String userToken;
    Pack pack;

    @BeforeEach
    void setup() {
        User admin = new User();
        admin.setEmail("admin@test.com");
        admin.setPasswordHash("x");
        admin.setRole(Role.ADMIN);
        users.save(admin);
        adminToken = jwt.generateToken("admin@test.com", "ADMIN");

        User user = new User();
        user.setEmail("user@test.com");
        user.setPasswordHash("x");
        user.setRole(Role.USER);
        users.save(user);
        userToken = jwt.generateToken("user@test.com", "USER");

        pack = packs.findBySlug("skill-revue-code").orElseThrow();

        // Créer une commande PAID pour le user
        Order order = new Order();
        order.setUser(user);
        order.setStatus(OrderStatus.PAID);
        order.setTotal(new BigDecimal("9.90"));
        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setPack(pack);
        item.setPackSlugSnapshot(pack.getSlug());
        item.setPackNameSnapshot(pack.getName());
        item.setPrixSnapshot(pack.getPrix());
        order.getItems().add(item);
        orders.save(order);

        // Créer un avis
        Review review = new Review();
        review.setUser(user);
        review.setPack(pack);
        review.setRating(4);
        review.setComment("Super pack !");
        reviews.save(review);
    }

    // --- Orders admin ---

    @Test
    void adminCanListAllOrders() throws Exception {
        mvc.perform(get("/api/admin/orders")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].userEmail").value("user@test.com"))
                .andExpect(jsonPath("$[0].status").value("PAID"))
                .andExpect(jsonPath("$[0].items[0].packSlug").value("skill-revue-code"));
    }

    @Test
    void userCannotAccessAdminOrders() throws Exception {
        mvc.perform(get("/api/admin/orders")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void anonymousCannotAccessAdminOrders() throws Exception {
        mvc.perform(get("/api/admin/orders"))
                .andExpect(status().isUnauthorized());
    }

    // --- Reviews admin ---

    @Test
    void adminCanListAllReviews() throws Exception {
        mvc.perform(get("/api/admin/reviews")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].userEmail").value("user@test.com"))
                .andExpect(jsonPath("$[0].packSlug").value("skill-revue-code"))
                .andExpect(jsonPath("$[0].rating").value(4))
                .andExpect(jsonPath("$[0].comment").value("Super pack !"));
    }

    @Test
    void adminCanDeleteAnyReview() throws Exception {
        Long reviewId = reviews.findAll().get(0).getId();
        mvc.perform(delete("/api/admin/reviews/" + reviewId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        // Vérifier que l'avis est supprimé
        mvc.perform(get("/api/admin/reviews")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void userCannotAccessAdminReviews() throws Exception {
        mvc.perform(get("/api/admin/reviews")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminDeleteNonExistentReviewReturns404() throws Exception {
        mvc.perform(delete("/api/admin/reviews/99999")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }
}
