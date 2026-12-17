## Plan · programmes individuels du 17 décembre 2026

Le module autonome **0.18.0-rc.8** remplace les blocs fixes par un éditeur partagé par lumière. Les règles natives gardent la main tant que personne ne personnalise la cible. La collection de programmes et les calendriers restent dans Home Assistant. La distribution HACS ne change pas.

## Plan · horaires partagés du 16 décembre 2026

La version autonome **0.18.0-rc.7** centralise les heures et les activations dans les assistants Home Assistant. Chaque navigateur garde ses choix d’affichage. La frise distingue programme et état observé. Un essai de présence indépendant n’agit sur aucune lampe. Le dépôt public accueille les sources, des profils fictifs et une preuve expurgée. Les associations d’appareils, agendas réels, captures et journaux restent privés. La distribution HACS ne change pas.

## Plan · plages natives du 14 décembre 2026

La version autonome **0.18.0-rc.6** lit les plages datées de plusieurs lampes sans dépendre de leur marqueur. Le dépôt public accueille le générateur et un profil fictif pour les règles natives. Les identifiants domestiques, les horaires de la famille, les exports de flux et les journaux restent privés. La distribution HACS ne change pas.

## Plan · préférences du 13 décembre 2026

Le candidat autonome **0.18.0-rc.5** sépare les préférences du navigateur de la configuration Lovelace de référence. Les trois portées partagent uniquement des réglages d’affichage. Les comptes, réglages réels et captures de production restent exclus du dépôt public. Distribution HACS inchangée.

## Plan · lumière et horaires du 13 décembre 2026

La version autonome **0.18.0-rc.4** installée en production affiche une frise jour et nuit à partir du programme ou d’une échéance datée. L’essai comparatif natif reste indépendant de la carte. Le dépôt public reçoit un modèle fictif et les tests. Les identifiants domestiques, la configuration géographique, les heures d’observation et les journaux réels restent privés.

## Plan · ordre des commandes du 13 décembre 2026

La version autonome **0.18.0-rc.3** permet de choisir l’ordre des blocs par pièce en YAML et dans l’éditeur Lovelace. Les cartes sans préférence conservent leur présentation. Le dépôt public contient les sources de la carte et des exemples fictifs. L’inventaire réel et les historiques restent privés.

## Plan · commandes par pièce du 13 décembre 2026

La version autonome **0.18.0-rc.2** harmonise l’affichage des pièces du plan et des vues dédiées, y compris les scènes interactives. Les règles de visibilité des cartes personnelles sont conservées. Les équipements réels et les données de présence restent dans Home Assistant.

## Plan · commandes compactes du 13 décembre 2026

Le module autonome **0.18.0-rc.1** est installé. Une pièce peut reprendre les mêmes commandes depuis le plan ou une sous-vue Lovelace. Home Assistant conserve les horaires et applique un report unique de trente minutes. Les exemples du dépôt sont fictifs. La distribution HACS ne change pas.

## Plan — suivi des lumières du 12 décembre 2026

Le candidat autonome **0.17.0-rc.3** est installé. Une lumière peut afficher le texte d’un capteur et se retirer du plan lorsque son état ou celui du capteur est indisponible. Le calcul du prochain événement et la commande horaire restent dans Home Assistant. Les associations et la géométrie réelles restent privées. Voir `docs/HOME-PLAN.md` et `docs/STATUS.md`.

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

## Météo — reprise limitée du 29 octobre 2026

Le candidat autonome **0.4.0-rc.3** corrige une amplification reproductible des tentatives après échec de l’abonnement quotidien : reprise au prochain état HA après 30/60/120/240/300 secondes, remise à zéro à la reconnexion ou au changement de source. Aucun timer supplémentaire ; nettoyage existant conservé. Source iOS figée reprise du module effectivement installé, sans changement visuel ; source historique corrigée également. 22 contrats historiques, trois groupes de reprise et contrôle du plan sur 1 000 états / 100 cycles réussis sur doubles. Ce défaut ne prouve pas la cause de la saturation mémoire observée. Installé : fichier relu à l’identique, ressource météo existante actualisée, 43 autres ressources conservées. Le chargement dans les clients déjà ouverts reste soumis au rechargement de leur vue. Preuve : `evidence/weather-backoff-2026-10-29.json`.

# Projet HA-BOARD

## Plan — alignements et activation du chauffage du 29 octobre 2026

