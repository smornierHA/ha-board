## Plan · programmes individuels du 17 décembre 2026

Le [tiroir](src/candidate/home-plan-program-view.js), le [brouillon](src/candidate/home-plan-program-draft.js) et le [modèle](src/candidate/home-plan-program-model.js) utilisent le [moteur natif](scripts/program_engine.py). Voir la [migration](docs/NATIVE-LIGHTING.md), la [provenance](candidates/home-plan/provenance.json) et les [contrôles](evidence/home-plan-programs-2026-12-17.json).

## Plan · horaires partagés du 16 décembre 2026

Le [guide du tiroir](docs/HOME-PLAN.md) et la [procédure de migration](docs/NATIVE-LIGHTING.md) décrivent les [liaisons](src/candidate/home-plan-hours.js), les [horaires partagés](scripts/shared_lighting.py), le [programme saisonnier](scripts/seasonal_lighting.py) et [l’essai de présence](scripts/presence_trial.py). Voir les [contrats du tiroir](tests/home-plan-hours.mjs), la [provenance](candidates/home-plan/provenance.json) et le [contrôle de déploiement](evidence/home-plan-hours-2026-12-16.json).

## Plan · plages natives du 14 décembre 2026

Le [guide des automatisations](docs/NATIVE-LIGHTING.md) complète le [guide du plan](docs/HOME-PLAN.md). Le [générateur](scripts/native_lighting.py), le [profil fictif](examples/native-lighting.json) et les [contrats](tests/native_lighting_test.py) fixent la référence reproductible de la version 0.18.0-rc.6.

## Plan · préférences du 13 décembre 2026

Le [guide du plan](docs/HOME-PLAN.md) définit les priorités, le retour au YAML et la migration. Les [tests du tiroir](tests/home-plan-preferences.mjs) et les [tests de rendu](tests/home-plan-compact-timeline.mjs) complètent les [empreintes du module autonome](candidates/home-plan/provenance.json).

## Plan · lumière et horaires du 13 décembre 2026

Le [guide du plan](docs/HOME-PLAN.md) présente la frise des lumières. Le [protocole de comparaison](docs/LIGHT-OBSERVER.md) renvoie aux assistants, aux tests et aux références Home Assistant. Le [relevé de contrôle](evidence/home-plan-light-observer-2026-12-13.json) distingue les tests en simulation, la vérification visuelle de **0.18.0-rc.4** en production et l’observation en cours.

## Plan · ordre des commandes du 13 décembre 2026

Le [guide du plan](docs/HOME-PLAN.md) et l’[exemple multi-pièces](examples/compact-multiple-rooms.yaml) décrivent `section_order`. Le [test de navigation et de l’éditeur](tests/home-plan-compact-order.mjs) emploie des données fictives. Le [relevé de contrôle](evidence/home-plan-section-order-2026-12-13.json) précise le périmètre des vérifications.

## Plan · commandes par pièce du 13 décembre 2026

L’[exemple Lovelace à deux pièces](examples/compact-multiple-rooms.yaml) et le [guide du plan](docs/HOME-PLAN.md) décrivent la configuration. Les suites de navigateur emploient des données synthétiques. Le [relevé de contrôle](evidence/home-plan-multiroom-2026-12-13.json) distingue les vérifications sur l’installation des commandes simulées.

## Plan compact · 13 décembre 2026

Les [exemples fictifs](examples/compact-room.yaml), le [script de report](examples/scheduled-light-extension.yaml) et les tests de la carte décrivent le contrat Lovelace. Le [relevé de contrôle](evidence/home-plan-compact-2026-12-13.json) sépare les simulations des vérifications sur l’installation. Le tableau de bord privé et ses visuels restent hors du dépôt.

## Éclairage programmé · 13 décembre 2026

