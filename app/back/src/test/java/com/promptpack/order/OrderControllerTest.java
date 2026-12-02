package com.promptpack.order;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.promptpack.pack.Pack;
import com.promptpack.pack.PackRepository;
import com.promptpack.security.JwtService;
import com.promptpack.user.Role;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class OrderControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    OrderRepository orders;

    @Autowired
    PackRepository packs;

    @Autowired
    JwtService jwt;

    final ObjectMapper om = new ObjectMapper();

    String token(String email) {
        return jwt.generateToken(email, "USER");
    }

    @BeforeEach
    void seedUser() {
        if (users.findByEmail("alice@example.com").isEmpty()) {
            User u = new User();
            u.setEmail("alice@example.com");
            u.setPasswordHash("x");
            u.setRole(Role.USER);
            users.save(u);
        }
        if (users.findByEmail("bob@example.com").isEmpty()) {
            User u = new User();
            u.setEmail("bob@example.com");
            u.setPasswordHash("x");
            u.setRole(Role.USER);
            users.save(u);
        }
    }

    @Test
        void createOrderFromCart() throws Exception {
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token("alice@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "packSlugs", List.of("skill-revue-code", "prompts-expert-sql")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PENDING")))
                .andExpect(jsonPath("$.total", is(15.9)))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].prix").isNumber());
    }

    @Test
        void createOrderWithUnknownPackReturns404() throws Exception {
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token("alice@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("packSlugs", List.of("inconnu")))))
                .andExpect(status().isNotFound());
    }

    @Test
        void payThenListAndDownload() throws Exception {
        MvcResult created = mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token("alice@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("packSlugs", List.of("skill-revue-code")))))
                .andExpect(status().isOk())
                .andReturn();
        long orderId = om.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // paiement fictif
        mvc.perform(post("/api/orders/" + orderId + "/pay").header("Authorization", "Bearer " + token("alice@example.com")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PAID")));

        // double paiement → 409
        mvc.perform(post("/api/orders/" + orderId + "/pay").header("Authorization", "Bearer " + token("alice@example.com")))
                .andExpect(status().isConflict());

        // historique
        mvc.perform(get("/api/orders").header("Authorization", "Bearer " + token("alice@example.com")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].status", is("PAID")));

        // téléchargement OK après achat
        mvc.perform(get("/api/packs/skill-revue-code/download").header("Authorization", "Bearer " + token("alice@example.com")))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition",
                        org.hamcrest.Matchers.containsString("skill-revue-code.md")));
    }

    @Test
        void downloadWithoutPurchaseReturns403() throws Exception {
        mvc.perform(get("/api/packs/skill-revue-code/download").header("Authorization", "Bearer " + token("alice@example.com")))
                .andExpect(status().isForbidden());
    }

    @Test
        void cannotAccessSomeoneElseOrder() throws Exception {
        // alice a une commande PAID (créée directement en BDD)
        User alice = users.findByEmail("alice@example.com").orElseThrow();
        Pack pack = packs.findBySlug("skill-doc-api").orElseThrow();
        Order o = new Order();
        o.setUser(alice);
        o.setStatus(OrderStatus.PAID);
        o.setTotal(pack.getPrix());
        OrderItem it = new OrderItem();
        it.setOrder(o);
        it.setPack(pack);
        it.setPackSlugSnapshot(pack.getSlug());
        it.setPackNameSnapshot(pack.getName());
        it.setPrixSnapshot(pack.getPrix());
        o.getItems().add(it);
        long id = orders.save(o).getId();

        // bob ne voit ni ne peut payer la commande d'alice → 404 (pas de fuite d'existence)
        mvc.perform(get("/api/orders/" + id).header("Authorization", "Bearer " + token("bob@example.com"))).andExpect(status().isNotFound());
        mvc.perform(post("/api/orders/" + id + "/pay").header("Authorization", "Bearer " + token("bob@example.com"))).andExpect(status().isNotFound());
        mvc.perform(get("/api/orders").header("Authorization", "Bearer " + token("bob@example.com"))).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void createOrderWithQuantities() throws Exception {
        // nouvelle forme : items avec quantités, total = Σ prix × quantité (skill-revue-code = 9.90)
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token("alice@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "items", List.of(
                                        Map.of("slug", "skill-revue-code", "quantity", 2),
                                        Map.of("slug", "prompts-expert-sql", "quantity", 1))))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PENDING")))
                .andExpect(jsonPath("$.total", is(25.8)))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].packSlug", is("skill-revue-code")))
                .andExpect(jsonPath("$.items[0].quantity", is(2)))
                .andExpect(jsonPath("$.items[0].prix", is(9.9)))
                .andExpect(jsonPath("$.items[0].subtotal", is(19.8)));
    }

    @Test
    void createOrderMergesDuplicateSlugs() throws Exception {
        // même slug deux fois → une seule ligne, quantités additionnées (2+3=5 × 9.90 = 49.50)
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token("alice@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "items", List.of(
                                        Map.of("slug", "skill-revue-code", "quantity", 2),
                                        Map.of("slug", "skill-revue-code", "quantity", 3))))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total", is(49.5)))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].quantity", is(5)));
    }

    @Test
    void createOrderRejectsInvalidQuantities() throws Exception {
        // quantité 0 → 400 (@Min(1))
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token("alice@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "items", List.of(Map.of("slug", "skill-revue-code", "quantity", 0))))))
                .andExpect(status().isBadRequest());
        // quantité 11 → 400 (@Max(10))
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token("alice@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "items", List.of(Map.of("slug", "skill-revue-code", "quantity", 11))))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createOrderRejectsBothOrNeitherForm() throws Exception {
        // les deux formes → 400
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token("alice@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "packSlugs", List.of("skill-revue-code"),
                                "items", List.of(Map.of("slug", "skill-doc-api", "quantity", 1))))))
                .andExpect(status().isBadRequest());
        // aucune forme → 400
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token("alice@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void oldFormStillWorksWithQuantityOne() throws Exception {
        // ancienne forme : chaque slug = quantité 1
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token("alice@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("packSlugs", List.of("skill-revue-code")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total", is(9.9)))
                .andExpect(jsonPath("$.items[0].quantity", is(1)))
                .andExpect(jsonPath("$.items[0].subtotal", is(9.9)));
    }
}
