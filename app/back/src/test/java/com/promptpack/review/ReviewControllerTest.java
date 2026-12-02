package com.promptpack.review;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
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
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ReviewControllerTest {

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

    final ObjectMapper om = new ObjectMapper();

    String token(String email, String role) {
        return jwt.generateToken(email, role);
    }

    User alice;
    User bob;
    Pack skillPack;

    @BeforeEach
    void setup() {
        // Créer les utilisateurs
        alice = new User();
        alice.setEmail("alice@example.com");
        alice.setPasswordHash("x");
        alice.setRole(Role.USER);
        users.save(alice);

        bob = new User();
        bob.setEmail("bob@example.com");
        bob.setPasswordHash("x");
        bob.setRole(Role.USER);
        users.save(bob);

        // Récupérer un pack existant (skill-revue-code)
        skillPack = packs.findBySlug("skill-revue-code").orElseThrow();

        // Créer une commande PAID pour alice avec ce pack
        Order order = new Order();
        order.setUser(alice);
        order.setStatus(OrderStatus.PAID);
        order.setTotal(skillPack.getPrix());
        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setPack(skillPack);
        item.setPackSlugSnapshot(skillPack.getSlug());
        item.setPackNameSnapshot(skillPack.getName());
        item.setPrixSnapshot(skillPack.getPrix());
        order.getItems().add(item);
        orders.save(order);
    }

    @Test
    void createReviewWithoutAuthReturns401() throws Exception {
        mvc.perform(post("/api/packs/skill-revue-code/reviews")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 5, "comment", "Super pack!"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createReviewWithoutPurchaseReturns403() throws Exception {
        // bob n'a pas acheté le pack
        mvc.perform(post("/api/packs/skill-revue-code/reviews")
                        .header("Authorization", "Bearer " + token("bob@example.com", "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 5, "comment", "Super pack!"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void createReviewWithPurchaseReturns200() throws Exception {
        // alice a acheté le pack
        mvc.perform(post("/api/packs/skill-revue-code/reviews")
                        .header("Authorization", "Bearer " + token("alice@example.com", "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 5, "comment", "Super pack!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating", is(5)))
                .andExpect(jsonPath("$.comment", is("Super pack!")))
                .andExpect(jsonPath("$.authorName", is("alice")))
                .andExpect(jsonPath("$.authorId").isNumber());
    }

    @Test
    void createReviewWithInvalidRatingReturns400() throws Exception {
        mvc.perform(post("/api/packs/skill-revue-code/reviews")
                        .header("Authorization", "Bearer " + token("alice@example.com", "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 0, "comment", "Test"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createReviewWithRatingAbove5Returns400() throws Exception {
        mvc.perform(post("/api/packs/skill-revue-code/reviews")
                        .header("Authorization", "Bearer " + token("alice@example.com", "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 6, "comment", "Test"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createDuplicateReviewReturns409() throws Exception {
        // alice a déjà noté le pack
        mvc.perform(post("/api/packs/skill-revue-code/reviews")
                        .header("Authorization", "Bearer " + token("alice@example.com", "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 5, "comment", "Premier avis"))))
                .andExpect(status().isOk());

        // Deuxième tentative
        mvc.perform(post("/api/packs/skill-revue-code/reviews")
                        .header("Authorization", "Bearer " + token("alice@example.com", "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 4, "comment", "Deuxième avis"))))
                .andExpect(status().isConflict());
    }

    @Test
    void listReviewsReturnsEmptyForNewPack() throws Exception {
        mvc.perform(get("/api/packs/agent-veille-techno/reviews"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)))
                .andExpect(jsonPath("$.totalElements", is(0)));
    }

    @Test
    void listReviewsReturnsReviews() throws Exception {
        // Créer un avis pour alice
        mvc.perform(post("/api/packs/skill-revue-code/reviews")
                        .header("Authorization", "Bearer " + token("alice@example.com", "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 5, "comment", "Super pack!"))))
                .andExpect(status().isOk());

        // Lister les avis
        mvc.perform(get("/api/packs/skill-revue-code/reviews"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].rating", is(5)))
                .andExpect(jsonPath("$.content[0].comment", is("Super pack!")))
                .andExpect(jsonPath("$.content[0].authorName", is("alice")))
                .andExpect(jsonPath("$.content[0].authorId").isNumber());
    }

    @Test
    void createReviewWithUnknownPackReturns404() throws Exception {
        mvc.perform(post("/api/packs/unknown-pack/reviews")
                        .header("Authorization", "Bearer " + token("alice@example.com", "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 5, "comment", "Test"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void createReviewWithNullRatingReturns400() throws Exception {
        mvc.perform(post("/api/packs/skill-revue-code/reviews")
                        .header("Authorization", "Bearer " + token("alice@example.com", "USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("comment", "Test"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void listReviewsForUnknownPackReturns404() throws Exception {
        mvc.perform(get("/api/packs/unknown-pack/reviews"))
                .andExpect(status().isNotFound());
    }
}
