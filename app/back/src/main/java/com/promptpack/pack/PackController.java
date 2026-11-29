package com.promptpack.pack;

import com.promptpack.pack.dto.PackDetail;
import com.promptpack.pack.dto.PackSummary;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PackController {

    private final PackService packService;

    public PackController(PackService packService) {
        this.packService = packService;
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
}
