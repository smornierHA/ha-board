## Plan · programmes individuels du 17 décembre 2026

Après installation, contrôler le premier changement volontaire sur deux écrans puis la première trace à échéance. Revoir les chevauchements saisonniers quand le soleil se décale, les retours d’état indépendants et les programmes tiers avant toute nouvelle bascule. Prévoir une synchronisation contrôlée des autorisations lors des ajouts de lampes ou de scènes.

## Plan · horaires partagés du 16 décembre 2026

Vérifier sur les prochaines traces le réveil, le coucher, le décalage solaire, les extinctions et l’absence de double déclenchement à minuit. À la première modification souhaitée, comparer le résultat sur deux écrans. Conclure séparément les deux essais à blanc. Avant toute bascule avec présence, vérifier les faux positifs, les périodes sans mesure, l’affectation des lampes et le respect des usages manuels. Pour les équipements MQTT à état supposé, exiger un retour indépendant et un lien opérationnel avant d’automatiser.

## Plan · plages natives du 14 décembre 2026

Contrôler le premier coucher, l’arrêt de minuit et le cycle matinal sur les traces natives. Vérifier le retour en soirée, la conservation des usages manuels, les jours sans école et les sources indisponibles. L’observation indépendante se poursuit sans bascule de ses commandes. Recalibrer le décalage solaire après comparaison en conditions saisonnières différentes.

## Plan · préférences du 13 décembre 2026

Conserver la priorité lumière, pièce puis maison lors de la duplication d’une vue. Pour étendre les frises à d’autres lumières, valider d’abord leur vraie source horaire. Une observation à blanc ne doit jamais être présentée comme une programmation active. À chaque évolution du tiroir, vérifier les écrans étroits, la restauration du YAML et l’isolation des comptes.

## Plan · frise et observation du 13 décembre 2026

Après sept jours, comparer les paires solaires complètes, les transitions du matin, les rappels de scène et les échéances indépendantes. Qualifier les périodes sans mesure. La frise est en production. Vérifier le retour d’état à la prochaine extinction programmée. Toute migration des automatismes nécessite une validation explicite après le bilan. Aucun changement de pilote à la fin de l’essai.

## Plan · personnalisation du 13 décembre 2026

Vérifier la parité entre les accès à une même pièce après duplication d’une carte. Lors des recettes, ouvrir les pièces depuis leur fiche ou le bouton « Explorer la pièce ». Vérifier les zones de clic proches des repères sur des appareils simulés. Préserver la navigation au clavier et les préférences de dépliage pendant les changements d’état.

## Plan · commandes par pièce du 13 décembre 2026

Pour chaque nouvelle pièce, vérifier les associations de zone, les groupes et les exceptions de visibilité avant de reprendre le modèle. Après une mise à jour, contrôler les pièces sans ouvrant, à volet unique et à plusieurs volets, la reconnexion des groupes, les scènes et les alertes par pièce. Comparer les raccourcis personnels et la vue du plan sur un écran étroit.

## Programmation et contrôle des commandes · 13 décembre 2026

Après une mise à jour, rejouer les suites du plan et les tests Python avec les dépendances verrouillées. Vérifier une échéance réelle dans les traces et l’historique de la prise, puis le passage au prochain allumage. Contrôler l’affichage après reconnexion et lors du retrait saisonnier de la prise. La distribution HACS suit son propre calendrier.

## Plan — suivi des lumières du 12 décembre 2026

La suite `tests/home-plan-room-groups.mjs` rejoint les contrôles de la carte sur les demandes de fusion. À chaque mise à jour du frontend Home Assistant, vérifier aussi dans l’application mobile que le panneau reste ouvert au changement de minute et qu’un équipement absent réapparaît sans recharger le plan.

## Plan — cadrage adaptatif du 31 octobre 2026

