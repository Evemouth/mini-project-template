package com.promptpack.order;

import com.promptpack.pack.Pack;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "order_items")
@Getter
@Setter
@NoArgsConstructor
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "pack_id", nullable = false)
    private Pack pack;

    /** Snapshots au moment de l'achat (le pack peut changer ensuite). */
    @Column(nullable = false)
    private String packSlugSnapshot;

    @Column(nullable = false)
    private String packNameSnapshot;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal prixSnapshot;

    /** Quantité achetée (prixSnapshot reste le prix UNITAIRE). ddl-auto=update : default 1 pour les anciennes lignes. */
    @Column(nullable = false, columnDefinition = "integer default 1")
    private int quantity = 1;
}
