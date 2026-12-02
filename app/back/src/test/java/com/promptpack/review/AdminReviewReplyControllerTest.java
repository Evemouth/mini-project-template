package com.promptpack.review;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.promptpack.notification.Notification;
import com.promptpack.notification.NotificationRepository;
import com.promptpack.pack.Pack;
import com.promptpack.pack.PackRepository;
import com.promptpack.security.JwtService;
import com.promptpack.user.Role;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import java.time.Instant;
import java.util.List;
import org.hamcrest.Matchers;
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
class AdminReviewReplyControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    PackRepository packs;

    @Autowired
    ReviewRepository reviews;

    @Autowired
    NotificationRepository notifications;

    @Autowired
    JwtService jwt;

    String adminToken;
    String userToken;
    User author;
    Pack pack;
    Review review;

    @BeforeEach
    void setup() {
        User admin = new User();
        admin.setEmail("admin-reply@test.com");
        admin.setPasswordHash("x");
        admin.setRole(Role.ADMIN);
        users.save(admin);
        adminToken = jwt.generateToken("admin-reply@test.com", "ADMIN");

        author = new User();
        author.setEmail("author@test.com");
        author.setPasswordHash("x");
        author.setRole(Role.USER);
        users.save(author);
        userToken = jwt.generateToken("author@test.com", "USER");

        pack = packs.findBySlug("skill-revue-code").orElseThrow();

        review = new Review();
        review.setUser(author);
        review.setPack(pack);
        review.setRating(4);
        review.setComment("Super pack !");
        reviews.save(review);
    }

    private String json(String reply) {
        return "{\"reply\":\"" + reply.replace("\\", "\\\\").replace("\"", "\\\"") + "\"}";
    }

    private Review newReview(int rating, String comment, Instant createdAt) {
        Review r = new Review();
        r.setUser(author);
        r.setPack(pack);
        r.setRating(rating);
        r.setComment(comment);
        r.setCreatedAt(createdAt);
        return reviews.save(r);
    }

    // --- Sécurité ---

    @Test
    void anonymousCannotListReviews() throws Exception {
        mvc.perform(get("/api/admin/reviews"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void anonymousCannotReply() throws Exception {
        mvc.perform(put("/api/admin/reviews/" + review.getId() + "/reply")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Merci")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void userCannotReply() throws Exception {
        mvc.perform(put("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Merci")))
                .andExpect(status().isForbidden());
    }

    // --- Réponse admin ---

    @Test
    void adminCanReplyAndAuthorIsNotified() throws Exception {
        mvc.perform(put("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Merci pour votre avis !")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(review.getId()))
                .andExpect(jsonPath("$.adminReply").value("Merci pour votre avis !"))
                .andExpect(jsonPath("$.adminReplyAt").exists())
                .andExpect(jsonPath("$.repliedAt").exists())
                .andExpect(jsonPath("$.userId").value(author.getId()))
                .andExpect(jsonPath("$.userEmail").value("author@test.com"))
                .andExpect(jsonPath("$.packId").value(pack.getId()))
                .andExpect(jsonPath("$.packSlug").value("skill-revue-code"));

        List<Notification> notifs = notifications.findByRecipientAndTypeOrderByCreatedAtDesc(
                author, Notification.NotificationType.REVIEW_REPLY);
        assertEquals(1, notifs.size());
        assertEquals(review.getId(), notifs.get(0).getRelatedEntityId());
    }

    @Test
    void postAliasAlsoWorks() throws Exception {
        mvc.perform(post("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Réponse via POST")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.adminReply").value("Réponse via POST"));
    }

    @Test
    void blankReplyReturns400() throws Exception {
        mvc.perform(put("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("   ")))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void tooLongReplyReturns400() throws Exception {
        mvc.perform(put("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("a".repeat(1001))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void replyToUnknownReviewReturns404() throws Exception {
        mvc.perform(put("/api/admin/reviews/999999/reply")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("x")))
                .andExpect(status().isNotFound());
    }

    @Test
    void adminCanUpdateReplyWithoutDuplicateNotification() throws Exception {
        mvc.perform(put("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("v1")))
                .andExpect(status().isOk());
        mvc.perform(put("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("v2")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.adminReply").value("v2"));

        List<Notification> notifs = notifications.findByRecipientAndTypeOrderByCreatedAtDesc(
                author, Notification.NotificationType.REVIEW_REPLY);
        assertEquals(1, notifs.size());
    }

    @Test
    void adminCanDeleteReply() throws Exception {
        mvc.perform(put("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("v1")))
                .andExpect(status().isOk());
        mvc.perform(delete("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/admin/reviews")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].adminReply").value(Matchers.nullValue()))
                .andExpect(jsonPath("$[0].adminReplyAt").value(Matchers.nullValue()));
    }

    @Test
    void deleteReplyOnUnknownReviewReturns404() throws Exception {
        mvc.perform(delete("/api/admin/reviews/999999/reply")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }

    // --- Filtres ---

    @Test
    void unansweredFilter() throws Exception {
        mvc.perform(put("/api/admin/reviews/" + review.getId() + "/reply")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Réponse")))
                .andExpect(status().isOk());
        Review r2 = newReview(2, "Bof", Instant.now());

        mvc.perform(get("/api/admin/reviews").param("unanswered", "true")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(r2.getId()));
        mvc.perform(get("/api/admin/reviews").param("unanswered", "false")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(review.getId()));
    }

    @Test
    void maxRatingFilter() throws Exception {
        newReview(2, "Bof", Instant.now());
        mvc.perform(get("/api/admin/reviews").param("maxRating", "3")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].rating").value(2));
        mvc.perform(get("/api/admin/reviews")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void packIdFilter() throws Exception {
        mvc.perform(get("/api/admin/reviews").param("packId", String.valueOf(pack.getId()))
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/admin/reviews").param("packId", "999999")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    // --- Tri et pagination ---

    @Test
    void paginationAndDefaultSortByDateDesc() throws Exception {
        Instant base = Instant.now().minusSeconds(3600);
        newReview(5, "c1", base.plusSeconds(1));
        newReview(5, "c2", base.plusSeconds(2));
        newReview(5, "c3", base.plusSeconds(3));
        newReview(5, "c4", base.plusSeconds(4));
        review.setCreatedAt(base);
        reviews.save(review);
        // 5 avis au total, le plus récent est "c4"

        mvc.perform(get("/api/admin/reviews").param("size", "2").param("page", "0")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Total-Count", "5"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].comment").value("c4"))
                .andExpect(jsonPath("$[1].comment").value("c3"));

        mvc.perform(get("/api/admin/reviews").param("size", "2").param("page", "2")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Total-Count", "5"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].comment").value("Super pack !"));
    }

    @Test
    void sortByRatingAsc() throws Exception {
        newReview(1, "Mauvais", Instant.now());
        mvc.perform(get("/api/admin/reviews").param("sort", "rating,asc")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].rating").value(1))
                .andExpect(jsonPath("$[1].rating").value(4));
    }
}
