package com.promptpack.pack;

import com.promptpack.pack.dto.PackAdminView;
import com.promptpack.pack.dto.PackDeleteImpact;
import com.promptpack.pack.dto.PackRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/packs")
public class AdminPackController {

    private final PackService packService;

    public AdminPackController(PackService packService) {
        this.packService = packService;
    }

    @GetMapping
    public List<PackAdminView> list() {
        return packService.listAllAdmin();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PackAdminView create(@Valid @RequestBody PackRequest request) {
        return packService.create(request);
    }

    @PutMapping("/{id}")
    public PackAdminView update(@PathVariable Long id, @Valid @RequestBody PackRequest request) {
        return packService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        packService.delete(id);
    }

    /**
     * Récupère l'impact de la suppression d'un pack.
     * GET /api/admin/packs/{id}/delete-impact
     * Retourne le nombre d'acheteurs et de paniers concernés.
     */
    @GetMapping("/{id}/delete-impact")
    public PackDeleteImpact getDeleteImpact(@PathVariable Long id) {
        return packService.getDeleteImpact(id);
    }
}
