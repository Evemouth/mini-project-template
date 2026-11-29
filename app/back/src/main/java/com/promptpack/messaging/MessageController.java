package com.promptpack.messaging;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
public class MessageController {

    private final MessageService messageService;

    @PostMapping
    public MessageView sendMessage(
            @AuthenticationPrincipal String senderEmail,
            @Valid @RequestBody MessageRequest request) {
        return messageService.sendMessage(senderEmail, request.getRecipientEmail(), request.getContent());
    }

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