Le candidat autonome **0.17.0-rc.2** est installé. Le modèle privé de pièce reçoit les deux cotes utilisateur corrigées et un cadrage plus plongeant. L’option `camera.fit` adapte le cadrage initial à la largeur de la vue en conservant le sol et les attaches d’équipements dans le cadre ; le zoom manuel et Recentrer restent disponibles. Le calcul est mémorisé par scène, cadrage initial et dimensions, sans nouveau timer ni abonnement. L’éditeur expose Adapter le cadrage à l’écran. Trois suites ciblées passent ; contrôle privé jour/nuit, 2D/3D, largeurs 320/390/1150, taille mobile constante et réinitialisation du cadrage réussis. Quatre fichiers natifs relus, sept liens de configuration actualisés, delta exact et 43 autres ressources conservées. Les groupes, commandes et visibilités personnelles sont préservés. Les preuves inchangées du lot précédent sont réutilisées ; aucune commande physique, fusion, CI ou release HACS. Preuve : `evidence/home-plan-room-framing-2026-10-31.json`.

## Plan — objets directs, médias et comptes PC du 31 octobre 2026

## Plan — groupes de pièce et modèle coté du 31 octobre 2026

Le candidat autonome **0.17.0-rc.1** est installé. La synthèse de pièce montre trois compteurs et ouvre les fiches natives ; les blocs de commande utilisent les groupes explicitement choisis, avec engrenages et positions rapides. Un groupe n’est ciblé que si tous ses membres sont connus par l’expansion complète et correspondent à la portée retenue ; exclusions et politiques de course conservent le chemin individuel. Les repères de défaut attachés reprennent le pictogramme d’équipement avec compteur. Le renderer ajoute le spot sur trépied, la liseuse à pince et des couleurs de consoles ; les cotes et positions réelles restent privées. Douze suites locales passent, dont 14 groupes navigateur ; les deux scènes privées et la galerie sont contrôlées. Quatre fichiers natifs relus à l’identique, delta exact et 43 autres ressources conservées. Les sections personnelles et leurs utilisateurs PC sont préservés ; aucune nouvelle création de compte ou action physique. Pas de fusion, release HACS ni recette réelle iOS. Preuve : `evidence/home-plan-room-groups-2026-10-31.json`.


Le candidat autonome **0.16.0-rc.1** remplace les filtres et le rail caché par une grille directe de tous les objets associés. Les cartes personnelles démarrent en 3D dans des sections de deux colonnes, placées avant les autres blocs pour leurs utilisateurs. Un assistant administrateur temporaire prépare les comptes dédiés : la création et l’association attendent la saisie explicite des mots de passe dans Home Assistant. Aucun compte réel ni mot de passe n’est créé automatiquement. Le renderer prend en charge les fonds de bibliothèque et les cases réservées ; modèle, illustration et quatre photos privées sont raccordés sans données domestiques dans Git. Installé : neuf fichiers relus à l’identique, delta natif exact et 43 autres ressources conservées. Les comptes attendent toujours les mots de passe ; aucune création réelle ni recette iOS n’est revendiquée. Preuve : `evidence/home-plan-room-setup-2026-10-31.json`.

## Plan — confort mobile et médias du 31 octobre 2026

Le candidat autonome **0.15.0-rc.1** conserve la taille du visuel lors de la sélection mobile, avec commande en dessous. Les objets sont triés par catégorie dans une seule ligne défilante ; la vignette se parcourt indépendamment de l’ouverture d’une pièce. Les réglages lumière passent dans l’en-tête du bouton et les badges attachés aux ouvrants montrent un compteur lisible. L’application Art courante prévaut sur un attribut de statut contradictoire ; les alias multimédias partagent un seul équipement dans le plan. Ajoute deux silhouettes de consoles génériques, ajuste les modèles privés et rapproche légèrement le cadrage. Les intégrations complémentaires sont conservées, sans renommer ni supprimer leurs entités. Code/fixtures publics, photos, géométrie et associations domestiques privées. Installé : cinq fichiers relus à l’identique, delta natif exact et 43 autres ressources conservées. Les deux cartes personnelles sont actualisées. Aucun essai physique iOS, fusion ou release HACS revendiqué. Preuve et limites : `evidence/home-plan-mobile-media-2026-10-31.json`.

## Plan — commandes, signalements et pièces du 30 octobre 2026

