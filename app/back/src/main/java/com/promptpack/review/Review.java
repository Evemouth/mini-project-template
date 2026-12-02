package com.promptpack.review;

import com.promptpack.pack.Pack;
import com.promptpack.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Représente un avis laissé par un utilisateur sur un pack.
 * Un utilisateur ne peut laisser qu'un seul avis par pack.
 * Seuls les utilisateurs ayant acheté le pack peuvent laisser un avis.
 */
@Entity
@Table(name = "reviews")
@Getter
@Setter
@NoArgsConstructor
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pack_id", nullable = false)
    private Pack pack;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /**
     * Note entre 1 et 5 étoiles.
     */
    @Column(nullable = false)
    private int rating;

    /**
     * Commentaire optionnel sur le pack.
     */
    @Column(columnDefinition = "text")
    private String comment;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    /**
     * Réponse de l'admin à cet avis.
     */
    @Column(columnDefinition = "text")
    private String adminReply;

    /**
     * Date de la réponse de l'admin.
     */
    @Column
    private Instant adminReplyAt;
}
