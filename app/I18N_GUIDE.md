# Guide d'Implémentation Multilangue (i18n)

Ce guide explique comment utiliser et étendre l'implémentation multilangue dans le projet PromptPack.

## 🌍 Langues Supportées

- **Français (fr)** - Langue par défaut
- **Anglais (en)**
- **Arabe (ar)**

## 📁 Structure du Projet

### Frontend (Angular)
```
app/front/
├── src/
│   ├── locale/
│   │   ├── messages.fr.xlf      # Traductions françaises (XLIFF 1.2)
│   │   ├── messages.en.xlf      # Traductions anglaises
│   │   └── messages.ar.xlf      # Traductions arabes
│   ├── app/
│   │   ├── translation.service.ts  # Service de gestion de la langue
│   │   └── language-selector/      # Composant sélecteur de langue
│   └── app.config.ts             # Configuration Angular avec @angular/localize
└── package.json                  # Dépendance @angular/localize ajoutée
```

### Backend (Spring Boot)
```
app/back/
├── src/main/
│   ├── resources/
│   │   └── messages/
│   │       ├── messages_fr.properties  # Messages français
│   │       ├── messages_en.properties  # Messages anglais
│   │       └── messages_ar.properties  # Messages arabes
│   └── java/com/promptpack/config/locale/
│       ├── LocaleResolverConfig.java      # Configuration du LocaleResolver
│       ├── MessageSourceConfig.java        # Configuration du MessageSource
│       ├── TranslationService.java         # Service de traduction backend
│       ├── TranslationController.java      # API pour les traductions
│       ├── LanguageController.java         # API pour changer de langue
│       ├── ApiResponse.java                 # DTO pour les réponses API
│       └── GlobalExceptionHandler.java     # Gestion des erreurs avec i18n
```

---

## 🚀 Utilisation

### 1. Frontend (Angular)

#### Ajouter une nouvelle traduction

1. Ajoutez la clé dans les trois fichiers XLF :
   - `src/locale/messages.fr.xlf`
   - `src/locale/messages.en.xlf`
   - `src/locale/messages.ar.xlf`

2. Utilisez la traduction dans le template avec `$localize` :
```html
<h1>{{ $localize`app.title` }}</h1>
<p>{{ $localize`app.welcome` }}</p>
```

3. Ou utilisez le service `TranslationService` :
```typescript
import { TranslationService } from './translation.service';

constructor(private translationService: TranslationService) {}

getMessage() {
  return this.translationService.translate('app.welcome');
}
```

#### Changer de langue
```typescript
this.translationService.changeLanguage('fr');  // ou 'en', 'ar'
```

#### Utiliser le sélecteur de langue
```html
<app-language-selector />
```

#### Builder l'application pour une langue spécifique
```bash
# Builder pour le français
ng build --configuration=fr

# Builder pour l'anglais
ng build --configuration=en

# Builder pour l'arabe
ng build --configuration=ar
```

---

### 2. Backend (Spring Boot)

#### Utiliser le service de traduction
```java
import com.promptpack.config.locale.TranslationService;

@RestController
public class MyController {
    private final TranslationService translationService;
    
    public MyController(TranslationService translationService) {
        this.translationService = translationService;
    }
    
    @GetMapping("/hello")
    public String hello() {
        return translationService.translate("app.welcome");
    }
    
    @GetMapping("/hello/{lang}")
    public String helloInLanguage(@PathVariable String lang) {
        return translationService.translate("app.welcome", lang);
    }
}
```

#### Utiliser ApiResponse pour les réponses
```java
import com.promptpack.config.locale.ApiResponse;

@PostMapping("/create")
public ResponseEntity<ApiResponse<MyDto>> create() {
    MyDto data = myService.create();
    return ResponseEntity.ok(
        ApiResponse.success(translationService, "message.success", data)
    );
}

@GetMapping("/{id}")
public ResponseEntity<ApiResponse<MyDto>> getById(@PathVariable Long id) {
    MyDto data = myService.findById(id);
    if (data == null) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
            ApiResponse.error(translationService, "api.error.404", "NOT_FOUND")
        );
    }
    return ResponseEntity.ok(
        ApiResponse.success(translationService, "message.success", data)
    );
}
```

#### Changer de langue via l'API
```bash
# Changer de langue pour la session
POST /api/language/change?lang=fr

# Récupérer la langue actuelle
GET /api/language

# Récupérer une traduction
GET /api/translations/app.welcome

# Récupérer une traduction dans une langue spécifique
GET /api/translations/app.welcome/ar
```

---

## ➕ Ajouter une Nouvelle Langue

### Frontend

1. Ajoutez la langue dans `translation.service.ts` :
```typescript
supportedLanguages = [
  { code: 'fr', name: 'Français', nativeName: 'Français' },
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'ar', name: 'العربية', nativeName: 'عربي' },
  { code: 'es', name: 'Español', nativeName: 'Español' } // Nouvelle langue
];
```