Le candidat autonome **0.14.0-rc.1** unifie l’état et les commandes multimédias avec une source canonique et un passage explicite en mode Art. Les signalements s’attachent aux repères existants ou utilisent l’icône de l’appareil absent ; les consommables à états présent/confirmé/absent sont raccordés par règles privées. Le clic des pièces suit leur vrai contour, sans collision des rectangles ; le détail chauffage retourne à toutes les commandes et chaque lumière possède un accès séparé aux réglages. Une vue de pièce dédiée démarre directement en 3D pour les cartes personnelles, sans dépendre de l’accès aux registres. Le renderer ajoute un sofa, un lit sans tête optionnelle et des décors stylisés, conserve les fenêtres/volets avec les murs masqués et rend les écrans actifs lisibles sur leurs deux faces. Le modèle privé secondaire est recalé d’après les photos et descriptions ; la capture numérotée mentionnée n’était pas jointe. Tests purs et navigateur, contrats existants, rendu privé et configuration dédiée sans accès registre réussis. Installé : quatre fichiers relus, delta natif vérifié, deux cartes personnelles ajoutées et 43 autres ressources conservées. Données domestiques privées ; aucune commande physique, fusion, release HACS ou recette réelle des comptes enfants revendiquée. Preuve : `evidence/home-plan-refinements-2026-10-30.json`.

## Plan — deuxième pièce et détails du 30 octobre 2026

Le candidat autonome **0.13.0-rc.1** ajoute les primitives génériques ruban LED, bibliothèque à cases et purificateur vertical. Le modèle privé de la pièce pilote corrige trois détails sans déplacer les autres objets ; une seconde pièce reçoit ses vues 2D/3D, deux fenêtres et volets indépendants et douze associations natives vérifiées. Les scènes conservent éclairage solaire/local, sélection directe, édition des meubles et repères, cadrage et animations bornées. Les touches consécutives de placement lisent désormais la position enregistrée plutôt que celle du dernier dessin. Tests des nouvelles primitives, éclairage, interactions/éditeur et contrats existants réussis ; deux scènes privées sur quatre largeurs. Installé : quatre fichiers et configuration relus, seule ressource du plan actualisée et 43 autres conservées. Code et fixtures fictives publics ; photos, contours et associations domestiques privés. Preuve : `evidence/home-plan-room-expansion-2026-10-30.json`. Pas de fusion, release HACS ni recette physique iOS revendiquée.

## Plan — lumière et définition du 30 octobre 2026

Le candidat autonome **0.12.0-rc.1** remplace l’éclairage fixe par une ambiance suivant le soleil HA et la position du volet. Les sources actives projettent couleur et intensité sur les surfaces proches, avec davantage de contraste dans l’obscurité. Les groupes de même entité sont dédupliqués, les sources sont limitées à huit et les états inconnus restent neutres. La définition du dessin et des ombres augmente sur ordinateur, avec un budget graphique tactile conservé ; les changements de densité d’écran sont suivis sans timer. Aucun polling ni abonnement HA ajouté. Tests purs, comparaison des pixels jour/nuit/volet/RGB/intensité, budgets, sélection/placement, 17 groupes existants et nettoyage réussis. Installé : deux fichiers relus, ressource remplacée en place et seul lien de guide modifié ; modèles, positions, associations et 43 autres ressources conservés. Code public, données domestiques privées. Preuve : `evidence/home-plan-lighting-2026-10-30.json`. Pas de fusion, release HACS ni recette physique iOS revendiquée.

## Plan — placement des équipements du 30 octobre 2026

Le candidat autonome **0.11.0-rc.1** ajoute l’écran natif **Équipements 2D** : tous les repères représentés sont visibles, sélectionnables par carte ou liste, déplaçables à la souris/au doigt, au clavier (5 cm, Maj 1 cm) ou par coordonnées. Leur position 2D est enregistrée indépendamment des meubles et des attaches de sélection 3D ; un bouton rétablit le suivi automatique de l’objet. Annulation, rechargement et conservation du zoom sont vérifiés, sans commande d’appareil. Le modèle privé masque aussi le dressing entier depuis l’arrière. Tests existants, contrat de placement et essai tactile simulé réussis, formats 320–1150 px et nettoyage contrôlés. Trois fichiers natifs et configuration relus, 43 autres ressources et positions existantes conservées. Code/fixtures publics, données domestiques privées ; preuve `evidence/home-plan-markers-2026-10-30.json`. Aucune fusion, release HACS ou recette physique iOS revendiquée.

## Plan — cadrage et vue initiale du 30 octobre 2026

