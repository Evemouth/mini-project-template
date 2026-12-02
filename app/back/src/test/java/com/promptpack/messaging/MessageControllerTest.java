package com.promptpack.messaging;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.promptpack.pack.Pack;
import com.promptpack.pack.PackRepository;
import com.promptpack.review.Review;
import com.promptpack.review.ReviewRepository;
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
class MessageControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    PackRepository packs;

    @Autowired
    ReviewRepository reviews;

    @Autowired
    JwtService jwt;

    final ObjectMapper om = new ObjectMapper();

    User alice;
    User bob;
    User carol;
    String aliceToken;
    String bobToken;
    String carolToken;
    String adminToken;

    @BeforeEach
    void seed() {
        alice = saveUser("alice@test.com", Role.USER);
        bob = saveUser("bob@test.com", Role.USER);
        carol = saveUser("carol@test.com", Role.USER);
        saveUser("admin-msg@test.com", Role.ADMIN);
        aliceToken = jwt.generateToken("alice@test.com", "USER");
        bobToken = jwt.generateToken("bob@test.com", "USER");
        carolToken = jwt.generateToken("carol@test.com", "USER");
        adminToken = jwt.generateToken("admin-msg@test.com", "ADMIN");
    }

    private User saveUser(String email, Role role) {
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash("x");
        u.setRole(role);
        return users.save(u);
    }

    private String auth(String token) {
        return "Bearer " + token;
    }

    private void send(String token, Object body) throws Exception {
        mvc.perform(post("/api/messages").header("Authorization", auth(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(body)))
                .andExpect(status().isOk());
    }

    @Test
    void sendByUserId() throws Exception {
        mvc.perform(post("/api/messages").header("Authorization", auth(aliceToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "recipientUserId", bob.getId(), "content", "Salut Bob !"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", is("Salut Bob !")));
    }

    @Test
    void legacyEmailFormRejected() throws Exception {
        // depuis M3, seule la forme { recipientUserId } est acceptée
        mvc.perform(post("/api/messages").header("Authorization", auth(aliceToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "recipientEmail", "bob@test.com", "content", "Hello"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void selfMessageRejected() throws Exception {
        mvc.perform(post("/api/messages").header("Authorization", auth(aliceToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "recipientUserId", alice.getId(), "content", "note perso"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void unknownRecipientReturns404() throws Exception {
        mvc.perform(post("/api/messages").header("Authorization", auth(aliceToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "recipientUserId", 999999L, "content", "hello"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void conversationsListAndUnreadCount() throws Exception {
        send(aliceToken, Map.of("recipientUserId", bob.getId(), "content", "msg1"));
        send(aliceToken, Map.of("recipientUserId", bob.getId(), "content", "msg2"));
        send(bobToken, Map.of("recipientUserId", alice.getId(), "content", "reponse"));

        // bob a 1 conversation avec alice, 2 non lus, tri par dernier message
        mvc.perform(get("/api/messages/conversations").header("Authorization", auth(bobToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].otherUserId", is(alice.getId().intValue())))
                .andExpect(jsonPath("$[0].otherUserName", is("alice")))
                .andExpect(jsonPath("$[0].unreadCount", is(2)))
                .andExpect(jsonPath("$[0].lastMessagePreview", is("reponse")))
                .andExpect(jsonPath("$[0].blocked", is(false)));
        // aucun email exposé dans la réponse
        mvc.perform(get("/api/messages/conversations").header("Authorization", auth(bobToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].otherUserEmail").doesNotExist());
    }

    @Test
    void threadIsChronologicalAndMarksAsRead() throws Exception {
        send(aliceToken, Map.of("recipientUserId", bob.getId(), "content", "msg1"));
        send(bobToken, Map.of("recipientUserId", alice.getId(), "content", "msg2"));
        send(aliceToken, Map.of("recipientUserId", bob.getId(), "content", "msg3"));

        mvc.perform(get("/api/messages/conversations/" + alice.getId()).header("Authorization", auth(bobToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].content", is("msg1")))
                .andExpect(jsonPath("$[0].fromMe", is(false)))
                .andExpect(jsonPath("$[1].fromMe", is(true)))
                .andExpect(jsonPath("$[2].content", is("msg3")))
                .andExpect(jsonPath("$[0].senderName", is("alice")));

        // après lecture du fil, plus aucun non lu
        mvc.perform(get("/api/messages/unread/count").header("Authorization", auth(bobToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", is(0)));
    }

    @Test
    void usersOnlySeeTheirOwnThreads() throws Exception {
        send(aliceToken, Map.of("recipientUserId", bob.getId(), "content", "privé alice-bob"));
        // carol n'a aucun échange avec alice : fil vide
        mvc.perform(get("/api/messages/conversations/" + alice.getId()).header("Authorization", auth(carolToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
        // la boîte de réception de carol est vide aussi
        mvc.perform(get("/api/messages/inbox").header("Authorization", auth(carolToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void blockingWorksBothDirections() throws Exception {
        send(aliceToken, Map.of("recipientUserId", bob.getId(), "content", "avant blocage"));
        mvc.perform(post("/api/messages/block/" + bob.getId()).header("Authorization", auth(aliceToken)))
                .andExpect(status().isOk());

        // alice -> bob refusé
        mvc.perform(post("/api/messages").header("Authorization", auth(aliceToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("recipientUserId", bob.getId(), "content", "x"))))
                .andExpect(status().isForbidden());
        // bob -> alice refusé aussi
        mvc.perform(post("/api/messages").header("Authorization", auth(bobToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("recipientUserId", alice.getId(), "content", "x"))))
                .andExpect(status().isForbidden());

        // la conversation indique le blocage
        mvc.perform(get("/api/messages/conversations").header("Authorization", auth(aliceToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].blocked", is(true)));

        // déblocage -> l'envoi remarche
        mvc.perform(delete("/api/messages/block/" + bob.getId()).header("Authorization", auth(aliceToken)))
                .andExpect(status().isOk());
        send(aliceToken, Map.of("recipientUserId", bob.getId(), "content", "après déblocage"));
    }

    @Test
    void rateLimitReturns429() throws Exception {
        User dave = saveUser("dave@test.com", Role.USER);
        String daveToken = jwt.generateToken("dave@test.com", "USER");
        for (int i = 0; i < 20; i++) {
            send(daveToken, Map.of("recipientUserId", bob.getId(), "content", "msg " + i));
        }
        mvc.perform(post("/api/messages").header("Authorization", auth(daveToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of("recipientUserId", bob.getId(), "content", "trop"))))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void adminHasNoAccessToMessagesContent() throws Exception {
        send(aliceToken, Map.of("recipientUserId", bob.getId(), "content", "secret alice-bob"));

        // aucune route admin ne liste/lit les messages
        mvc.perform(get("/api/admin/messages").header("Authorization", auth(adminToken)))
                .andExpect(status().isNotFound());

        // l'admin ne voit que ses propres conversations (ici aucune avec alice)
        mvc.perform(get("/api/messages/conversations/" + alice.getId()).header("Authorization", auth(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/messages/inbox").header("Authorization", auth(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void publicReviewExposesAuthorIdAndName() throws Exception {
        Pack pack = packs.findBySlug("skill-revue-code").orElseThrow();
        Review r = new Review();
        r.setPack(pack);
        r.setUser(alice);
        r.setRating(4);
        r.setComment("très utile");
        reviews.save(r);

        mvc.perform(get("/api/packs/skill-revue-code/reviews/all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].authorId", is(alice.getId().intValue())))
                .andExpect(jsonPath("$[0].authorName", is("alice")))
                // aucun email exposé dans la vue publique
                .andExpect(jsonPath("$[0].userEmail").doesNotExist());
    }
}
