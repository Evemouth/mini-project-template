package com.promptpack.messaging;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MessageRepository extends JpaRepository<Message, Long> {
    List<Message> findByRecipientEmailOrderByCreatedAtDesc(String recipientEmail);
    List<Message> findBySenderEmailOrderByCreatedAtDesc(String senderEmail);
    List<Message> findByRecipientEmailAndIsReadFalse(String recipientEmail);
    Optional<Message> findByIdAndRecipientEmail(Long id, String recipientEmail);
    void deleteByIdAndRecipientEmail(Long id, String recipientEmail);
}
