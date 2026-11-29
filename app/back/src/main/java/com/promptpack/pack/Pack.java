package com.promptpack.pack;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "packs")
@Getter
@Setter
@NoArgsConstructor
public class Pack {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false, columnDefinition = "text")
    private String description;

    /** Extrait public affiché sur la fiche produit (le contenu complet reste payant). */
    @Column(columnDefinition = "text")
    private String extrait;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal prix;

    /** Tags séparés par des virgules, ex: "java,test,review". */
    @Column(nullable = false)
    private String tags = "";

    /** Nom du fichier de contenu dans le dossier de stockage (jamais exposé publiquement). */
    @Column(nullable = false)
    private String contentPath;

    @Column(nullable = false)
    private String version = "1.0.0";

    @Column(nullable = false)
    private double averageRating = 0.0;

    @Column(nullable = false)
    private int reviewCount = 0;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();
}