Le candidat autonome **0.6.0-rc.2** reprend le format de vignette du premier niveau sans réduire le plan existant. Boutons et jauges du second niveau sont espacés selon la référence du premier ; les placards sont alignés aux murs et aux baies, avec quatre vantaux pour les deux grands et deux pour les autres. Une cloison séparative manquante est rétablie dans le modèle privé. Le mode HVAC définit l’activation : **Chauffage = Activé**, **off = Éteint** ; l’activité est séparée (**En chauffe / Au repos**). Le profil STOP ne désactive pas un thermostat en mode Chauffage et ne crée plus de fausse alerte. Les commandes natives Chauffage/Éteint sont directement accessibles ; les profils distincts restent dans un volet secondaire. L’aperçu compte activés et en chauffe séparément. Les consignes demandées et confirmations natives restent distinctes. Dix-sept groupes navigateur locaux réussis, dont trois privés ; 14 groupes fictifs pour la CI existante. Géométrie, images et identités réelles restent hors Git public. Miniatures des volets et réglages des appareils conservés. Installé de façon ciblée : trois fichiers et configuration relus, 43 autres ressources conservées. Aucune commande réelle envoyée ; chargement utilisateur de cette révision non encore vérifié. Preuve : `evidence/home-plan-alignment-2026-10-29.json`.

## Plan — chauffage par pièce du 29 octobre 2026

Le candidat autonome **0.6.0-rc.1** ajoute le chauffage aux pièces équipées : température ambiante, consigne et activité signalée sur le plan ; thermostat compact, profils natifs et aperçu du niveau. La commande collective est repliée et exige un choix puis Appliquer. Les consignes demandées restent distinctes du retour HA ; confirmation native, absence de retour après 15 s, bornes/pas, indisponibilité, erreurs partielles et nettoyage sont gérés. Une chauffe n’est jamais déduite du mode ou de la différence de température ; un retour Arrêt + chauffe est signalé à vérifier. Six zones natives sont raccordées. Dix-sept groupes navigateur locaux et contrats purs réussissent sur doubles ; 14 groupes fictifs sont exécutables en CI. Installé de façon ciblée : deux fichiers et configuration relus, 43 autres ressources conservées. Géométries, positions, volets, premier niveau et automatismes conservés ; aucune consigne réelle modifiée. Chargement utilisateur et réponse physique non revendiqués. Preuve : `evidence/home-plan-climate-2026-10-29.json`. Aucune fusion/release HACS.

## Plan — corrections de géométrie du 29 octobre 2026

Le candidat autonome **0.5.0-rc.2** applique les corrections annotées par l’utilisateur au modèle privé du second niveau : passages, double porte coulissante, placards intégrés, deuxième escalier, garde-corps fin, façade et suppressions de faux murs/traits. L’annotation utilisateur prime sur le permis ancien. Une option générique `shutter_offset` place les barres de progression des volets du côté extérieur choisi ; son absence préserve la convention existante. Positions d’équipements, associations, miniatures et premier niveau sont conservés. Quatorze groupes navigateur locaux réussis, dont le contrat fictif de progression hors mur ; aucun appareil réel actionné. Deux nouveaux fichiers et configuration relus après installation ciblée ; 43 autres ressources inchangées. Capture utilisateur de cette révision non encore reçue. Géométrie et annotation exclues du dépôt public. Preuve : `evidence/home-plan-geometry-2026-10-29.json`. Aucune fusion ni release HACS.

## Plan — niveaux et repères compacts du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.5.0-rc.1** ajoute plusieurs plans dans une même carte, avec sélection du niveau, commandes et placement séparés. Les repères d’appareil et de lumière passent à 24 px, pictogramme de 14 px et cible tactile de 44 px ; les repères sans rapport avec le focus s’atténuent. Le modèle du second niveau vient du plan fourni, avec contacts, volets, zones natives et cinq illustrations ; tous ces éléments domestiques restent privés. Les températures de chauffage utilisent explicitement `current_temperature`, jamais la consigne. Les diagnostics pertinents suivent le niveau affiché en périmètre plan. Les illustrations de volets/écran, positions existantes et suivi natif de récupération sont conservés. Quatorze groupes de preuves navigateur locaux réussissent, dont deux privés ; douze groupes fictifs sont désormais raccordés au workflow CI existant, avec Playwright Core verrouillé. Installé sur l’accueil : 19 fichiers et configuration relus, 43 autres ressources inchangées. Aucun équipement physique commandé ; chargement de cette révision dans l’app utilisateur non revendiqué. Preuve : `evidence/home-plan-levels-2026-10-29.json`. Aucune fusion ni release HACS.

