package com.promptpack;

import com.promptpack.pack.Pack;
import com.promptpack.pack.PackRepository;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/** Insère des packs de démo si la table est vide (démarrage local). */
@Component
public class DataSeeder implements CommandLineRunner {

    private final PackRepository packs;
    private final Path storageDir;

    public DataSeeder(PackRepository packs,
                       @Value("${packs.storage-dir}") String storageDir) {
        this.packs = packs;
        this.storageDir = Path.of(storageDir).toAbsolutePath().normalize();
    }

    @Override
    public void run(String... args) {
        if (packs.count() > 0) {
            return;
        }
        seed("Skill revue de code", "skill-revue-code",
                "Un skill qui fait relire chaque diff par un agent reviewer : checklist qualité, "
                        + "détection des régressions, suggestions de refactoring.",
                "Extrait : étapes 1-3 de la checklist (naming, complexité cyclomatique, gestion d'erreurs)...",
                "9.90", "review,qualite,java", "skill-revue-code.md", "1.2.0");
        seed("Pack prompts rédaction d'emails pro", "pack-prompts-emails-pro",
                "30 prompts pour rédiger des emails professionnels percutants : relances, annonces, "
                        + "négociations, remerciements.",
                "Extrait : prompt n°4 « RelanceCordiale » avec 3 variantes de ton...",
                "4.90", "redaction,email,productivite", "pack-prompts-emails-pro.md", "2.0.1");
        seed("Skill génération de tests unitaires", "skill-tests-unitaires",
                "Génère des tests unitaires pertinents (cas nominaux, limites, erreurs) pour Java/Spring "
                        + "et TypeScript, avec mocking des dépendances.",
                "Extrait : template de test JUnit 5 + Mockito pour un service Spring...",
                "12.00", "test,java,typescript,qualite", "skill-tests-unitaires.md", "1.0.0");
        seed("Config agent veille techno", "agent-veille-techno",
                "Configuration d'un agent de veille : sources RSS/HN/GitHub, synthèse hebdomadaire, "
                        + "alertes sur mots-clés.",
                "Extrait : liste des 10 sources recommandées et du prompt de synthèse...",
                "7.50", "veille,recherche,agent", "agent-veille-techno.md", "1.1.0");
        seed("Prompts expert SQL", "prompts-expert-sql",
                "Prompts pour écrire, optimiser et expliquer des requêtes SQL : index, EXPLAIN, "
                        + "requêtes window.",
                "Extrait : prompt « OptimiseCetteRequete » + checklist EXPLAIN...",
                "6.00", "sql,bdd,postgres", "prompts-expert-sql.md", "3.1.0");
        seed("Skill documentation d'API", "skill-doc-api",
                "Génère une documentation d'API claire à partir du code : endpoints, schémas, exemples "
                        + "curl, codes d'erreur.",
                "Extrait : template OpenAPI 3.1 + exemple pour un contrôleur Spring...",
                "0.00", "doc,api,openapi", "skill-doc-api.md", "1.0.0");
    }

    private void seed(String name, String slug, String description, String extrait,
                      String prix, String tags, String contentPath, String version) {
        Pack p = new Pack();
        p.setName(name);
        p.setSlug(slug);
        p.setDescription(description);
        p.setExtrait(extrait);
        p.setPrix(new BigDecimal(prix));
        p.setTags(tags);
        p.setContentPath(contentPath);
        p.setVersion(version);
        packs.save(p);
        // Écrit un fichier de contenu de démo si absent : le pack seedé doit être
        // téléchargeable (dev comme tests H2, qui utilisent leur propre dossier)
        try {
            Path file = storageDir.resolve(contentPath).normalize();
            if (file.startsWith(storageDir) && Files.notExists(file)) {
                Files.createDirectories(file.getParent());
                Files.writeString(file, "# " + name + "\n\n" + description + "\n");
            }
        } catch (IOException e) {
            // Sans fichier de contenu, le téléchargement renvoie 404 : on ne bloque pas le démarrage
        }
    }
}