2. Créez le fichier XLF : `src/locale/messages.es.xlf`

3. Ajoutez la configuration dans `angular.json` :
```json
"localize": [
  "src/locale/messages.fr.xlf",
  "src/locale/messages.en.xlf",
  "src/locale/messages.ar.xlf",
  "src/locale/messages.es.xlf"
],
"configurations": {
  "es": {
    "localize": ["src/locale/messages.es.xlf"]
  }
}
```

4. Mettez à jour le sélecteur de langue

### Backend

1. Créez le fichier properties : `src/main/resources/messages/messages_es.properties`

2. Mettez à jour `TranslationService.java` :
```java
public boolean isSupportedLanguage(String language) {
    return language != null && 
           (language.equals("fr") || 
            language.equals("en") || 
            language.equals("ar") ||
            language.equals("es")); // Nouvelle langue
}
```

3. Mettez à jour `TranslationController.java` pour retourner les langues supportées

---

## 🎨 Support RTL (Right-to-Left)

L'arabe est automatiquement géré en mode RTL :

- Le direction du document est définie sur `rtl`
- Une classe `.rtl` est ajoutée au `<html>`
- Les styles RTL sont définis dans `app.css`

### Ajouter des styles RTL personnalisés

Ajoutez vos règles CSS dans le sélecteur `[dir="rtl"]` :
```css
[dir="rtl"] {
  /* Vos styles RTL ici */
  text-align: right;
}

[dir="rtl"] .my-class {
  /* Style spécifique pour un élément */
  margin-right: 1rem;
  margin-left: 0;
}
```

---

## 📋 Bonnes Pratiques

### Frontend

1. **Utilisez toujours `$localize`** pour les textes dans les templates
2. **Évitez le texte en dur** - toutes les chaînes doivent être externalisées
3. **Utilisez des IDs uniques** pour chaque message
4. **Structurez les IDs** par fonctionnalité : `feature.action.element`
5. **Gérez les paramètres** avec `{{param}}` dans les messages

### Backend

1. **Utilisez le service TranslationService** pour tous les messages
2. **Ne retourne pas de textes en dur** dans les contrôleurs
3. **Utilisez ApiResponse** pour les réponses structurées
4. **Gérez les erreurs** avec GlobalExceptionHandler
5. **Documentez les messages** dans les fichiers properties

### Messages

1. **Soyez concis** - les messages doivent être courts et clairs
2. **Évitez les références culturelles** qui ne se traduisent pas bien
3. **Testez les traductions** avec des locuteurs natifs
4. **Gérez la longueur** - l'arabe peut être 2-3 fois plus long que l'anglais

---

## 🔧 Configuration Technique

### Frontend

- **@angular/localize** : Version 20.3.0 (correspond à Angular 20)
- **Format XLIFF** : Version 1.2
- **Stockage** : La langue est stockée dans localStorage (`app_language`)

### Backend

- **LocaleResolver** : CookieLocaleResolver (cookie: `app_language`)
- **MessageSource** : ReloadableResourceBundleMessageSource
- **Cache** : 1 heure (configurable)
- **Encodage** : UTF-8

---

## 🐛 Dépannage

### Problème : Les traductions ne s'affichent pas

**Solutions :**
1. Vérifiez que le fichier XLF existe et contient la clé
2. Vérifiez que le service TranslationService est initialisé
3. Vérifiez que la langue est bien définie
4. Vérifiez que le builder Angular est configuré avec `localize`
5. Exécutez `ng serve` avec la configuration appropriée

### Problème : Le texte arabe ne s'affiche pas correctement

**Solutions :**
1. Vérifiez que le document a `dir="rtl"`
2. Vérifiez que la police supporte l'arabe
3. Vérifiez que les styles RTL sont appliqués
4. Utilisez une police comme 'Arial', 'Times New Roman' ou 'Noto Sans Arabic'

### Problème : Le cookie de langue n'est pas défini

**Solutions :**
1. Vérifiez que le LanguageController est accessible
2. Vérifiez que le CookieLocaleResolver est configuré
3. Vérifiez que le domaine du cookie est correct
4. Testez avec Postman : `POST /api/language/change?lang=fr`

---

## 📚 Ressources

- [Angular i18n Documentation](https://angular.io/guide/i18n)
- [Spring Boot i18n Documentation](https://docs.spring.io/spring-boot/docs/current/reference/html/features.html#features.internationalization)
- [XLIFF 1.2 Specification](http://docs.oasis-open.org/xliff/v1.2/os/xliff-core.html)
- [Unicode CLDR](http://cldr.unicode.org/) - Données de localisation

---

## 🎯 Prochaines Étapes

1. **Tester** toutes les traductions dans les trois langues
2. **Valider** les messages arabes avec un locuteur natif
3. **Mettre à jour** les autres contrôleurs pour utiliser ApiResponse
4. **Ajouter** des tests unitaires pour la traduction
5. **Configurer** le déploiement avec les trois versions linguistiques

---

*Documentation générée par Mistral Vibe*
