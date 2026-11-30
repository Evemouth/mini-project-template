#!/bin/bash

# Script pour extraire les chaînes à traduire depuis le code Angular
# Utilise l'outil ng extract-i18n

# Couleurs pour l'affichage
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Vérifier que ng est installé
if ! command -v ng &> /dev/null; then
    echo -e "${RED}Erreur: Angular CLI (ng) n'est pas installé${NC}"
    echo "Installez-le avec: npm install -g @angular/cli"
    exit 1
fi

# Vérifier que nous sommes dans le bon répertoire
if [ ! -f "package.json" ]; then
    echo -e "${RED}Erreur: Exécutez ce script depuis le répertoire racine du frontend (app/front)${NC}"
    exit 1
fi

# Créer le dossier locale s'il n'existe pas
mkdir -p src/locale

echo -e "${YELLOW}Extraction des chaînes i18n depuis le code Angular...${NC}"

# Extraire les chaînes vers le fichier source (XLIFF 1.2)
ng extract-i18n --output-path src/locale/messages.xlf --format xlf1

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Extraction terminée: src/locale/messages.xlf${NC}"
    
    # Séparer le fichier source en fichiers par langue
    echo -e "${YELLOW}Séparation par langue...${NC}"
    
    # Vérifier si le fichier source existe
    if [ -f "src/locale/messages.xlf" ]; then
        # Créer les fichiers pour chaque langue si le fichier source existe
        if [ ! -f "src/locale/messages.fr.xlf" ]; then
            cp src/locale/messages.xlf src/locale/messages.fr.xlf
            echo -e "${GREEN}✓ Créé: src/locale/messages.fr.xlf${NC}"
        fi
        
        if [ ! -f "src/locale/messages.en.xlf" ]; then
            cp src/locale/messages.xlf src/locale/messages.en.xlf
            echo -e "${GREEN}✓ Créé: src/locale/messages.en.xlf${NC}"
        fi
        
        if [ ! -f "src/locale/messages.ar.xlf" ]; then
            cp src/locale/messages.xlf src/locale/messages.ar.xlf
            echo -e "${GREEN}✓ Créé: src/locale/messages.ar.xlf${NC}"
        fi
        
        echo -e ""
        echo -e "${YELLOW}Pour ajouter de nouvelles traductions:${NC}"
        echo "  1. Ouvrez le fichier src/locale/messages.xlf"
        echo "  2. Ajoutez les traductions dans les fichiers .xlf appropriés"
        echo "  3. Supprimez le fichier messages.xlf après avoir terminé"
        
        # Optionnel: Supprimer le fichier source
        # rm src/locale/messages.xlf
    else
        echo -e "${RED}Erreur: Le fichier src/locale/messages.xlf n'a pas été créé${NC}"
    fi
else
    echo -e "${RED}Erreur lors de l'extraction i18n${NC}"
    exit 1
fi

echo -e ""
echo -e "${YELLOW}Pour tester une langue spécifique:${NC}"
echo "  ng serve --configuration=fr"
echo "  ng serve --configuration=en"
echo "  ng serve --configuration=ar"