Le candidat autonome **0.10.0-rc.1** masque entièrement les murs proches de la caméra et simplifie la scène privée en retirant les pans mansardés. Le cadrage 2D est centré sans découpe, avec commandes en haut à droite et chaise proportionnée ; le zoom 3D initial est distinct du zoom 2D et conservable dans l’éditeur. Chaque pièce peut choisir Illustration, Plan 2D ou Vue 3D à l’ouverture, avec repli si la représentation manque. Les corrections de dressing et de retour lumineux sont dans le modèle privé. 17 groupes existants, sélection/occlusion, comparaison mur masqué contre scène sans mur, trois vues initiales, édition, animations et nettoyage contrôlés ; cadrage privé sur quatre largeurs. Trois fichiers natifs et configuration relus, 43 autres ressources et positions conservées. Code public fictif ; géométrie, photos et associations privées. Preuve : `evidence/home-plan-framing-2026-10-30.json`. Pas de fusion, release HACS ni recette physique iOS revendiquée.

## Plan — reconstitution et murs adaptatifs du 30 octobre 2026

Le candidat autonome **0.9.0-rc.1** ajoute l’effacement des murs selon l’angle de caméra, avec retour aux murs pleins. La sélection GPU traverse les parois effacées et respecte les murs opaques. Les écrans de bureau séparés affichent un jeu spatial original lorsque leur signal PC est actif, indépendamment de l’éclairage et de la TV ; rendu commun borné à 10 images/s, interrompu hors visibilité, en édition et en réduction des animations. Le modèle privé est recalé sur huit nouvelles photos : façade, mansarde, mobilier et motifs lumineux. Les dimensions restent une reconstitution visuelle. Code et fixtures fictives publics ; photos, géométrie et associations domestiques privées. Installation ciblée et preuve dans `evidence/home-plan-photo-layout-2026-10-30.json`. Pas de fusion, release HACS ni recette physique iOS revendiquée.

## Plan — objets interactifs et éditeur de pièce du 30 octobre 2026

Le candidat autonome **0.8.0-rc.1** sélectionne directement la géométrie des objets en 3D, sans pictogrammes flottants. Ajoute un éditeur de pièce natif accessible après le choix du niveau et de la pièce : déplacement en 2D, groupes, clavier, dimensions, rotation, couleur, cadrage, associations et états actifs. Les écrans du PC et la lampe restent indépendants ; une détection réseau conserve son libellé de détection, sans prétendre mesurer l’alimentation. L’écran TV affiche une animation originale de style manga, bornée à 10 images/s, arrêtée hors visibilité et en réduction des animations. Le mobilier et la fenêtre sont reconstruits dans le modèle privé selon l’annotation et les photos. Code et tests fictifs restent publics ; photos, annotation, géométrie et associations domestiques sont exclus de Git. Pas de release HACS ni fusion ; installation ciblée et preuve dans `evidence/home-plan-objects-2026-10-30.json`.

# Roadmap HA-BOARD — base candidate validée v0.2.0-rc.1

## Plan — alignements et activation du chauffage du 29 octobre 2026

Le candidat autonome **0.6.0-rc.2** reprend le format de vignette du premier niveau sans réduire le plan existant. Boutons et jauges du second niveau sont espacés selon la référence du premier ; les placards sont alignés aux murs et aux baies, avec quatre vantaux pour les deux grands et deux pour les autres. Une cloison séparative manquante est rétablie dans le modèle privé. Le mode HVAC définit l’activation : **Chauffage = Activé**, **off = Éteint** ; l’activité est séparée (**En chauffe / Au repos**). Le profil STOP ne désactive pas un thermostat en mode Chauffage et ne crée plus de fausse alerte. Les commandes natives Chauffage/Éteint sont directement accessibles ; les profils distincts restent dans un volet secondaire. L’aperçu compte activés et en chauffe séparément. Les consignes demandées et confirmations natives restent distinctes. Dix-sept groupes navigateur locaux réussis, dont trois privés ; 14 groupes fictifs pour la CI existante. Géométrie, images et identités réelles restent hors Git public. Miniatures des volets et réglages des appareils conservés. Installé de façon ciblée : trois fichiers et configuration relus, 43 autres ressources conservées. Aucune commande réelle envoyée ; chargement utilisateur de cette révision non encore vérifié. Preuve : `evidence/home-plan-alignment-2026-10-29.json`.

