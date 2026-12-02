package com.promptpack.messaging;

import com.promptpack.review.dto.ReviewView;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.Comparator;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class MessageService {

    /** limite de débit simple en mémoire : 20 messages / minute / utilisateur */
    private static final int RATE_LIMIT = 20;
    private static final long RATE_WINDOW_MS = 60_000;
    private final Map<String, Deque<Long>> sentTimestamps = new ConcurrentHashMap<>();

    private final MessageRepository messageRepository;
    private final BlockedUserRepository blockedUserRepository;
    private final UserRepository userRepository;

    // ---------- envoi ----------

    @Transactional
    public MessageView sendMessage(String senderEmail, MessageRequest request) {
        if (request.recipientUserId() == null && request.recipientEmail() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Indiquez recipientUserId (ou recipientEmail en migration)");
        }
        if (request.recipientUserId() != null && request.recipientEmail() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Indiquez soit recipientUserId, soit recipientEmail, pas les deux");
        }
        checkRateLimit(senderEmail);

        User sender = user(senderEmail);
        User recipient = request.recipientUserId() != null
                ? userRepository.findById(request.recipientUserId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "Destinataire introuvable : " + request.recipientUserId()))
                : userRepository.findByEmail(request.recipientEmail())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "Destinataire introuvable : " + request.recipientEmail()));

        if (sender.getId().equals(recipient.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Vous ne pouvez pas vous écrire à vous-même");
        }
        if (blockedUserRepository.existsBetween(sender, recipient)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Cette conversation est bloquée");
        }

        Message message = new Message();
        message.setSenderEmail(sender.getEmail());
        message.setRecipientEmail(recipient.getEmail());
        message.setContent(request.content());
        message.setCreatedAt(LocalDateTime.now());
        message.setRead(false);
        return messageRepository.save(message).toView();
    }

    private void checkRateLimit(String senderEmail) {
        long now = System.currentTimeMillis();
        Deque<Long> deque = sentTimestamps.computeIfAbsent(senderEmail, k -> new ArrayDeque<>());
        synchronized (deque) {
            while (!deque.isEmpty() && now - deque.peekFirst() > RATE_WINDOW_MS) {
                deque.pollFirst();
            }
            if (deque.size() >= RATE_LIMIT) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "Trop de messages envoyés, réessayez dans une minute");
            }
            deque.addLast(now);
        }
    }

    // ---------- conversations ----------

    /**
     * Liste des conversations de l'utilisateur (autre participant en id + nom affiché,
     * jamais d'email), triées par dernier message décroissant.
     */
    @Transactional(readOnly = true)
    public List<ConversationView> conversations(String email) {
        List<Message> all = messageRepository.findAllInvolving(email);
        Map<String, ConversationAcc> byOther = new LinkedHashMap<>();
        for (Message m : all) {
            String otherEmail = m.getSenderEmail().equals(email) ? m.getRecipientEmail() : m.getSenderEmail();
            ConversationAcc acc = byOther.computeIfAbsent(otherEmail, ConversationAcc::new);
            acc.last = m; // ordre chronologique : le dernier écrase
            if (m.getRecipientEmail().equals(email) && !m.isRead()) {
                acc.unread++;
            }
        }
        return byOther.values().stream()
                .map(acc -> {
                    User other = userRepository.findByEmail(acc.otherEmail).orElseThrow();
                    boolean blocked = blockedUserRepository.existsBetween(user(email), other);
                    String preview = acc.last.getContent();
                    if (preview.length() > 80) preview = preview.substring(0, 80) + "…";
                    return new ConversationView(
                            other.getId(),
                            ReviewView.displayName(other.getEmail()),
                            preview,
                            acc.last.getCreatedAt().toString(),
                            acc.unread,
                            blocked);
                })
                .sorted(Comparator.comparing(ConversationView::lastMessageAt).reversed())
                .toList();
    }

    /**
     * Fil complet avec un utilisateur (ordre chronologique), marqué comme lu côté destinataire.
     * L'utilisateur ne voit que ses propres échanges (filtrés par son email JWT).
     */
    @Transactional
    public List<MessageThreadView> thread(String email, Long otherUserId) {
        User me = user(email);
        User other = userRepository.findById(otherUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Utilisateur introuvable : " + otherUserId));
        List<Message> messages = messageRepository.findThread(me.getEmail(), other.getEmail());
        List<MessageThreadView> out = messages.stream()
                .map(m -> new MessageThreadView(
                        m.getId(),
                        m.getSenderEmail().equals(me.getEmail())
                                ? me.getId()
                                : other.getId(),
                        ReviewView.displayName(m.getSenderEmail()),
                        m.getSenderEmail().equals(me.getEmail()),
                        m.getContent(),
                        m.isRead(),
                        m.getCreatedAt().toString()))
                .toList();
        // marque comme lus les messages reçus de cette personne
        for (Message m : messages) {
            if (m.getRecipientEmail().equals(me.getEmail()) && !m.isRead()) {
                m.setRead(true);
            }
        }
        if (!messages.isEmpty()) messageRepository.saveAll(messages);
        return out;
    }

    // ---------- blocage ----------

    @Transactional
    public void block(String email, Long blockedUserId) {
        User blocker = user(email);
        User blocked = userRepository.findById(blockedUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Utilisateur introuvable : " + blockedUserId));
        if (blocker.getId().equals(blocked.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vous ne pouvez pas vous bloquer vous-même");
        }
        if (!blockedUserRepository.existsByBlockerAndBlocked(blocker, blocked)) {
            BlockedUser b = new BlockedUser();
            b.setBlocker(blocker);
            b.setBlocked(blocked);
            blockedUserRepository.save(b);
        }
    }

    @Transactional
    public void unblock(String email, Long blockedUserId) {
        User blocker = user(email);
        User blocked = userRepository.findById(blockedUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Utilisateur introuvable : " + blockedUserId));
        blockedUserRepository.deleteByBlockerAndBlocked(blocker, blocked);
    }

    // ---------- endpoints historiques (inchangés) ----------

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

    @Transactional
    public MessageView markAsRead(Long messageId, String recipientEmail) {
        Message message = messageRepository.findByIdAndRecipientEmail(messageId, recipientEmail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Message introuvable"));
        message.setRead(true);
        return messageRepository.save(message).toView();
    }

    @Transactional
    public void deleteMessage(Long messageId, String recipientEmail) {
        Message message = messageRepository.findByIdAndRecipientEmail(messageId, recipientEmail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Message introuvable"));
        messageRepository.delete(message);
    }

    public long countUnread(String recipientEmail) {
        return messageRepository.findByRecipientEmailAndIsReadFalse(recipientEmail).size();
    }

    public boolean hasUnread(String recipientEmail) {
        return countUnread(recipientEmail) > 0;
    }

    private User user(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private static final class ConversationAcc {
        final String otherEmail;
        Message last;
        long unread;

        ConversationAcc(String otherEmail) {
            this.otherEmail = otherEmail;
        }
    }
}
