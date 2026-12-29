# Maison · Garage 0.5.1

Pour la mise à jour 0.5.2 et le collecteur 0.6.1, utiliser le [complément de reprise](EV-CONTINUITY.md). Les instructions suivantes décrivent le point de retour 0.5.1.

Décision du 27 décembre 2026 pour la [PR #41](https://github.com/smornierHA/ha-board/pull/41).
Cette évolution ne nécessite que le module de tableau de bord. Home Plan 0.18.0-rc.8 et le collecteur 0.6.0 avec transport restent en place. Aucun redémarrage du Core, changement de tarif ou acquittement de notification n'est requis.

## Parcours

Choisir Garage à côté des niveaux ou la voiture sur le niveau principal. Les deux ouvrent Aperçu.
Le dernier pourcentage et la dernière autonomie peuvent être anciens. Dans ce cas la vignette les signale et les estimations de session sont suspendues. Une valeur inconnue apparaît sous forme de tiret.
Recharge contient les objectifs locaux, les modes et le diagnostic. Confort conserve la protection hivernale. Coûts regroupe le simulateur, les périodes, les comparaisons, les corrections du registre et les tarifs privés.
Les réglages et destinataires restent soumis aux droits du collecteur. Le refus de consultation laisse le plan seul. Aucun scénario de démonstration ni commande du véhicule n'est affiché.

La vignette laisse l'aperçu interactif de la pièce juste en dessous. Pendant un zoom le plan retrouve son aperçu natif et la voiture se consulte par Garage. Les changements de vue réutilisent le plan monté. Seul le sélecteur de niveaux natif change d'étage.
Le profil de véhicule est fourni par entrée de registre, nom, variante, capteurs et visuel. Le transport et l'affichage sont propres à chaque instance. Un futur sélecteur devra choisir un profil entier et isoler la lecture et les saisies de chaque véhicule.

## Construction et validation

```sh
python3 scripts/build_ev_maison.py ../garage.js --garage
python3 -m unittest discover -s tests -p test_ev_preview.py -v
```

Le module générique a pour SHA-256 `e670aa987536090dc9d080a341cb18075f52e143b3b38844f7a08019f8f76c3a`.
Le paramètre facultatif `--picture` intègre un WebP à la construction. Employer uniquement une illustration sans identifiant et comparer séparément cette sortie avec les octets relus. Les fichiers servis dans www peuvent être publics. Conserver les données de l'installation, captures, modèles et configurations réelles hors dépôt.

La composition s'appuie sur le module Home Plan séparé de SHA-256 `14b598ea8a6b840f8389f90af7c3b027e2fbd962b14efb33d65f0e6ec70396d5`. Il ne propose pas de point d'insertion véhicule. L'adaptateur limité à sa propre instance utilise le groupe de niveaux, son état accessible et la carte du plan dans la racine ouverte. Un observateur local rétablit les deux éléments après reconstruction et se déconnecte au retrait. Aucun prototype ou style global modifié. Remplacer cet adaptateur par des emplacements natifs dès que le plan en fournit.

Requalifier toute modification de version, de géométrie ou d'aperçu photo avec la configuration réellement ciblée. Le test Chromium sur doubles dans `tests/ev-garage.mjs` vérifie droits, navigation, absence de commandes, thèmes, coupure, restauration et étages. Sur copie locale isolée, comparer également les rectangles de la vignette à tous les marqueurs, zones, ouvertures, libellés, aperçu et zoom. Vérifier la hauteur face au plan seul. Parcourir pièces, lumières, volets et chauffage sur doubles. Un contrôle sur doubles ne démontre aucun mouvement physique.

## Installation ciblée et retour

1. Vérifier les versions chargées, les paramètres privés, le registre, les droits et la sauvegarde. Relire le type, la configuration et l'empreinte courante des deux tableaux.
2. Enregistrer la nouvelle ressource module à URL immuable. Elle déclare uniquement le nouveau type et son éditeur. Garder l'ancienne ressource de type distinct disponible pour le retour.
3. Sur copie réservée aux administrateurs, tester puis remplacer uniquement le champ type de la carte composée, de `custom:home-plan-ev-card` vers `custom:home-plan-garage-card`. Contrôler le reste de la configuration à l'identique. Charger à froid et vérifier les deux accès, les niveaux et les quatre onglets sans validation de formulaire.
4. Si la recette est concluante, appliquer le même remplacement conditionnel sur Maison avec l'empreinte fraîche. Recontrôler le chargement, l'absence de doublon, l'accès aux pièces et le registre en lecture seule.
5. Pour annuler, vérifier les types et empreintes à nouveau. Inverser le seul remplacement, d'abord sur Maison puis sur la copie si nécessaire. Recharger et contrôler. Retirer le nouveau module uniquement s'il n'est plus utilisé. Ne pas restaurer une base ancienne pour annuler un changement de présentation.

Suivre séparément la construction, la CI, la bascule et la vérification effective dans la PR. Le profil de laboratoire et l'ancien aperçu hors ligne ne sont pas des ressources Garage.