## Plan — chauffage par pièce du 29 octobre 2026

Le candidat autonome **0.6.0-rc.1** ajoute le chauffage aux pièces équipées : température ambiante, consigne et activité signalée sur le plan ; thermostat compact, profils natifs et aperçu du niveau. La commande collective est repliée et exige un choix puis Appliquer. Les consignes demandées restent distinctes du retour HA ; confirmation native, absence de retour après 15 s, bornes/pas, indisponibilité, erreurs partielles et nettoyage sont gérés. Une chauffe n’est jamais déduite du mode ou de la différence de température ; un retour Arrêt + chauffe est signalé à vérifier. Six zones natives sont raccordées. Dix-sept groupes navigateur locaux et contrats purs réussissent sur doubles ; 14 groupes fictifs sont exécutables en CI. Installé de façon ciblée : deux fichiers et configuration relus, 43 autres ressources conservées. Géométries, positions, volets, premier niveau et automatismes conservés ; aucune consigne réelle modifiée. Chargement utilisateur et réponse physique non revendiqués. Preuve : `evidence/home-plan-climate-2026-10-29.json`. Aucune fusion/release HACS.

## Plan — corrections de géométrie du 29 octobre 2026

Le candidat autonome **0.5.0-rc.2** applique les corrections annotées par l’utilisateur au modèle privé du second niveau : passages, double porte coulissante, placards intégrés, deuxième escalier, garde-corps fin, façade et suppressions de faux murs/traits. L’annotation utilisateur prime sur le permis ancien. Une option générique `shutter_offset` place les barres de progression des volets du côté extérieur choisi ; son absence préserve la convention existante. Positions d’équipements, associations, miniatures et premier niveau sont conservés. Quatorze groupes navigateur locaux réussis, dont le contrat fictif de progression hors mur ; aucun appareil réel actionné. Deux nouveaux fichiers et configuration relus après installation ciblée ; 43 autres ressources inchangées. Capture utilisateur de cette révision non encore reçue. Géométrie et annotation exclues du dépôt public. Preuve : `evidence/home-plan-geometry-2026-10-29.json`. Aucune fusion ni release HACS.

## Plan — niveaux et repères compacts du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.5.0-rc.1** ajoute plusieurs plans dans une même carte, avec sélection du niveau, commandes et placement séparés. Les repères d’appareil et de lumière passent à 24 px, pictogramme de 14 px et cible tactile de 44 px ; les repères sans rapport avec le focus s’atténuent. Le modèle du second niveau vient du plan fourni, avec contacts, volets, zones natives et cinq illustrations ; tous ces éléments domestiques restent privés. Les températures de chauffage utilisent explicitement `current_temperature`, jamais la consigne. Les diagnostics pertinents suivent le niveau affiché en périmètre plan. Les illustrations de volets/écran, positions existantes et suivi natif de récupération sont conservés. Quatorze groupes de preuves navigateur locaux réussissent, dont deux privés ; douze groupes fictifs sont désormais raccordés au workflow CI existant, avec Playwright Core verrouillé. Installé sur l’accueil : 19 fichiers et configuration relus, 43 autres ressources inchangées. Aucun équipement physique commandé ; chargement de cette révision dans l’app utilisateur non revendiqué. Preuve : `evidence/home-plan-levels-2026-10-29.json`. Aucune fusion ni release HACS.

## Plan — récupération et repères d’appareil du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.4.0-rc.1** lit un suivi natif persistant de récupération : fin de programme puis ouverture réelle ultérieure de la porte, sans réapparition après reconnexion. Deux sources programme/porte vérifiées sont raccordées ; un appareil sans porte disponible reste hors de cette automatisation. Les signalements d’un même appareil partagent un seul repère, coloré selon le plus prioritaire, avec compteur et détail ordonné ; filtres indépendants et piles dédupliquées restent distincts. **Piles** devient une catégorie dédiée. Repères déplaçables, masqués sans signalement et accessibles au placement ; activité discrète et illustrations conservées. Géométrie, photos, états et identités domestiques restent privés. Automatisations créées et relues ; contrats purs et banc navigateur local sur services simulés, 12 groupes réussis. Module installé sur l’accueil, fichiers et configuration relus à l’identique ; une carte/ressource actualisée et 43 autres ressources conservées. Aucun appareil physique commandé, chargement utilisateur de cette révision et cycle complet non revendiqués. Preuve : `../evidence/home-plan-collection-2026-10-29.json`. Aucune fusion/release HACS. Voir `HOME-PLAN-COLLECTION.md` et `HOME-PLAN.md`.


