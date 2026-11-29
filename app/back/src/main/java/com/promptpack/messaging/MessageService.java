package com.promptpack.messaging;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageRepository messageRepository;

    public MessageView sendMessage(String senderEmail, String recipientEmail, String content) {
        Message message = new Message();
        message.setSenderEmail(senderEmail);
        message.setRecipientEmail(recipientEmail);
        message.setContent(content);
        message.setCreatedAt(LocalDateTime.now());
        message.setRead(false);

        return messageRepository.save(message).toView();
    }

    public List<MessageView> getInbox(String recipientEmail) {
        return messageRepository.findByRecipientEmailOrderByCreatedAtDesc(recipientEmail)
            .stream()
            .map(Message::toView)
            .toList();
    }

    public List<MessageView> getSent(String senderEmail) {
        return messageRepository.findBySenderEmailOrderByCreatedAtDesc(senderEmail)
            .stream()
            .map(Message::toView)
            .toList();
    }

    public MessageView markAsRead(Long messageId, String recipientEmail) {
        Message message = messageRepository.findByIdAndRecipientEmail(messageId, recipientEmail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Message introuvable"));
        message.setRead(true);
        return messageRepository.save(message).toView();
    }

    public void deleteMessage(Long messageId, String recipientEmail) {
        if (!messageRepository.existsByIdAndRecipientEmail(messageId, recipientEmail)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Message introuvable");
        }
        messageRepository.deleteByIdAndRecipientEmail(messageId, recipientEmail);
    }

    public long countUnread(String recipientEmail) {
        return messageRepository.countByRecipientEmailAndIsReadFalse(recipientEmail);
    }

    public boolean hasUnread(String recipientEmail) {
        return countUnread(recipientEmail) > 0;
    }
}
