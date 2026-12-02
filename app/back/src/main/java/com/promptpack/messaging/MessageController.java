package com.promptpack.messaging;

import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Messagerie privée entre clients. Aucune route admin ne lit ces données :
 * chaque utilisateur ne voit que ses propres messages (email du JWT).
 */
@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
public class MessageController {

    private final MessageService messageService;

    /** Envoi : { recipientUserId, content } (préféré) ou { recipientEmail, content } (migration, déprécié). */
    @PostMapping
    public MessageView sendMessage(
            @AuthenticationPrincipal String senderEmail,
            @Valid @RequestBody MessageRequest request) {
        return messageService.sendMessage(senderEmail, request);
    }

    /** Liste des conversations de l'utilisateur connecté (autre participant en id + nom affiché). */
    @GetMapping("/conversations")
    public List<ConversationView> conversations(@AuthenticationPrincipal String email) {
        return messageService.conversations(email);
    }

    /** Fil complet avec un utilisateur, ordre chronologique, marque les reçus comme lus. */
    @GetMapping("/conversations/{userId}")
    public List<MessageThreadView> thread(@AuthenticationPrincipal String email, @PathVariable Long userId) {
        return messageService.thread(email, userId);
    }

    /** Bloquer un utilisateur : aucun des deux ne peut plus écrire à l'autre. */
    @PostMapping("/block/{userId}")
    public void block(@AuthenticationPrincipal String email, @PathVariable Long userId) {
        messageService.block(email, userId);
    }

    @DeleteMapping("/block/{userId}")
    public void unblock(@AuthenticationPrincipal String email, @PathVariable Long userId) {
        messageService.unblock(email, userId);
    }

    // ---------- endpoints historiques (compatibilité front actuel) ----------

    @GetMapping("/inbox")
    public List<MessageView> getInbox(@AuthenticationPrincipal String email) {
        return messageService.getInbox(email);
    }

    @GetMapping("/sent")
    public List<MessageView> getSent(@AuthenticationPrincipal String email) {
        return messageService.getSent(email);
    }

    @PutMapping("/{id}/read")
    public MessageView markAsRead(
            @PathVariable Long id,
            @AuthenticationPrincipal String email) {
        return messageService.markAsRead(id, email);
    }

    @DeleteMapping("/{id}")
    public void deleteMessage(
            @PathVariable Long id,
            @AuthenticationPrincipal String email) {
        messageService.deleteMessage(id, email);
    }

    @GetMapping("/unread/count")
    public long getUnreadCount(@AuthenticationPrincipal String email) {
        return messageService.countUnread(email);
    }

    @GetMapping("/unread/has")
    public boolean hasUnread(@AuthenticationPrincipal String email) {
        return messageService.hasUnread(email);
    }
}
