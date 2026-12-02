package com.promptpack.review;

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
import java.math.BigDecimal;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/**
 * Une réponse à un avis (ReviewComment) n'est PAS un avis (Review) :
 * elle ne compte pas dans la note moyenne / le nombre d'avis, et elle
 * n'empêche pas son auteur de publier son propre avis.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ReplyIsNotReviewTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    PackRepository packs;

    @Autowired
    ReviewRepository reviews;

    @Autowired
    OrderRepository orders;

    @Autowired
    JwtService jwt;

    final ObjectMapper om = new ObjectMapper();

    User alice;
    User bob;
    Pack pack;
    String aliceToken;
    String bobToken;

    @BeforeEach
    void seed() {
        alice = saveUser("alice2@test.com");
        bob = saveUser("bob2@test.com");
        pack = packs.findBySlug("skill-revue-code").orElseThrow();
        payFor(alice, pack);
        payFor(bob, pack);
        aliceToken = jwt.generateToken(alice.getEmail(), "USER");
        bobToken = jwt.generateToken(bob.getEmail(), "USER");
    }

    private User saveUser(String email) {
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash("x");
        u.setRole(Role.USER);
        return users.save(u);
    }

    private void payFor(User u, Pack p) {
        Order o = new Order();
        o.setUser(u);
        o.setStatus(OrderStatus.PAID);
        o.setTotal(p.getPrix());
        OrderItem it = new OrderItem();
        it.setOrder(o);
        it.setPack(p);
        it.setPackSlugSnapshot(p.getSlug());
        it.setPackNameSnapshot(p.getName());
        it.setPrixSnapshot(p.getPrix());
        it.setQuantity(1);
        o.getItems().add(it);
        orders.save(o);
    }

    @Test
    void replyDoesNotCountAsReviewAndDoesNotBlockOwnReview() throws Exception {
        // alice publie un avis (4★)
        String created = mvc.perform(post("/api/packs/" + pack.getSlug() + "/reviews")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 4, "comment", "bien"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        long reviewId = om.readTree(created).get("id").asLong();

        // bob répond à l'avis d'alice : la réponse n'expose pas son email
        mvc.perform(post("/api/packs/" + pack.getSlug() + "/reviews/" + reviewId + "/comments")
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("content", "merci pour ce retour"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authorName", is("bob2")))
                .andExpect(jsonPath("$.authorId", is(bob.getId().intValue())))
                .andExpect(jsonPath("$.userEmail").doesNotExist());

        // la note moyenne et le nombre d'avis ne bougent pas
        mvc.perform(get("/api/packs/" + pack.getSlug()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reviewCount", is(1)))
                .andExpect(jsonPath("$.averageRating", is(4.0)));

        // bob peut quand même publier son PROPRE avis (pas de 409)
        mvc.perform(post("/api/packs/" + pack.getSlug() + "/reviews")
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("rating", 5, "comment", "mon avis"))))
                .andExpect(status().isOk());

        // maintenant 2 avis, moyenne (4+5)/2 = 4.5
        mvc.perform(get("/api/packs/" + pack.getSlug()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reviewCount", is(2)))
                .andExpect(jsonPath("$.averageRating", is(4.5)));

        // la liste des avis ne contient que les vrais avis (2), pas la réponse
        mvc.perform(get("/api/packs/" + pack.getSlug() + "/reviews/all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()", is(2)));
    }
}
