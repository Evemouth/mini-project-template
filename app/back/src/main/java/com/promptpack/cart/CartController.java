package com.promptpack.cart;

import com.promptpack.pack.PackRepository;
import com.promptpack.pack.Pack;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Contrôleur pour la validation du panier.
 * Permet de vérifier quels packs existent encore avant le checkout.
 */
@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final PackRepository packRepository;

    public CartController(PackRepository packRepository) {
        this.packRepository = packRepository;
    }

    /**
     * Valide une liste de slugs de packs.
     * Retourne les packs qui existent et ceux qui ont été supprimés.
     * 
     * POST /api/cart/validate
     * Body: { "slugs": ["pack-1", "pack-2", ...] }
     * 
     * Response: {
     *   "valid": ["pack-1", "pack-2"],
     *   "removed": ["pack-3", "pack-4"]
     * }
     */
    @PostMapping("/validate")
    public ResponseEntity<Map<String, Object>> validateCart(@RequestBody CartValidationRequest request) {
        if (request == null || request.getSlugs() == null || request.getSlugs().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "No slugs provided",
                    "valid", List.of(),
                    "removed", List.of()
            ));
        }

        // Récupérer tous les packs existants
        List<Pack> existingPacks = packRepository.findAll();
        Set<String> existingSlugs = existingPacks.stream()
                .map(Pack::getSlug)
                .collect(Collectors.toSet());

        // Séparer les slugs valides et supprimés
        List<String> validSlugs = new ArrayList<>();
        List<String> removedSlugs = new ArrayList<>();

        for (String slug : request.getSlugs()) {
            if (existingSlugs.contains(slug)) {
                validSlugs.add(slug);
            } else {
                removedSlugs.add(slug);
            }
        }

        // Créer le message pour les packs supprimés
        List<String> removedMessages = removedSlugs.stream()
                .map(slug -> "Le pack " + slug + " n'est plus disponible")
                .collect(Collectors.toList());

        Map<String, Object> response = new HashMap<>();
        response.put("valid", validSlugs);
        response.put("removed", removedSlugs);
        
        if (!removedMessages.isEmpty()) {
            response.put("messages", removedMessages);
        }

        return ResponseEntity.ok(response);
    }

    /**
     * Requête de validation du panier.
     */
    public static class CartValidationRequest {
        private List<String> slugs;

        public List<String> getSlugs() {
            return slugs;
        }

        public void setSlugs(List<String> slugs) {
            this.slugs = slugs;
        }
    }
}
