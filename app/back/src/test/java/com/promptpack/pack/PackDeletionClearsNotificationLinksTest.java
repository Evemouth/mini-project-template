package com.promptpack.pack;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.promptpack.notification.Notification;
import com.promptpack.notification.NotificationRepository;
import com.promptpack.security.JwtService;
import com.promptpack.user.Role;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

/**
 * H2 uniquement : quand un pack est supprimé, les notifications qui pointaient
 * vers /packs/<slug> perdent leur actionUrl (plus de lien cassé / 404) mais sont
 * conservées, donc le compteur de non lues reste juste.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PackDeletionClearsNotificationLinksTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    PackRepository packs;

    @Autowired
    NotificationRepository notifications;

    @Autowired
    JwtService jwt;

    @PersistenceContext
    EntityManager em;

    String adminToken;
    User recipient;
    Pack pack;

    @BeforeEach
    void setup() {
        User admin = new User();
        admin.setEmail("admin-del-notif@test.com");
        admin.setPasswordHash("x");
        admin.setRole(Role.ADMIN);
        users.save(admin);
        adminToken = jwt.generateToken("admin-del-notif@test.com", "ADMIN");

        recipient = new User();
        recipient.setEmail("notified@test.com");
        recipient.setPasswordHash("x");
        recipient.setRole(Role.USER);
        users.save(recipient);

        pack = new Pack();
        pack.setName("Pack test notif");
        pack.setSlug("zz-test-notif-pack");
        pack.setDescription("desc");
        pack.setPrix(new BigDecimal("9.90"));
        pack.setTags("test");
        pack.setContentPath("packs/zz-test-notif-pack.zip");
        packs.save(pack);
    }

    @Test
    void deletingPackClearsActionUrlButKeepsNotificationAndUnreadCount() throws Exception {
        Notification n = Notification.builder()
                .title("Réponse à votre avis")
                .message("msg")
                .type(Notification.NotificationType.REVIEW_REPLY)
                .recipient(recipient)
                .relatedEntity("review-1")
                .relatedEntityId(1L)
                .actionUrl("/packs/" + pack.getSlug())
                .isRead(false)
                .createdAt(LocalDateTime.now())
                .build();
        notifications.save(n);

        long unreadBefore = notifications.countByRecipientAndIsReadFalse(recipient);

        mvc.perform(delete("/api/admin/packs/" + pack.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        em.flush();
        em.clear();
        Notification after = notifications.findById(n.getId()).orElseThrow();
        assertNotNull(after, "la notification doit être conservée");
        assertNull(after.getActionUrl(), "l'actionUrl vers le pack supprimé doit être nettoyée");
        assertEquals(unreadBefore, notifications.countByRecipientAndIsReadFalse(recipient),
                "le compteur de non lues ne doit pas changer");
    }
}