## Plan — usages tactiles et tâches du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.3.0-rc.2** sépare les cycles terminés dans **À récupérer**, conserve **Entretien** pour piles/filtres/consommables, et exclut les robots sur leur base du compteur actif. Lumières et Ouvertures mettent en évidence les pièces équipées même au repos. Les lumières se commandent par pièce ou niveau ; les autres niveaux suivent les associations natives HA. Retour haptique natif à l’envoi d’une action, distinct en cas d’échec, sans rafale par lampe pour un groupe ; recette physique iOS non revendiquée. Une association de zone est corrigée, la flèche de baie retirée, les illustrations et positions conservées. Tests purs et 11 groupes navigateur sur services simulés réussis. Géométrie et identités domestiques restent privées. Installé sur l’accueil ; module, modèle, guide et configuration relus à l’identique, 43 autres ressources conservées. Chargement de cette révision et vibration physique à confirmer dans l’app utilisateur. Preuve : `../evidence/home-plan-actions-2026-10-29.json`. Aucune fusion ni release HACS.


## Plan — signalements du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.3.0-rc.1** organise les priorités, la maintenance et les informations d’activité par équipement, pièce et niveau. Les détecteurs au repos sont masqués sur le plan ; un mode Art confirmé n’est pas une TV en service. Jauges et centrage des icônes corrigés, illustrations des volets conservées et préférence consignée. Les positions modifiées par l’utilisateur sont préservées. Géométrie, associations et règles domestiques restent privées. Un seul appareil change de zone conformément à la demande. Contrats purs raccordés au workflow existant et banc navigateur local sur services simulés ; aucun moteur actionné. Voir `HOME-PLAN.md` et la preuve du lot. Pas de changement du package HACS, fusion ou release.

## Plan familial — améliorations du 29 octobre 2026

Le retour utilisateur confirme le chargement du premier candidat et précise les corrections de géométrie/repères. Le candidat autonome **0.2.0-rc.2** ajoute le placement visuel des repères existants, les lumières sur le plan, les volets groupés par pièce/niveau, le traitement distinct des écrans avec limite de course, les équipements regroupés par appareil et la sélection explicite de température ambiante. Les icônes sont natives HA. Les originaux, géométrie et bindings domestiques restent hors Git public. Tests navigateur sur bundle figé et services simulés ; aucune commande physique de test. Installé sur la carte existante ; nouveaux fichiers et configuration relus à l’identique. Capture native expirée après 25 secondes, nouvelle recette utilisateur et mouvements physiques non revendiqués. État et limites : `HOME-PLAN.md`, preuve datée du lot. Le package HACS courant, les autres composants et les associations globales ne sont pas modifiés.

## Plan familial — 25 octobre 2026

Première carte native préparée, testée et installée comme candidat autonome `0.1.0-rc.2` après les corrections utilisateur. Les états réels, actions, associations de zones et éditeur visuel sont intégrés. Étape courante : confirmer l’affichage et l’usage depuis le navigateur utilisateur ; les commandes physiques ne sont pas exécutées par le banc de tests. Stabiliser ensuite le lot et sa CI portable avant toute fusion ou distribution HACS. La commande d’une porte reste distincte de son état physique. Aucun autre module distribué n’est modifié.