Les exemples utilisent des entités fictives. Les tests de rendu et de structure sont dans `tests/scheduled_light_test.py`. Les fonctions natives sont documentées dans les [déclencheurs](https://www.home-assistant.io/docs/automation/trigger/), les [actions](https://www.home-assistant.io/docs/automation/building-blocks/) et les [traces](https://www.home-assistant.io/docs/automation/testing/) de Home Assistant.

## Plan — suivi des lumières du 12 décembre 2026

La version **0.17.0-rc.3** lit les états fournis par `hass.states`. Les horaires et les associations réelles restent dans la configuration privée. L’exemple de `docs/HOME-PLAN.md` et les cas de `tests/home-plan-room-groups.mjs` sont fictifs.

## Plan — objets directs, médias et comptes PC du 31 octobre 2026

Le candidat autonome **0.16.0-rc.1** remplace les filtres et le rail caché par une grille directe de tous les objets associés. Les cartes personnelles démarrent en 3D dans des sections de deux colonnes, placées avant les autres blocs pour leurs utilisateurs. Un assistant administrateur temporaire prépare les comptes dédiés : la création et l’association attendent la saisie explicite des mots de passe dans Home Assistant. Aucun compte réel ni mot de passe n’est créé automatiquement. Le renderer prend en charge les fonds de bibliothèque et les cases réservées ; modèle, illustration et quatre photos privées sont raccordés sans données domestiques dans Git. Installé : neuf fichiers relus à l’identique, delta natif exact et 43 autres ressources conservées. Les comptes attendent toujours les mots de passe ; aucune création réelle ni recette iOS n’est revendiquée. Preuve : `evidence/home-plan-room-setup-2026-10-31.json`.

## Plan — confort mobile et médias du 31 octobre 2026

Le candidat autonome **0.15.0-rc.1** conserve la taille du visuel lors de la sélection mobile, avec commande en dessous. Les objets sont triés par catégorie dans une seule ligne défilante ; la vignette se parcourt indépendamment de l’ouverture d’une pièce. Les réglages lumière passent dans l’en-tête du bouton et les badges attachés aux ouvrants montrent un compteur lisible. L’application Art courante prévaut sur un attribut de statut contradictoire ; les alias multimédias partagent un seul équipement dans le plan. Ajoute deux silhouettes de consoles génériques, ajuste les modèles privés et rapproche légèrement le cadrage. Les intégrations complémentaires sont conservées, sans renommer ni supprimer leurs entités. Code/fixtures publics, photos, géométrie et associations domestiques privées. Installé : cinq fichiers relus à l’identique, delta natif exact et 43 autres ressources conservées. Les deux cartes personnelles sont actualisées. Aucun essai physique iOS, fusion ou release HACS revendiqué. Preuve et limites : `evidence/home-plan-mobile-media-2026-10-31.json`.

## Plan — commandes, signalements et pièces du 30 octobre 2026

Le retour utilisateur gouverne les corrections du modèle privé. Le code et les tests fictifs restent publics ; photos, plans, comptes et associations restent privés. Le service Art et la différence entre arrêt complet et mode Art ont été vérifiés dans le catalogue natif et le code de l’intégration installée. Les capteurs de consommables et leurs états possibles ont été relus. Les anciens rectangles de clic et le basculement du focus global depuis le détail chauffage expliquent les collisions et l’absence de retour ; ils sont remplacés par des clips de contour et un panneau local. Aucun essai physique de TV n’a été lancé.

## Plan — deuxième pièce et détails du 30 octobre 2026

Les corrections explicites de l’utilisateur et treize nouvelles photos gouvernent les modèles privés ; les cotes restent une reconstitution visuelle. Les sources natives ont été découvertes et relues avant association, sans renommer ni commander les appareils. Les géométries et les photos sont absentes du dépôt public ; leur référence privée conserve provenance et retour arrière. Primitives maintenues : `home-plan-room-scene.js`, contrat fictif : `tests/home-plan-room-models.mjs`.

## Plan — ambiance lumineuse 0.12.0-rc.1

L’inspection du renderer confirme un éclairage constant, un dessin sans suréchantillonnage sur écran 1x et des ombres 1024 px. Cela peut contribuer au manque de netteté signalé, sans prouver à lui seul le rendu du PC utilisateur. Les états solaires et la position du volet natifs ont été lus ; leurs valeurs et identifiants domestiques sont conservés uniquement dans la référence privée. Le module pur `home-plan-room-lighting.js` calcule l’ambiance à partir des snapshots HA existants. Tests : `tests/home-plan-lighting.mjs`, `tests/home-plan-ambience.mjs` et contrats de pièce existants. Les effets sont une approximation visuelle, pas une mesure photométrique. Aucun changement des géométries privées.

## Plan — équipements 2D 0.11.0-rc.1

Le retour utilisateur du 30 octobre constate que le mobilier est modifiable mais que les repères d’entités ne le sont pas, et demande le masquage du dressing depuis l’arrière. Inspection du renderer : les icônes étaient exclues en édition. L’éditeur et le renderer maintenus sont dans `src/candidate/` ; contrat fictif dans `tests/home-plan-object-interaction.mjs`. La scène réelle conserve sa géométrie et ajoute une normale de masquage au dressing. La référence privée conserve source, associations, installation et retour arrière ; aucun inventaire domestique dans Git.

## Plan — cadrage 0.10.0-rc.1

Le retour utilisateur et la capture du 30 octobre corrigent la position du dressing et demandent le retrait des pans mansardés, le masquage complet des murs proches, le retour des éclairages muraux, le cadrage et la vue d’ouverture configurable. Ces corrections priment sur l’interprétation précédente des photos. La capture, les photos et le modèle restent privés. Le renderer et l’éditeur sont dans `src/candidate/` ; contrats fictifs dans `tests/home-plan-object-interaction.mjs`, preuve expurgée dans `evidence/home-plan-framing-2026-10-30.json`. Référence privée actualisée dans le même incrément.

## Plan — reconstitution 0.9.0-rc.1

Les huit nouvelles photos fournies par l’utilisateur le 30 octobre complètent l’annotation et les plans privés. Elles font autorité pour l’orientation de la façade et le mobilier ; aucune cote exacte n’en est déduite. Les images et coordonnées domestiques restent hors Git public. Renderer générique : `home-plan-room-scene.js` ; contrat GPU et animation : `tests/home-plan-object-interaction.mjs` ; preuve : `evidence/home-plan-photo-layout-2026-10-30.json`. La référence privée conserve provenance, configuration et retour arrière dans le même incrément.

## Plan — objets et configuration 0.8.0-rc.1

L’annotation reçue et les photos originales sont autoritaires pour la disposition de la pièce pilote. Le code générique vit dans `src/candidate/home-plan-room-scene.js` et `home-plan-room-editor.js`. Sélection GPU, états indépendants, animation bornée et édition sans service sont contrôlés sur données fictives dans `tests/home-plan-object-interaction.mjs`. Les entités natives ont été recherchées avant association ; le PC utilise une présence réseau et le capteur de couleurs du téléviseur est associé à son éclairage d’ambiance. Les données réelles restent dans la référence privée, hors Git public.

# Sources de référence

## Plan — alignements et activation 0.6.0-rc.2

La correction utilisateur du 29 octobre et son visuel priment sur l’ancienne interprétation du profil STOP. Les six modes HVAC relus sont Chauffage ; idle désigne le repos, pas une désactivation. Référence technique primaire relue : [Climate Home Assistant](https://www.home-assistant.io/integrations/climate/) (mode et `hvac_action` distincts). La géométrie et les proportions domestiques sont conservées dans la référence privée ; aucune donnée réelle n’est ajoutée au dépôt public. Les guides HA dashboard/safe-refactoring/device-control sont relus avant la pose ciblée.

## Plan — chauffage 0.6.0-rc.1

La logique pure des capacités et états de thermostat vit dans `src/candidate/home-plan-climate.js`, ses contrats dans `tests/home-plan-climate.mjs`. La carte et son CSS maintenus sont reconstruits dans le bundle autonome. Les services natifs et les attributs réellement disponibles sont autoritaires ; les associations privées ne rejoignent pas Git. Documentation de référence : Home Assistant Climate et Climate entity, consultées le 29 octobre 2026. Voir `docs/HOME-PLAN.md` et la preuve du lot.

## Plan — modèle annoté et progression extérieure 0.5.0-rc.2

Le modèle privé corrigé suit l’annotation utilisateur qui prime sur l’ancien permis. Seul le support générique du décalage de progression, son contrat navigateur et les preuves expurgées rejoignent Git. Les géométries, placards, identités et positions domestiques restent privés. `src/candidate/home-plan-card.js` et le bundle autonome sont à 0.5.0-rc.2 ; le premier niveau et les autres cartes sont conservés.

## Plan — niveaux et focus 0.5.0-rc.1

Sources maintenues : `src/candidate/home-plan-card.js`, CSS et `home-plan-notices.js`. Bundle autonome figé sous `candidates/home-plan/`, provenance régénérée. Les plans, photos, illustrations, associations et positions réelles restent hors Git. La géométrie privée du second niveau dérive du PDF fourni ; les nouvelles illustrations dérivent des photos fournies. La configuration native active reste autoritaire pour les positions. Voir `docs/HOME-PLAN.md` et `evidence/home-plan-levels-2026-10-29.json`. Le package HACS et ses distributions sont inchangés.

## Plan — récupération et repères d’appareil du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.4.0-rc.1** lit un suivi natif persistant de récupération : fin de programme puis ouverture réelle ultérieure de la porte, sans réapparition après reconnexion. Deux sources programme/porte vérifiées sont raccordées ; un appareil sans porte disponible reste hors de cette automatisation. Les signalements d’un même appareil partagent un seul repère, coloré selon le plus prioritaire, avec compteur et détail ordonné ; filtres indépendants et piles dédupliquées restent distincts. **Piles** devient une catégorie dédiée. Repères déplaçables, masqués sans signalement et accessibles au placement ; activité discrète et illustrations conservées. Géométrie, photos, états et identités domestiques restent privés. Automatisations créées et relues ; contrats purs et banc navigateur local sur services simulés, 12 groupes réussis. Module installé sur l’accueil, fichiers et configuration relus à l’identique ; une carte/ressource actualisée et 43 autres ressources conservées. Aucun appareil physique commandé, chargement utilisateur de cette révision et cycle complet non revendiqués. Preuve : `evidence/home-plan-collection-2026-10-29.json`. Aucune fusion/release HACS. Voir `docs/HOME-PLAN-COLLECTION.md` et `docs/HOME-PLAN.md`.


## Plan — usages tactiles et tâches du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.3.0-rc.2** sépare les cycles terminés dans **À récupérer**, conserve **Entretien** pour piles/filtres/consommables, et exclut les robots sur leur base du compteur actif. Lumières et Ouvertures mettent en évidence les pièces équipées même au repos. Les lumières se commandent par pièce ou niveau ; les autres niveaux suivent les associations natives HA. Retour haptique natif à l’envoi d’une action, distinct en cas d’échec, sans rafale par lampe pour un groupe ; recette physique iOS non revendiquée. Une association de zone est corrigée, la flèche de baie retirée, les illustrations et positions conservées. Tests purs et 11 groupes navigateur sur services simulés réussis. Géométrie et identités domestiques restent privées. Installé sur l’accueil ; module, modèle, guide et configuration relus à l’identique, 43 autres ressources conservées. Chargement de cette révision et vibration physique à confirmer dans l’app utilisateur. Preuve : `evidence/home-plan-actions-2026-10-29.json`. Aucune fusion ni release HACS.


## Plan — signalements du 29 octobre 2026

Le candidat autonome **Plan de la maison 0.3.0-rc.1** organise les priorités, la maintenance et les informations d’activité par équipement, pièce et niveau. Les détecteurs au repos sont masqués sur le plan ; un mode Art confirmé n’est pas une TV en service. Jauges et centrage des icônes corrigés, illustrations des volets conservées et préférence consignée. Les positions modifiées par l’utilisateur sont préservées. Géométrie, associations et règles domestiques restent privées. Un seul appareil change de zone conformément à la demande. Contrats purs raccordés au workflow existant et banc navigateur local sur services simulés ; aucun moteur actionné. Voir `docs/HOME-PLAN.md` et la preuve du lot. Pas de changement du package HACS, fusion ou release.

## Plan familial — améliorations du 29 octobre 2026

Le retour utilisateur confirme le chargement du premier candidat et précise les corrections de géométrie/repères. Le candidat autonome **0.2.0-rc.2** ajoute le placement visuel des repères existants, les lumières sur le plan, les volets groupés par pièce/niveau, le traitement distinct des écrans avec limite de course, les équipements regroupés par appareil et la sélection explicite de température ambiante. Les icônes sont natives HA. Les originaux, géométrie et bindings domestiques restent hors Git public. Tests navigateur sur bundle figé et services simulés ; aucune commande physique de test. État d’installation et limites : `docs/HOME-PLAN.md`, preuve datée du lot. Le package HACS courant, les autres composants et les associations globales ne sont pas modifiés.

## Plan familial — 25 octobre 2026

Le dessin installé et son ancienne archive ne sont pas une référence géométrique valide selon la correction utilisateur. Le calque V4 annoté et les photos reçus ensuite sont les sources de la nouvelle proposition privée. Les originaux et le modèle de l’habitation restent hors Git public. La conversion brute des annotations conserve leurs pixels pour référence ; la correction suivante de l’utilisateur impose des murs droits et les seuls pans coupés indiqués. Elle prime sur les irrégularités du tracé initial. Les illustrations de pièces dérivent des photos reçues. Aucun de ces éléments ne prétend créer des mesures architecturales ou prouver une association ouverture/volet non vérifiée. La demande suivante autorise l’intégration native et corrige le volet de porte, la porte extérieure, la commande motorisée et les emplacements des détecteurs. Les associations et capacités sont relues dans HA ; le code primaire tydom2mqtt 3.5.3 confirme le TOGGLE commun aux deux payloads de ses commandes de porte. API frontend : documentation officielle cartes/éditeur consultée le 25 octobre 2026 (contributors.home-assistant.io/frontend/custom-ui/card/ et card-editor/). Voir `docs/HOME-PLAN-PREVIEW.md`.

Consultation: 6 septembre 2026. Revalider avant une intervention dépendant d’une version. Les résumés sont des repères; les liens ne prouvent pas la compatibilité de notre installation.

| ID | Source | Usage |
|---|---|---|
| GH-01 | [GitHub / actions sûres](https://docs.github.com/en/actions/reference/security/secure-use) | Permissions réduites; SHA des actions; code non fiable isolé. |
| GH-02 | [GitHub / concurrence](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency) | Éviter les runs obsolètes, isoler la concurrence des déploiements. |
| GH-03 | [GitHub / templates](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-template-repository) | Les templates initialisent les projets; leur évolution doit être propagée explicitement. |
| GH-04 | [GitHub / rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) | Protection réellement activée; disponibilité dépend du plan/visibilité. |
| GH-05 | [GitHub / déclenchements](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow) | Vérifier les événements réels et effets du jeton utilisé sur le déclenchement des runs. |
| HA-01 | [HA / qualité intégrations](https://developers.home-assistant.io/docs/core/integration-quality-scale/) | Critères de configuration, stabilité, tests, diagnostics et maintenance; pas de label officiel pour nos customs. |
| HA-02 | [HA / carte personnalisée](https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/) | Contrat setConfig/hass et intégration au frontend. |
| HA-03 | [HA / async](https://developers.home-assistant.io/docs/asyncio_working_with_async/) | Préserver la boucle événementielle et la gestion du cycle de vie. |
| PS-01 | [PrestaShop 9 / bonnes pratiques](https://devdocs.prestashop-project.org/9/modules/creation/good-practices/) | Modularité et conventions; adapter à la version réellement installée. |
| PS-02 | [PrestaShop 8 / hooks](https://devdocs.prestashop-project.org/8/modules/concepts/hooks/) | Étendre la boutique par points d’extension appropriés. |
| PS-03 | [PrestaShop 8 / overrides](https://devdocs.prestashop-project.org/8/modules/concepts/overrides/) | Overrides exclusifs, usage local exceptionnel et conflits à anticiper. |
| PS-04 | [PrestaShop 8 / update Webservice](https://devdocs.prestashop-project.org/8/webservice/tutorials/prestashop-webservice-lib/update-resource/) | Lecture puis édition de la ressource complète pour préserver son contenu. |
| MCP-01 | [MCP / sécurité](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices) | Authentification et prévention du token passthrough. |
| MAP-01 | [HA / incident CARTO](https://github.com/home-assistant/frontend/issues/53800) | Incident signalé le 26 août 2026 pour HA 2026.8.3. |
| MAP-02 | [HA / remplacement fond de carte](https://github.com/home-assistant/frontend/pull/53816) | Fusion le 27 août: OpenStreetMap vectoriel et repli raster. |
| MAP-03 | [HA / changelog 2026.9](https://www.home-assistant.io/changelogs/core-2026.9/) | 2026.9.1 publié le 5 septembre, frontend 20260826.6. |
| MAP-04 | [HA / code frontend livré](https://github.com/home-assistant/frontend/blob/20260826.6/src/common/map/base-layer.ts) | Proxy HA pour tuiles, styles locaux, repli raster; aucune clé CARTO utilisateur. |
| MAP-05 | [CARTO / clé basemaps](https://carto.com/basemaps/apikey/) | Explique la demande de clé; ce n’est pas une configuration de notre wrapper HA. |

## Sources internes lues


- Comptes Courant: [standard NAS](https://github.com/smornierHA/comptes-courant/blob/main/docs/standards/WORKFLOW-GIT-GITHUB-DOCKER-AUTONOME.md), [stratégie CI du 6 septembre](https://github.com/smornierHA/comptes-courant/blob/main/docs/operations/CI-CD-STRATEGY.md), README et roadmap. La stratégie récente affine le standard historique.
- Livebox: [README de la branche autorisée](https://github.com/smornierHA/hass-livebox-component/blob/livebox-l2.17c/README.md) et [HA_LOGS_FORK.md](https://github.com/smornierHA/hass-livebox-component/blob/livebox-l2.17c/custom_components/livebox/HA_LOGS_FORK.md).
- MCP Perrotte: arbre main, package.json, MCP_CLIENT_STRATEGY.md et [preuve PUT mock-only](https://github.com/smornierHA/mp-mcp-hub/blob/main/docs/V0_3_14_2_PUT_SAFETY_TESTS_IMPLEMENTATION.md). Ce périmètre ne prouve pas la version du serveur connecté aujourd'hui.
- Frigate: frigate-reference-projet-2026-09-06.md, version documentaire R1, lue intégralement. Kit et preuve NAS restent des prérequis d'implémentation; ils n'ont pas été réaudités ni recopiés dans ce socle générique.
- HA en direct: code de person-history-map-card-v14, dashboard stratégie map, ressources et system health. Résumé expurgé dans evidence/observations-2026-09-06.json.

Chaque nouveau projet complète ce registre avec ses propres preuves et chemins. Ne pas embarquer de données domestiques/commerciales dans les templates. Pour reprendre Frigate, joindre séparément référence consolidée, kit, rapport V3 et capture DSM; ne pas remplacer ce dossier de reprise par ce socle général.

## Complément POC — observations de mise en œuvre

- Source originale Person History : SHA256 5f7eafddc9ad338e71030d759e373d51bfc6bf384e291b26cd11e5708031c0a4.
- Source originale Person Rich : SHA256 9b89f12c630750fe67000434b2ee9a9b92efab76413e83babad6a6ce17a18477.
- Collecte Lovelace complète : 22 vues traversées ; 8 cartes Rich et 1 History seulement, 42 ressources dont une de chaque. Rapprochement privé, exemples expurgés dans examples/.
- Référence Frigate actuelle relue : R2.6 du 6 septembre, intégration HA5.15.6 et lanceur E6D déjà déployés ; cette référence prime sur les statuts R1 ci-dessus.
- [CI Livebox observée](https://github.com/smornierHA/hass-livebox-component/actions/runs/33438188999) : échec environnement avant pytest sur head f5554bb.
- [GitHub rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets), relu le 6 septembre : disponibilité conditionnée plan/visibilité ; aucune protection privée vérifiable avant accès/création.
- [HA state object](https://www.home-assistant.io/docs/configuration/state_object/) : dates de mise à jour d'état distinctes d'une mesure GPS. Le contrat DATA-FRESHNESS est conservateur lorsque la source n'expose pas ce timestamp.
- [HA backups](https://www.home-assistant.io/common-tasks/general/#backups), relu le 6 septembre : archive chiffrée et clé/emergency kit, reprise à prévoir.

Les conclusions acquises sur CARTO ne sont pas un nouveau déploiement. Les dates de collecte complètes et empreintes se trouvent dans source-manifest.json et les rapports de tests.

## Rafraîchissement ciblé RC.4 — accès GitHub

Les constats initiaux d’inaccessibilité/protections non vérifiables sont historiques. Les trois dépôts sont maintenant accessibles et leurs README/main vérifiés ; tous non protégés, sans check requis. ha-board rulesets vide ; project-playbook et project-archives privés : API rulesets 403 avec exigence GitHub Pro. Preuve : evidence/github-bootstrap-2026-09-06.json. Cette reprise ne rafraîchit pas HA/Livebox/Frigate et ne modifie aucun JS produit.

## Sources ciblées RC.2 produit — 6 septembre 2026

- [Chargement différé natif, frontend 20260729.7](https://github.com/home-assistant/frontend/blob/20260729.7/src/panels/lovelace/create-element/create-element-base.ts) : un élément peut précéder sa méthode setConfig ; whenDefined et upgrade sont nécessaires.
- [Éditeur natif du même frontend](https://github.com/home-assistant/frontend/blob/20260729.7/src/panels/lovelace/editor/card-editor/hui-card-element-editor.ts) et [API graphique documentée](https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/#using-the-built-in-form-editor).
- [Sélecteurs HA](https://www.home-assistant.io/docs/blueprint/selectors/#object-selector) : liste structurée de personnes ; [bouton HACS officiel](https://www.hacs.xyz/docs/use/my/).
- HA-MCP : le fichier HACS installé correspond octet pour octet au bundle du commit c164258 ; une seule ressource active. Les captures utilisateur montrent un échec de recette. Seul ce constat expurgé est public.

## Sources ciblées #8 — 7 septembre 2026

- [Type et flux historiques, frontend `20260729.7`](https://github.com/home-assistant/frontend/blob/20260729.7/src/data/history.ts) : `person` et `device_tracker` conservent les attributs dans les états compressés ; `lu` reste une mise à jour HA, pas une date GPS démontrée.
- [`hui-map-card` du même frontend](https://github.com/home-assistant/frontend/blob/20260729.7/src/panels/lovelace/cards/hui-map-card.ts) : l’historique est réduit à `point` et `timestamp` avant transmission au composant cartographique.
- [`ha-map` du même frontend](https://github.com/home-assistant/frontend/blob/20260729.7/src/components/map/ha-map.ts) : `HaMapPathPoint` n’expose pas d’adresse et la bulle est calculée en interne avec nom et heure, sans callback public.

Ces trois sources, relues au commit frontend `91c28c2f587553a817a315cfbbeee072a6ed5de4`, sont ajoutées parce qu’elles déterminent directement la faisabilité de U3. Elles remplacent toute supposition selon laquelle le wrapper pourrait enrichir la bulle native par une simple option. Aucun changement de source n’est requis pour U1/U2.

## Clôture ciblée localisation — 9 septembre 2026

- [PR #11 et décision d’acceptation](https://github.com/smornierHA/ha-board/pull/11#pullrequestreview-5145024626) : correctif ville sans virgules accepté et nettoyages visuels conformes.
- [Livraison v0.1.2-rc.1](https://github.com/smornierHA/ha-board/pull/11#issuecomment-5589311573) : commit intégré `21c8212f8ae47fb3ff7d86131dd7c821c688b46e`, bundle 38 462 octets, SHA256 `80caf1146f0af5a175a6a2763239fe1ee935259beb28c7ffa4a57c04ca82baf6`.
- [Installation HACS et contrôles techniques](https://github.com/smornierHA/ha-board/pull/11#issuecomment-5597510216), puis [confirmation utilisateur et clôture de supervision](https://github.com/smornierHA/ha-board/pull/11#issuecomment-5597988326) : publié, installé, chargé après rafraîchissement et recette HA ciblée confirmée. La réserve du banc Puppet ne bloque plus la vérification faite dans le navigateur utilisateur authentifié.
- Les constats de versions installées et de recette en attente ci-dessus sont historiques. Cette clôture ne promeut pas une stable et ne prouve pas une campagne complète éditeurs/thèmes/mobile/rollback.
- L’ancien U3 est écarté par décision utilisateur ; les sources frontend de sa faisabilité restent historiques. Son remplacement est le backlog [#10](https://github.com/smornierHA/ha-board/issues/10), sans développement inclus.

## Pilote météo #12 — 9 septembre 2026

- [Ticket météo](https://github.com/smornierHA/ha-board/issues/12) et [coordination #6](https://github.com/smornierHA/ha-board/issues/6), relus ; aucune autre branche/PR du pilote trouvée au démarrage.
- HA-MCP : ressource et configuration ciblée relues, original inchangé. Provenance et expurgation : `weather-provenance.json` et `docs/WEATHER-PROVENANCE.md`.
- [HACS Dashboard](https://www.hacs.xyz/docs/publish/plugin/) et [manifeste HACS](https://www.hacs.xyz/docs/publish/start/), consultés le 9 septembre. Le mécanisme ZIP n’est pas retenu pour un plugin.
- Code HACS installé, `repositories/plugin.py` / `repositories/base.py`, lu via HA-MCP : choix d’entrée et téléchargement de tous les assets. Trois méthodes réelles exécutées localement avec transport simulé ; empreintes et résultats dans `evidence/weather-hacs-path-2026-09-09.json`. Cela ne prouve pas une installation HA.
- [Profil HA RC.8](https://github.com/smornierHA/project-playbook/blob/463d9fadd58cbb4a558e9224c336a4ed4e182053/profiles/home-assistant.md) et [coordination RC.8](https://github.com/smornierHA/project-playbook/blob/463d9fadd58cbb4a558e9224c336a4ed4e182053/docs/COORDINATION-SUPERVISION.md) lus ; le chemin initial demandé en majuscules a retourné HTTP 404, puis le chemin canonique lowercase du README a été lu avec succès. Aucune adoption complète du socle ni release de celui-ci revendiquée.
- `actions/upload-artifact` vérifiée au commit `ea165f8d65b6e75b540449e92b4886f43607fa02` pour les seules captures fictives du banc.
- [Décision de supervision PR #16](https://github.com/smornierHA/ha-board/pull/16#pullrequestreview-5152045932), relue intégralement ; R1 éditeur, R2 ordre des ressources et R3 notices traités dans l’incrément suivant.
- [Home Assistant frontend `src/data/weather.ts`](https://github.com/home-assistant/frontend/blob/18f79dfc919e2019102c4fde0606fdb449f4cc15/src/data/weather.ts) et [LICENSE.md Apache-2.0](https://github.com/home-assistant/frontend/blob/18f79dfc919e2019102c4fde0606fdb449f4cc15/LICENSE.md) au commit exact demandé : origine des 16 tracés d’icônes météo, modifications et distribution consignées dans `THIRD-PARTY-NOTICES.md`.
- [`clock-weather-card`](https://github.com/pkissling/clock-weather-card/blob/8fc1415dde5cf8d55d61c86ae2eb4a34b46e7732/src/clock-weather-card.ts) et sa [licence MIT](https://github.com/pkissling/clock-weather-card/blob/8fc1415dde5cf8d55d61c86ae2eb4a34b46e7732/LICENSE), comparaison ciblée : inspiration fonctionnelle du min/max et du gradient, sans portion source ou artwork copiée identifiée.
- Méthode HACS installée `update_dashboard_resources` relue à nouveau via HA-MCP : le corps exact est exercé sur ressources fictives dans `tests/fixtures/hacs_plugin_update_dashboard_resources.py`, avec empreinte du fichier installé et [licence MIT HACS](https://github.com/hacs/integration/blob/adb7d83e33d24325535fb43b8226572405143757/LICENSE) consignées. Aucun appel d’écriture HA.

## Clôture météo et alignement HACS — 9 septembre 2026

- [Acceptation PR #16](https://github.com/smornierHA/ha-board/pull/16#pullrequestreview-5154581535), [publication](https://github.com/smornierHA/ha-board/pull/16#issuecomment-5602310766), [installation et empreintes recalculées](https://github.com/smornierHA/ha-board/pull/16#issuecomment-5602574417) puis [confirmation utilisateur native](https://github.com/smornierHA/ha-board/pull/16#issuecomment-5602950067) : les réserves d’installation/recette du pilote ci-dessus sont historiques. `v0.2.0-rc.1` ajoute la météo, Personnes reste identique à `v0.1.2-rc.1`.
- HA-MCP relu après le retour utilisateur : version HACS installée/disponible `v0.2.0-rc.1`, aucune mise à jour en attente, mais `additional_info` contient encore un ancien README évoquant `v0.1.1-rc.1`. Le README courant présente aussi à tort la météo comme non publiée : correction du texte et contrôle distinct des informations effectivement renvoyées par HACS. `get_documentation` du fichier HACS réellement installé `repositories/base.py` choisit `installed_version` : un README corrigé sur `main` ne remplace pas le texte du tag installé. La prochaine version devra embarquer la correction avant publication.
- Aucun audit fonctionnel clos ni chantier du socle n’est relancé. Le contrôle de documentation à chaque livraison est applicable localement selon docs/HACS.md.

## Migration Garage #13 — 9 septembre 2026

- [Ticket #13](https://github.com/smornierHA/ha-board/issues/13), [relais de supervision](https://github.com/smornierHA/ha-board/issues/13#issuecomment-5603060249) et coordination #6 relus avant intervention ; main confirmé à `89637463121bf9d88e17ae1939bc9c02f47f6552`, aucune branche/PR Garage existante trouvée.
- HA-MCP, lecture seule : une ressource `/local/garage-control-card.js?v=1.0.1`, une instance `custom:garage-control-card`, original 59 336 octets et SHA256 `5edd41a20a51f76998e282c9974cff211f631c7c31ea4c771d2cd173ae3c2f48`. Configuration effective pulse/`switch.toggle`, capteur physique distinct et `show_motion_badge: false`. Deux automatisations, un script et un groupe consomment l’entité de commande ; leurs corps et identifiants ne sont pas exportés.
- Guides HA-MCP `home-assistant-best-practices`, `dashboard-guide`, `dashboard-cards`, `safe-refactoring` et `device-control` relus ; aucune API d’écriture, aucun service et aucune ressource réelle appelés.
- Dépendance : métadonnées npm et package installé `lit-element@4.2.0`, licence BSD-3-Clause, résolution exacte dans `package-lock.json`. `lit-html@3.3.3` et `@lit/reactive-element@2.1.2` sont les dépendances runtime incorporées ; `esbuild@0.25.9` est uniquement l’outil de construction.
- Méthode HACS installée déjà qualifiée par le pilote météo et fixture exacte réutilisée. Le test Garage ajoute un troisième module et une mise à jour ultérieure : Personnes doit rester la première ressource du namespace, météo et Garage sont mis à jour explicitement par identifiant. La migration météo n’est pas rejouée.
- Originaux, export, candidat et distribution sont distingués dans `garage-provenance.json` et `docs/GARAGE-PROVENANCE.md`. Les seules images ajoutées sont des SVG fictifs du banc. La comparaison Chrome CI ne vaut pas recette Home Assistant native.


## Plan — groupes de pièce et cotes, 31 octobre 2026

Le mandat courant est la série de remarques utilisateur et ses cinq pièces jointes. Le plan coté et les photographies privées ont été recroisés avec les nouvelles mesures, qui remplacent les estimations concernées. Les groupes natifs existants et leurs membres ont été relus par les API supportées ; aucun helper, nom ou identifiant n’est modifié. Les trois cartes du dashboard natif, les visibilités personnelles et la ressource du plan ont été rapprochées de la révision précédente avant une modification limitée. Sources maintenues : `src/candidate/home-plan-room-groups.js`, `home-plan-card.js`, `home-plan-room-scene.js` et l’éditeur. Preuve publique expurgée : `evidence/home-plan-room-groups-2026-10-31.json`. Géométrie et inventaire réels restent dans la référence privée ; aucun original personnel n’entre dans Git.


## Plan — corrections de cotes et cadrage, 31 octobre 2026

Les deux nouvelles mesures de l’utilisateur remplacent les valeurs concernées de la révision précédente. Les deux pièces jointes identifient les points de mesure et le cadrage initial à améliorer. Source maintenue du cadrage : `src/candidate/home-plan-room-scene.js`, option de scène facultative et éditeur natif. La géométrie et les mesures restent privées. Preuve expurgée : `evidence/home-plan-room-framing-2026-10-31.json`.
