package com.promptpack.pack;

import com.promptpack.order.OrderRepository;
import com.promptpack.user.UserRepository;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DownloadService {

    private final PackRepository packs;
    private final OrderRepository orders;
    private final UserRepository users;
    private final Path storageDir;

    public DownloadService(PackRepository packs, OrderRepository orders, UserRepository users,
                           @Value("${packs.storage-dir}") String storageDir) {
        this.packs = packs;
        this.orders = orders;
        this.users = users;
        this.storageDir = Path.of(storageDir).toAbsolutePath().normalize();
    }

    public boolean canDownload(String email, String slug) {
        return users.findByEmail(email)
                .map(user -> orders.hasPaidPack(user, slug))
                .orElse(false);
    }

    public Path fileFor(String slug) {
        Pack pack = packs.findBySlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pack introuvable"));
        Path file = storageDir.resolve(pack.getContentPath()).normalize();
        if (!file.startsWith(storageDir)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chemin de contenu invalide");
        }
        if (!Files.exists(file)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Fichier de contenu introuvable");
        }
        return file;
    }
}