La distribution courante `v0.2.0-rc.1` ajoute la météo et conserve Personnes `v0.1.2-rc.1` octet pour octet. Elle est publiée, installée, chargée et sa [recette HA ciblée est confirmée le 9 septembre 2026](https://github.com/smornierHA/ha-board/pull/16#issuecomment-5602950067). Localisation #8 et météo #12 sont clos ; **Garage #13 est préparé pour revue**, puis Portail #14 reste hors périmètre.

## Avant une éventuelle promotion stable

| Priorité | Résultat attendu | Critère de fin |
|---|---|---|
| S1 | Chargement navigateur confirmé | confirmation utilisateur du 9 septembre après rafraîchissement forcé, rapprochée des contrôles techniques du bundle |
| S2 | Éditeurs réels vérifiés | ouverture, modification, sauvegarde et réouverture pour les deux cartes |
| S3 | Matrice visuelle minimale | refresh/navigation desktop + mobile, clair + sombre, résultats consignés |
| S4 | Retour arrière éprouvé | downgrade HACS exécuté, ou fallback original exécuté et limites motivées |
| S5 | Décision stable | revue des preuves ; nouveau SHA/tag stable distinct si décision positive |

S1 et la recette ciblée du correctif sont confirmés. Les preuves S2–S4 ne sont pas déduites de ce seul retour ; elles restent à compléter avant une éventuelle décision S5. Aucune promotion stable n’est incluse dans cette clôture.

## Lots issus de #6

L’inventaire du 9 septembre est consigné dans les tickets dédiés. Ordre de migration retenu : **M2 météo [#12](https://github.com/smornierHA/ha-board/issues/12) → M4 garage [#13](https://github.com/smornierHA/ha-board/issues/13) → M3 portail SIP [#14](https://github.com/smornierHA/ha-board/issues/14)**. Chaque lot reprend son inventaire et préserve les options réellement configurées ; aucune installation ou commande physique n’est déduite de cette préparation.

### M1 — Maintenance des deux cartes du POC

- Objectif : traiter uniquement les défauts ou améliorations démontrés de Person History Map et Person Rich Card, sans réécrire la base fonctionnelle.
- Dépendances : `v0.1.2-rc.1`, API frontend native, HACS Dashboard, types YAML existants, composants natifs réellement utilisés.
- Sources à inventorier au démarrage : issue et captures expurgées, versions Core/frontend/HACS, ressources actives, configuration fictive équivalente, code `src/candidate`, bundle installé, CARDS/ACCEPTANCE, originaux et empreintes.
- Invariants/recette : historique, filtres multiples et Tous/aucun, couleurs, Memoji, batteries iOS/charge, localisation, navigation, éditeurs, sauvegarde/réouverture, froid/retry, mobile/thèmes et plusieurs instances.
- Migration/rollback HACS : release SemVer proportionnée depuis le SHA intégré, mise à jour avec ressource unique, version navigateur relue ; downgrade vers la version antérieure validée du lot (actuellement `v0.1.1-rc.1`) ou fallback des deux originaux, sans double chargement.

État du correctif post-installation : `v0.1.2-rc.1`, publié, installé, chargé et accepté en recette ciblée, retire de Person Rich les trois éléments techniques signalés par l’utilisateur, conserve zone → ville seule comme libellé, garde l’adresse distincte lorsqu’elle est cohérente et préserve les contrôles temporels internes sans avertissement visible. Person History Map reste inchangée.

L’ancien U3 de #8 (« adresse dans les bulles historiques natives ») est **écarté par décision utilisateur, sans être déclaré livré**. Aucun prototype supplémentaire n’est à lancer. Son remplacement est le backlog [#10](https://github.com/smornierHA/ha-board/issues/10) : graphe historique combinant durée et position (zone ou adresse historique) dans chaque vignette Person Rich. #10 reste un lot séparé et n’est pas développé dans `0.1.2-rc.1`.

### M2 — Carte(s) météo — #12 clos

- Objectif : inventorier puis intégrer le ou les composants météo réellement visés ; aucune ressource n’est choisie avant cet inventaire.
- Dépendances : entités/providers météo observés, éventuels composants frontend, licences, assets, services et stratégie de rafraîchissement. Charger les dépendances optionnelles sans pénaliser les cartes Personnes.
- Sources à inventorier au démarrage : dashboard/configuration expurgés, liste des ressources et versions, dépôts/licences upstream, options visuelles, usages desktop/mobile, commandes éventuelles, original de chaque composant et SHA256.
- Invariants/recette : informations météo existantes, unités/localisation, prévisions et alertes réellement utilisées, états unavailable, éditeur visuel complet, thèmes, responsive, froid/navigation, absence d’appel ou ressource dupliqué.
- Migration/rollback HACS : décider un composant ou groupe justifié après inventaire ; conserver les originaux, migrer une ressource à la fois, vérifier le bundle installé et permettre downgrade/fallback par composant.

### M3 — Carte portail

- Objectif : intégrer la carte portail en préservant affichage et commandes existantes, sans déclencher d’action physique lors d’une recette documentaire.
- Dépendances : composant actuel, entités et scripts HA, SIP/appel, webhook `answered_by`, navigation et droits de service ; endpoints/identifiants restent hors Git.
- Sources à inventorier au démarrage : code/original/SHA256, YAML expurgé, liste des entités/services/automatisations consommateurs, versions HA/HACS, dépendances SIP, procédures de commande manuelle et preuves privées ciblées.
- Invariants/recette : préservation de `call_buttons_mode` configuré (`contextual` observé, `always` disponible), destinataires/configuration fictifs, statut/retour d’appel, confirmation et erreurs, clavier/tactile, éditeur, thèmes/mobile, commandes mockées puis essai réel séparément autorisé.
- Migration/rollback HACS : release isolée, configuration/endpoints injectés hors bundle, ressource unique, vérification sans commande réelle puis recette autorisée ; downgrade ou réactivation de l’original avec empreinte.

### M4 — Carte garage

- Objectif : intégrer la carte garage sans altérer les garde-fous des ouvertures ni les retours d’état.
- Dépendances : composant actuel, entités porte/mouvement/allée, scripts/services, permissions et protections contre double commande.
- Sources à inventorier au démarrage : original/SHA256, configuration expurgée, consommateurs, états et transitions, icônes/assets/licences, version HA/HACS et procédure de récupération.
- Invariants/recette : préservation de `show_motion_badge` configuré (`false` observé) et du feedback mouvement lorsque l’option est activée, dernière personne si source fiable, icône allée, états inconnu/indisponible, commandes protégées/idempotentes, éditeur, mobile/thèmes ; tests simulés avant toute commande réelle explicitement autorisée.
- Migration/rollback HACS : release par composant, une ressource active, vérifier version et transitions ; downgrade ou restauration de l’original/configuration sauvegardée, puis contrôle d’état sans action physique non mandatée.

État de préparation #13 : candidat `0.3.0-rc.1` / composant 1.1.0 sur PR draft dédiée. G1, réponses tardives, Lit incorporé, éditeur, tests simulés, comparaison visuelle fictive et plan trois modules sont inclus. La ressource Garage locale doit être replacée après Personnes avant son activation HACS afin que Personnes reste la première ressource du namespace lors des mises à jour futures. Aucune fusion, publication, installation, ressource HA ou commande physique n’est incluse dans cette étape.

## Règles communes aux lots

Préserver originaux et SHA256 avant modification, données privées hors Git, exemples fictifs, identités et fonctions existantes. Chaque carte conserve éditeur visuel, catalogue, nom sans version, `documentationURL` et bouton HACS. Tester le bundle réellement installé, les dépendances optionnelles et l’absence de doublons/imports manquants. Release/artefact proviennent du SHA intégré et chaque migration dispose d’un rollback ciblé.

Les lots sont séparés par composant ou groupe justifié. Un ajout de carte appelle normalement une version mineure ; un correctif compatible peut être un patch. La décision finale suit le delta réel. La maintenance mensuelle du socle existe déjà et n’est pas dupliquée.

Le chantier MAP/Core, Livebox (`smornierHA/hass-livebox-component`, branche `livebox-l2.17c`), NAS et Frigate restent séparés.

## Clôture du pilote météo #12 — 9 septembre 2026

- PR #16 fusionnée ; `v0.2.0-rc.1` publiée depuis `a9c885419cea031fb307623076100b04feb78e98`, CI intégrée réussie.
- HACS et bascule exécutés ; [recette native ciblée confirmée](https://github.com/smornierHA/ha-board/pull/16#issuecomment-5602950067). W1, éditeur, provenance et notices traités ; bundle Personnes inchangé.
- [Migration et rollback ciblés](HACS.md#migration-météo-020-rc1) : conserver Personnes avant météo, une ressource par module. Rollback disponible, non exécuté.
- Documentation de distribution à aligner avant publication ; informations HACS et recette à relire après déploiement selon [HACS.md](HACS.md#documentation-à-chaque-livraison).
- Suite : #13 Garage puis #14 Portail. #10 reste au backlog ; aucune adoption complète du socle RC.8.
