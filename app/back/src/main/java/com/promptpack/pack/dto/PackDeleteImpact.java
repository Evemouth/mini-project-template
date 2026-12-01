package com.promptpack.pack.dto;

/**
 * DTO pour l'impact de la suppression d'un pack.
 * Utilisé pour afficher les conséquences avant la suppression.
 */
public record PackDeleteImpact(
    Long packId,
    String packName,
    long buyerCount,
    long cartCount,
    String warningMessage
) {
    public static PackDeleteImpact of(Long packId, String packName, long buyerCount, long cartCount) {
        String warningMessage = "";
        if (buyerCount > 0 && cartCount > 0) {
            warningMessage = String.format(
                    "%d clients ont acheté ce pack et %d paniers le contiennent. " +
                    "Les acheteurs seront notifiés et perdront l'accès. Cette action est définitive.",
                    buyerCount, cartCount);
        } else if (buyerCount > 0) {
            warningMessage = String.format(
                    "%d clients ont acheté ce pack. " +
                    "Les acheteurs seront notifiés et perdront l'accès. Cette action est définitive.",
                    buyerCount);
        } else if (cartCount > 0) {
            warningMessage = String.format(
                    "%d paniers contiennent ce pack. " +
                    "Les utilisateurs seront notifiés. Cette action est définitive.",
                    cartCount);
        }
        
        return new PackDeleteImpact(packId, packName, buyerCount, cartCount, warningMessage);
    }
}