## Plan — récupération et repères d’appareil du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.4.0-rc.1** lit un suivi natif persistant de récupération : fin de programme puis ouverture réelle ultérieure de la porte, sans réapparition après reconnexion. Deux sources programme/porte vérifiées sont raccordées ; un appareil sans porte disponible reste hors de cette automatisation. Les signalements d’un même appareil partagent un seul repère, coloré selon le plus prioritaire, avec compteur et détail ordonné ; filtres indépendants et piles dédupliquées restent distincts. **Piles** devient une catégorie dédiée. Repères déplaçables, masqués sans signalement et accessibles au placement ; activité discrète et illustrations conservées. Géométrie, photos, états et identités domestiques restent privés. Automatisations créées et relues ; contrats purs et banc navigateur local sur services simulés, 12 groupes réussis. Module installé sur l’accueil, fichiers et configuration relus à l’identique ; une carte/ressource actualisée et 43 autres ressources conservées. Aucun appareil physique commandé, chargement utilisateur de cette révision et cycle complet non revendiqués. Preuve : `evidence/home-plan-collection-2026-10-29.json`. Aucune fusion/release HACS. Voir `docs/HOME-PLAN-COLLECTION.md` et `docs/HOME-PLAN.md`.


## Plan — usages tactiles et tâches du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.3.0-rc.2** sépare les cycles terminés dans **À récupérer**, conserve **Entretien** pour piles/filtres/consommables, et exclut les robots sur leur base du compteur actif. Lumières et Ouvertures mettent en évidence les pièces équipées même au repos. Les lumières se commandent par pièce ou niveau ; les autres niveaux suivent les associations natives HA. Retour haptique natif à l’envoi d’une action, distinct en cas d’échec, sans rafale par lampe pour un groupe ; recette physique iOS non revendiquée. Une association de zone est corrigée, la flèche de baie retirée, les illustrations et positions conservées. Tests purs et 11 groupes navigateur sur services simulés réussis. Géométrie et identités domestiques restent privées. Installé sur l’accueil ; module, modèle, guide et configuration relus à l’identique, 43 autres ressources conservées. Chargement de cette révision et vibration physique à confirmer dans l’app utilisateur. Preuve : `evidence/home-plan-actions-2026-10-29.json`. Aucune fusion ni release HACS.


## Plan — signalements du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.3.0-rc.1** organise les priorités, la maintenance et les informations d’activité par équipement, pièce et niveau. Les détecteurs au repos sont masqués sur le plan ; un mode Art confirmé n’est pas une TV en service. Jauges et centrage des icônes corrigés, illustrations des volets conservées et préférence consignée. Les positions modifiées par l’utilisateur sont préservées. Géométrie, associations et règles domestiques restent privées. Un seul appareil change de zone conformément à la demande. Contrats purs raccordés au workflow existant et banc navigateur local sur services simulés ; aucun moteur actionné. Voir `docs/HOME-PLAN.md` et la preuve du lot. Installé ; fichiers et configuration relus à l’identique, autre configuration et 43 ressources conservées. Chargement utilisateur de cette révision non revendiqué. Preuve : `evidence/home-plan-notifications-2026-10-29.json`. Pas de changement du package HACS, fusion ou release.

## Plan familial — améliorations du 29 octobre 2026

Le retour utilisateur confirme le chargement du premier candidat et précise les corrections de géométrie/repères. Le candidat autonome **0.2.0-rc.2** ajoute le placement visuel des repères existants, les lumières sur le plan, les volets groupés par pièce/niveau, le traitement distinct des écrans avec limite de course, les équipements regroupés par appareil et la sélection explicite de température ambiante. Les icônes sont natives HA. Les originaux, géométrie et bindings domestiques restent hors Git public. Tests navigateur sur bundle figé et services simulés ; aucune commande physique de test. Installé sur la carte existante ; nouveaux fichiers et configuration relus à l’identique. Capture native expirée après 25 secondes, nouvelle recette utilisateur et mouvements physiques non revendiqués. État et limites : `docs/HOME-PLAN.md`, preuve datée du lot. Le package HACS courant, les autres composants et les associations globales ne sont pas modifiés.

