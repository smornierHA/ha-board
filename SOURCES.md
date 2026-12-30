# Sources de référence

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

## Relecture des recharges · 0.1.4

- [Champs détaillés Renault dans Core](https://github.com/home-assistant/core/blob/88cf139e2cae5a6b00e7c4ee747b0cf28178b572/homeassistant/components/renault/sensor.py#L147-L215) et [indicateurs binaires](https://github.com/home-assistant/core/blob/88cf139e2cae5a6b00e7c4ee747b0cf28178b572/homeassistant/components/renault/binary_sensor.py#L85-L115). Ces définitions documentent le sens des états possibles, sans garantir leur présence sur un véhicule.
- [Codes de la bibliothèque Renault](https://github.com/hacf-fr/renault-api/blob/2291e88d1223e07b4f54b9d075e23277c93feed3/src/renault_api/kamereon/enums.py#L6-L30) et [règles locales](docs/EV-CHARGING.md). Les seuils de fraîcheur et de progression sont des hypothèses du candidat. Les contrats et les données de production restent privés.

## Registre, supervision et maquette véhicule · 27 décembre 2026

- [Adaptateur et registre](docs/EV-HISTORY.md) et [régressions sur la détection](tests/test_ev_regressions.py). Garder séparés la fraîcheur, la plausibilité physique, le lieu et la provenance du prix. Rejouer les imports partiels et chevauchants, y compris après redémarrage.
- [Décisions de supervision](docs/EV-SUPERVISION.md) et [tests](tests/test_ev_supervision.py). Un aperçu local ou un état observé après une simulation ne valide jamais une commande physique.
- [Protocole de validation visuelle](docs/EV-PREVIEW.md) et [sources autonomes](examples/ev-maison). Identité graphique inspirée du travail Maison sur la [PR #40](https://github.com/smornierHA/ha-board/pull/40), sans dépendance de distribution. Les images, tarifs et exports personnels restent hors Git.

## Collecte et intégration véhicule · 27 décembre 2026

- [Collector et reprise](docs/EV-COLLECTOR.md), [laboratoire HA](docs/EV-HA-ACCEPTANCE.md), [tests de réouverture](tests/test_ev_collector.py). Les heures source, réception et écriture sont distinctes. Conserver les données brutes avant de décider une clôture en cas de panne du fournisseur d’historique.
- [Composition Maison et retour arrière](docs/EV-MAISON.md), [contrat des messages locaux](docs/EV-MAISON-API.md), [tests de concurrence](tests/test_ev_maison.py) et [recette navigateur](tests/ev-browser.mjs). Sans lieu confirmé, garder le prix inconnu. Lors d’une reprise, vérifier aussi les valeurs d’édition du composant d’origine et la révocation des droits sans rechargement.

## Seconde revue du collecteur · 27 décembre 2026

- [Permutations, redémarrages et retraits](tests/test_ev_terminal.py) et [état de santé](tests/test_ev_collector.py). Les tests en lot ne suffisent pas pour un flux asynchrone. Contrôler aussi les effets d’une interruption entre deux champs, le même horodatage après indisponibilité et les clôtures contradictoires.
- [Simulation iPhone](docs/EV-IPHONE.md) et [tests](tests/test_ev_iphone.py). Distinguer une proposition d’action locale, son acceptation en simulation et tout effet sur un appareil. Réévaluer le contexte quand la proposition est utilisée.

## Maison et alertes préparées · 27 décembre 2026

- [Diagnostic en lecture seule](scripts/inspect_ev_session.py), [analyse des intervalles](src/candidate/ev_charging/analysis.py) et [corrections du registre](tests/test_ev_history_repair.py). Observer séparément la disponibilité du direct et la complétude d’un historique.
- [Autorisations Home Assistant](https://developers.home-assistant.io/docs/auth_permissions/), [WebSocket](https://developers.home-assistant.io/docs/api/websocket/) et [essais Maison](tests/test_ev_maison.py). Filtrer la réponse sur le serveur et vérifier les droits sur chaque action.
- [Notifications Companion](https://companion.home-assistant.io/docs/notifications/notifications-basic/), [actions](https://companion.home-assistant.io/docs/notifications/actionable-notifications/) et [groupes](https://companion.home-assistant.io/docs/notifications/grouping/). Les [tests du moteur](tests/test_ev_notifications.py) et les [doubles de transport](tests/test_ev_mobile.py) séparent l’identité de l’événement de celle du destinataire. Une réponse ou un envoi peut échouer après traitement. Ne pas rejouer une file d’aperçus.

- [Routage Companion Core 2026.12.3](https://github.com/home-assistant/core/blob/2026.12.3/homeassistant/components/mobile_app/notify.py) et [tests de livraison](tests/test_ev_delivery.py). Vérifier que le compte actif, l’entrée et la destination coïncident toujours au moment de transmettre.

- 27 décembre 2026 · [Garage 0.5.1](docs/EV-GARAGE.md), contrat du plan séparé, géométrie sur copie isolée et retour par changement de type. Le modèle et les preuves visuelles de l'installation restent privés.

- 29 décembre 2026 · [Cadence Renault](https://www.home-assistant.io/integrations/renault/), [planification Core](https://github.com/home-assistant/core/blob/2026.12.3/homeassistant/components/renault/renault_hub.py), [coordinateur](https://github.com/home-assistant/core/blob/2026.12.3/homeassistant/components/renault/coordinator.py) et [cas pratique](docs/EV-CONTINUITY.md).

- 30 décembre 2026 · [Collecteur Maison 0.6.2 et Garage 0.5.4](docs/EV-CONTINUITY.md). Croiser le [registre des révisions](src/candidate/ev_charging/history.py), le [contrat des accès Maison](src/candidate/ev_collector/maison.py), la [projection des coûts](src/candidate/ev_maison/garage-costs.js) et la [reprise des alertes](tests/test_ev_alerts_recovery.py). Les seuils de dix minutes et de quatre heures sont des règles locales de suivi. Ils ne constituent pas une garantie de cadence Renault.
