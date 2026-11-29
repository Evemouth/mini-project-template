package com.promptpack.pack;

import com.promptpack.pack.dto.PackDetail;
import com.promptpack.pack.dto.PackSummary;
import java.util.List;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class PackController {

    private final PackService packService;
    private final DownloadService downloadService;

    public PackController(PackService packService, DownloadService downloadService) {
        this.packService = packService;
        this.downloadService = downloadService;
    }

    @GetMapping("/api/packs")
    public List<PackSummary> list(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String tag,
            @RequestParam(defaultValue = "recent") String sort) {
        return packService.search(query, tag, sort);
    }

    @GetMapping("/api/packs/tags")
    public List<String> tags() {
        return packService.allTags();
    }

    @GetMapping("/api/packs/{slug}")
    public PackDetail detail(@PathVariable String slug) {
        return packService.detail(slug);
    }

    /** Téléchargement du contenu d'un pack — réservé aux utilisateurs l'ayant acheté (commande PAID). */
    @GetMapping("/api/packs/{slug}/download")
    public ResponseEntity<Resource> download(@PathVariable String slug,
                                             @AuthenticationPrincipal String email) {
        if (!downloadService.canDownload(email, slug)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Achat de ce pack requis");
        }
        Resource resource = new FileSystemResource(downloadService.fileFor(slug));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/markdown;charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + slug + ".md\"")
                .body(resource);
    }
}