## Exploration du plan familial — 25 octobre 2026

Lot autonome séparé de la météo, issu de `main`. Dépôt public vérifié avec droit d’écriture ; seuls code, tests, documentation et fixture fictive sont versionnés. La correction utilisateur impose des murs droits, les seuls pans coupés indiqués et des ouvertures correctement placées. La première carte native **Plan de la maison 0.1.0-rc.2** est installée sur l’accueil ; un seul bloc remplacé, 43 ressources existantes inchangées. Deux appareils de détection et leurs diagnostics sont réassociés aux zones précisées, sans changement d’ID. Fichiers et configuration relus ; contrôles locaux réussis. Capture native indisponible avant et après modification ; recette utilisateur et essais physiques restent distincts. Aucun actif domestique ni configuration réelle ne rejoint ce dépôt. Voir `docs/HOME-PLAN.md` et `docs/HOME-PLAN-PREVIEW.md`.

| Champ | Valeur |
|---|---|
| Dépôt vérifié le 6 septembre 2026 | [smornierHA/ha-board](https://github.com/smornierHA/ha-board), accessible avec droits d'administration et d'écriture |
| Visibilité observée | Public ; code, documentation expurgée et exemples fictifs uniquement |
| Branche initialisée | main, README uniquement, SHA `ff9cd91848ad8548be0b5ef6b70add8d45f56669` relu |
| Protections observées | `protected:false` ; checks requis vides ; rulesets vides |
| Conservation privée | project-archives privé ; petite archive familiale à chiffrer côté client, clé hors GitHub ; aucun envoi effectué |
| Coffre NAS | Volume 3 reporté pour les petites archives ; sauvegarde HA réelle distincte toujours requise avant Core |
| Profil | Home Assistant ; complément MCP pour livraison assistée |
| Socle | Exigences HA de RC.6 partiellement adoptées ; RC.7 disponible sur `4c20e6361dbe6320f17c380fff050010ef7a7a40`, sans adoption complète revendiquée |
| Responsable | Propriétaire du dépôt |
| Produit | Cartes frontend locales et configuration Lovelace expurgée |
| Base observée au cycle initial | Core 2026.8.3 ; Person History 1.4.0 ; Person Rich 3.4.3 |
| Cible officielle MAP | Core 2026.9.1 ; préconditions non toutes levées |
| Données exclues du dépôt public | Noms/entités domestiques, positions, historiques, images réelles, sauvegardes, secrets |
| Livraison | Bundle immuable + SHA/empreinte, ressources ciblées, recette HA |

Preuve d'amorçage : `evidence/github-bootstrap-2026-09-06.json`. Le socle est dans project-playbook privé ; project-archives est également privé. Leur accès ne prouve ni l'import des préparatifs ni la disponibilité d'une sauvegarde.

Une version de socle disponible ou préparée n'est pas adoptée tant que son diff projet n'est pas intégré. La révision RC.4 reste historique et n’est pas réimportée. La maintenance mensuelle existante n'est pas dupliquée.

## Cycle pilote météo #12

Le 9 septembre, le dépôt public est relu via GitHub avec droits push/admin ; la préparation a été réalisée sur branche dédiée. Sources privées météo et configuration ciblée conservées hors Git ; seules les références expurgées et données fictives sont admises ici. Le profil HA et la coordination RC.8 ont été relus et appliqués aux parties concernées, sans adoption complète. Package 0.2.0-rc.1 désormais publié, installé, chargé et accepté en recette HA ciblée le 9 septembre ; Personnes 0.1.2-rc.1 inchangé. Statut et preuves courants dans STATUS ; provenance dans WEATHER-PROVENANCE. La documentation affichée par HACS est contrôlée à chaque livraison selon docs/HACS.md.

## Préparation Garage #13

Le lot Garage est préparé sur une branche dédiée à partir du `main` observé après #17. L’original actif et son rollback restent hors Git public ; seuls un export expurgé, des fixtures fictives, la source candidate et le module autonome sont versionnés. Le candidat package `0.3.0-rc.1` ajoute Garage `1.1.0` sans modifier les octets Personnes/météo. Son statut reste **préparé et testé**, pas fusionné, publié, installé, chargé ni accepté en recette HA. La bascule et le rollback Garage seuls sont décrits dans `docs/HACS.md` mais ne sont pas exécutés dans ce lot.
