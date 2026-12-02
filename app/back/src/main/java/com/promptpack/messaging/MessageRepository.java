package com.promptpack.messaging;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MessageRepository extends JpaRepository<Message, Long> {
    List<Message> findByRecipientEmailOrderByCreatedAtDesc(String recipientEmail);
    List<Message> findBySenderEmailOrderByCreatedAtDesc(String senderEmail);
    List<Message> findByRecipientEmailAndIsReadFalse(String recipientEmail);
    Optional<Message> findByIdAndRecipientEmail(Long id, String recipientEmail);

    /** tous les messages impliquant cet email, ordre chronologique */
    @Query("""
        SELECT m FROM Message m
        WHERE m.senderEmail = :email OR m.recipientEmail = :email
        ORDER BY m.createdAt ASC
        """)
    List<Message> findAllInvolving(@Param("email") String email);

    /** fil complet entre deux emails, ordre chronologique */
    @Query("""
        SELECT m FROM Message m
        WHERE (m.senderEmail = :a AND m.recipientEmail = :b)
           OR (m.senderEmail = :b AND m.recipientEmail = :a)
        ORDER BY m.createdAt ASC
        """)
    List<Message> findThread(@Param("a") String a, @Param("b") String b);
}
