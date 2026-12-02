package com.promptpack.mcp;

import com.promptpack.order.OrderService;
import com.promptpack.order.dto.CreateOrderRequest;
import com.promptpack.order.dto.OrderItemView;
import com.promptpack.order.dto.OrderView;
import com.promptpack.pack.DownloadService;
import com.promptpack.pack.PackService;
import com.promptpack.pack.dto.PackDetail;
import com.promptpack.pack.dto.PackSummary;
import java.io.IOException;
import java.nio.file.Files;
import java.util.List;
import java.util.Map;
import org.springframework.ai.mcp.annotation.McpArg;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

/**
 * Outils MCP exposés à un agent LLM pour interagir avec la boutique PromptPack
 * sans navigateur : rechercher, consulter, acheter, télécharger et lister ses packs.
 */
@Service
public class PromptPackMcpTools {

    private final PackService packService;
    private final OrderService orderService;
    private final DownloadService downloadService;

    public PromptPackMcpTools(PackService packService, OrderService orderService,
                              DownloadService downloadService) {
        this.packService = packService;
        this.orderService = orderService;
        this.downloadService = downloadService;
    }

    private String currentEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) {
            throw new IllegalStateException("Non authentifié");
        }
        return auth.getName();
    }

    @McpTool(name = "search_packs", description = "Rechercher des packs de skills/prompts dans le catalogue PromptPack. Retourne une liste de packs (nom, slug, extrait, prix, tags, note moyenne).")
    public List<PackSummary> searchPacks(
            @McpArg(description = "Texte de recherche (optionnel, laisser vide pour tout lister)") String query,
            @McpArg(description = "Tag pour filtrer (optionnel)") String tag,
            @McpArg(description = "Tri : 'recent', 'prix_asc', 'prix_desc', 'note', 'populaire' (défaut: recent)") String sort) {
        return packService.search(query, tag, sort);
    }

    @McpTool(name = "get_pack", description = "Obtenir la fiche détaillée d'un pack par son slug, incluant description, extrait, prix, tags, note moyenne et avis.")
    public PackDetail getPack(
            @McpArg(description = "Slug du pack (ex: 'skill-revue-code')") String slug) {
        return packService.detail(slug);
    }

    @McpTool(name = "buy_pack", description = "Acheter un pack (crée une commande et la marque comme payée immédiatement — paiement fictif). Retourne la commande.")
    public OrderView buyPack(
            @McpArg(description = "Slug du pack à acheter") String slug) {
        String email = currentEmail();
        OrderView order = orderService.create(email, CreateOrderRequest.ofSlugs(List.of(slug)));
        return orderService.pay(email, order.id());
    }

    @McpTool(name = "download_pack", description = "Télécharger le contenu markdown d'un pack acheté. Nécessite d'avoir acheté le pack (commande PAID). Retourne le contenu texte du fichier.")
    public String downloadPack(
            @McpArg(description = "Slug du pack à télécharger") String slug) {
        String email = currentEmail();
        if (!downloadService.canDownload(email, slug)) {
            return "ERREUR: vous devez acheter ce pack avant de pouvoir le télécharger. Utilisez buy_pack d'abord.";
        }
        try {
            return Files.readString(downloadService.fileFor(slug));
        } catch (IOException e) {
            return "ERREUR: impossible de lire le contenu du pack: " + e.getMessage();
        }
    }

    @McpTool(name = "my_packs", description = "Lister tous les packs déjà achetés (commandes PAID) par l'utilisateur authentifié. Retourne une liste des slugs et noms des packs achetés.")
    public List<Map<String, String>> myPacks() {
        String email = currentEmail();
        return orderService.list(email).stream()
                .filter(o -> "PAID".equals(o.status()))
                .flatMap(o -> o.items().stream())
                .map(item -> Map.of("slug", item.packSlug(), "name", item.packName()))
                .toList();
    }
}
