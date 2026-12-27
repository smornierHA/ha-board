# Installation commune de Maison 0.5.0 et des alertes 0.6.0

**Complément du 27 décembre 2026.** Le [profil de production avec envoi facultatif](EV-DELIVERY.md) remplace les indications de construction, d’empreinte et de transport ci-dessous pour la variante explicitement choisie. Les profils antérieurs décrits ici conservent leurs limites.

Plan du 27 décembre 2026 pour la [PR #41](https://github.com/smornierHA/ha-board/pull/41). La collecte passive 0.4.0 reste en place. Ces étapes préparent un futur changement autorisé. Aucun envoi réel, pilotage ou changement de tarif général dans le profil proposé.

## Choisir les bons fichiers

| Fonction | Construction hors dépôt | SHA-256 de référence |
|---|---|---|
| Collecte existante, retour possible | `8d81784` uniquement, `python3 scripts/build_ev_collector.py ../ev-040-r2.zip` | `6da96c12e8f588307394c039604c74c0ace78b4817058a41f2c6fe0772763fb1` |
| Serveur commun 0.6.0 | Sur la révision testée de #41, `python3 scripts/build_ev_collector.py ../ev-maison.zip --maison` | `6a791b74bc45b7ab9fe3947f0c3daafe0e831a6109580c2c4a04fc56405b05b5` |
| Module Lovelace 0.5.0 générique | Sur cette même révision, `python3 scripts/build_ev_maison.py ../home-plan-ev-card.js` | `aba777d49190ecfc0fa0a92ecb3eb10aca7d141cd4d26750a406327a74a2a17e` |

Le module privé avec `--picture` possède une empreinte distincte à vérifier hors Git. Une [démonstration HTML](EV-MAISON.md) ne se charge jamais comme module Lovelace. Le paquet par défaut de la nouvelle branche construit un passif 0.5.0 distinct, inutile dans ce parcours. L’édition commune remplace le code de l’unique composant et reprend son registre. Elle prépare les propositions même quand le tableau de bord est fermé. Elle exclut `mobile.py` et fixe `MOBILE_LAB = False`. Le banc de transport ne doit pas être copié sur une instance connectée.

## 1. Conditions avant intervention

- Obtenir le mandat d’installation et de redémarrage. Vérifier la révision retenue, ses contrôles GitHub, les deux empreintes et le contenu du ZIP. Conserver le paquet de retour et les accès de secours indépendants du démarrage de Core.
- Relire la version effective de Core, le plan et ses ressources, les cinq sources, Recorder, la santé du collecteur, les compteurs d’événements, de pertes, de sessions et de révisions. Vérifier l’espace disponible. Reporter en cas de recharge, de fin en attente, de situation incertaine ou d’automatisme sensible. Ne pas solliciter la voiture pour lever un doute.
- Sauvegarder HA et vérifier l’archive, son accès et les moyens de restauration. Conserver une copie privée de la configuration de la carte, des ressources, du code précédent et du registre via l’API de sauvegarde SQLite. Contrôler `PRAGMA integrity_check`, les compteurs et la relecture sur une copie. Conserver la sauvegarde de Recorder selon son moteur. Ne jamais déposer ces fichiers dans Git.
- Refaire la [recette isolée](EV-HA-ACCEPTANCE.md) sur la version Core visée et une copie de travail sans accès réseau aux intégrations réelles. Comparer les révisions existantes avant et après retour. Le laboratoire de référence est en Core 2026.2.3. Tout échec de compatibilité, de restauration ou de contrôle d’accès suspend le changement.

## 2. Serveur sur la même entrée

1. Préparer le répertoire du composant hors ligne puis remplacer uniquement `custom_components/ev_collector` de façon réversible. Ne pas superposer les fichiers ni créer une autre entrée. Laisser le registre et les identités en place. Ne jamais éditer les fichiers internes de configuration HA.
2. Contrôler la configuration avant tout redémarrage. En cas d’échec, remettre le code précédent et vérifier la configuration. Si les conditions restent réunies, un seul redémarrage contrôlé de Core est prévu pour le passage commun.
3. Vérifier Core, Recorder, les intégrations habituelles, le plan, les capteurs, le diagnostic et la croissance normale du registre. Vérifier la même entrée, le même fichier, les révisions, l’absence de doublons et de nouvelle perte. Une source ancienne à l’arrêt doit rester indiquée comme ancienne.
4. Tester [la lecture locale](EV-MAISON-API.md). Préparation iPhone désactivée initialement, aucun destinataire par défaut. Ne pas inventer une session ou une mesure en production pour vérifier la collecte.

## 3. Tableau privé, puis ouverture restreinte

- Conserver la ressource et la carte du plan d’origine. Déclarer le module supplémentaire sous une URL versionnée. Sur une copie privée, changer seulement le type et ajouter le bloc facultatif décrit dans [Maison](EV-MAISON.md). Ne toucher à aucun fichier de la [PR #40](https://github.com/smornierHA/ha-board/pull/40).
- Vérifier le retour au plan, les pièces, le zoom, l’éditeur, les thèmes et quatre onglets sur ordinateur, tablette et iPhone. Vérifier le fonctionnement du plan si l’API est indisponible. Tester les droits avec un administrateur, un lecteur désigné autorisé à lire tous les capteurs et un compte refusé. Un lecteur ne doit recevoir ni destinataire ni action et ne peut pas écrire, même par requête directe.
- Rejouer les corrections, conflits et exclusions uniquement sur une base d’essai. Sur la base réelle, la première recharge naturelle valide l’intervalle des remontées, les fins reçues tardivement et les coûts. Ne pas assimiler un gain de batterie à une mesure à la prise.
- Valider les destinataires, le créneau local, les douze choix et la confidentialité par les aperçus locaux. Vérifier les deux sessions proches et le changement de cible. Ouvrir la vue principale seulement après validation de la copie privée.

## 4. Téléphone et retour arrière

L’envoi réel nécessite un mandat distinct, une version de transport revue et un essai sur un seul appareil autorisé. Vérifier la correspondance compte et appareil, la réception, l’écran verrouillé, les permissions et l’expiration de la réponse. Ne pas réémettre les anciens aperçus. Une dérogation ne règle jamais la voiture. Voir [le protocole iPhone](EV-IPHONE.md).

En cas de régression visuelle, restaurer la carte initiale, puis retirer uniquement la ressource ajoutée après vérification de ses usages. En cas de défaut serveur, préserver d’abord une copie cohérente du registre le plus récent et les préférences privées. Rétablir le répertoire vérifié de 0.4.0, conserver la même entrée et le registre compatible, contrôler la configuration puis redémarrer selon le mandat de retour. Vérifier les compteurs, les révisions, l’écoute, Recorder et Maison. Ne jamais écraser de nouvelles observations avec une ancienne sauvegarde. En cas de corruption, isoler les deux copies et rapprocher les événements avant toute restauration.
