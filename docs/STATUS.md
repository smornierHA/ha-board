# État courant — 9 septembre 2026

**Distribution installée : `v0.2.0-rc.1`, météo et Personnes.** Le lot météo est clos après les essais natifs globalement concluants confirmés par l’utilisateur. [Décision de supervision](https://github.com/smornierHA/ha-board/pull/16#issuecomment-5602950067).

**Candidat Garage : `v0.3.0-rc.1`, préparation de #13.** Source 1.0.1 relue sans dérive via HA-MCP ; export public expurgé et source maintenue 1.1.0 distincts. Le candidat corrige G1, les réponses tardives et le cycle de vie caméra à la reconnexion/reconfiguration, incorpore Lit, ajoute l’éditeur natif et prépare une bascule/rollback Garage seuls. Les contrats Node et comparaisons Chrome utilisent des doubles et doivent être rattachés à la CI exacte de la PR. État : préparé et testé par simulation ; non accepté, non fusionné, non publié, non installé, non chargé, non recetté dans HA. Aucun service réel n’a été appelé.

| Étape météo | État prouvé | Référence |
|---|---|---|
| Préparé, testé, accepté | PR #16 ; 22 contrats météo et 43 Personnes sur sources et distributions, 16 tests Python et rendu fictif | [Revue finale](https://github.com/smornierHA/ha-board/pull/16#pullrequestreview-5154581535) |
| Fusionné et publié | `v0.2.0-rc.1`, SHA `a9c885419cea031fb307623076100b04feb78e98` | [CI intégrée réussie](https://github.com/smornierHA/ha-board/actions/runs/34354484728), [release](https://github.com/smornierHA/ha-board/releases/tag/v0.2.0-rc.1) |
| Installé | HACS `v0.2.0-rc.1`, aucune mise à jour en attente ; fichiers et ressources contrôlés | [Preuve d’installation](https://github.com/smornierHA/ha-board/pull/16#issuecomment-5602574417) |
| Chargé et recette HA ciblée | Confirmation utilisateur du 9 septembre, tests globalement concluants | [Clôture](https://github.com/smornierHA/ha-board/pull/16#issuecomment-5602950067) |
| Rollback météo | Original et procédure disponibles ; non exécuté | [Procédure ciblée](HACS.md#rollback-météo-seul-non-exécuté) |

Météo distribuée/installée : **142 577 octets**, SHA256 `f853e1d46c887209ed3dad4c56d592a79bc9e769102654095ea2a7c6f6edc093`. Personnes : **38 462 octets**, SHA256 `80caf1146f0af5a175a6a2763239fe1ee935259beb28c7ffa4a57c04ca82baf6`, inchangé depuis `v0.1.2-rc.1` (Person Rich 3.4.7, Person History Map 1.4.2). Les empreintes des fichiers installés ont été recalculées lors de l’installation météo.

La remarque mineure sur la documentation HACS conduit à aligner README/catalogue/état et à contrôler la documentation avant publication puis après déploiement. Aucune anomalie fonctionnelle nouvelle signalée ; aucune matrice exhaustive éditeurs/thèmes/mobile ni promotion stable n’est déduite de la recette ciblée. Le banc de capture indisponible ne remet pas en cause les essais natifs de l’utilisateur.

**Prochaine étape : revue consolidée de la PR draft Garage #13**, puis décision séparée de fusion/publication. Portail #14 et historique #10 restent séparés. La maintenance du socle RC.8 ne bloque pas ces lots et son adoption complète n’est pas revendiquée.

## Historique clos : Personnes `v0.1.2-rc.1`

Le lot `v0.1.2-rc.1` est **publié, installé via HACS, chargé dans le navigateur et validé par la recette Home Assistant ciblée de l’utilisateur**. La [clôture de supervision](https://github.com/smornierHA/ha-board/pull/11#issuecomment-5597988326) consolide les preuves techniques et la confirmation reçue le 9 septembre après rafraîchissement de la vue Personnes.

| Étape | État prouvé | Référence |
|---|---|---|
| Code | Fusionné sur `main` par la [PR #11](https://github.com/smornierHA/ha-board/pull/11) | `21c8212f8ae47fb3ff7d86131dd7c821c688b46e`, arbre `c6148511137da9ddef61d34384df3de052fe0d1b` |
| CI intégrée | Réussie ; 43/43 contrats sources et bundle, régression ville incluse | [run 34258176907](https://github.com/smornierHA/ha-board/actions/runs/34258176907) |
| Publication | Candidate publiée | [v0.1.2-rc.1](https://github.com/smornierHA/ha-board/releases/tag/v0.1.2-rc.1), [preuves de livraison](https://github.com/smornierHA/ha-board/pull/11#issuecomment-5589311573) |
| Artefact | Bundle identifié | `ha-board.js`, 38 462 octets, SHA256 `80caf1146f0af5a175a6a2763239fe1ee935259beb28c7ffa4a57c04ca82baf6` |
| Installation HACS | `v0.1.2-rc.1`, aucune mise à jour en attente | [contrôles techniques](https://github.com/smornierHA/ha-board/pull/11#issuecomment-5597510216) |
| Chargement navigateur | Confirmé par l’utilisateur après rafraîchissement forcé | [confirmation du 9 septembre](https://github.com/smornierHA/ha-board/pull/11#issuecomment-5597988326) |
| Recette HA ciblée | Compact/détail et navigation confirmés par l’utilisateur, sans anomalie signalée | [confirmation du 9 septembre](https://github.com/smornierHA/ha-board/pull/11#issuecomment-5597988326) |
| Retour arrière | `v0.1.1-rc.1` reste disponible ; downgrade non rejoué dans ce lot | [procédure HACS](HACS.md) |
| Stable | Non promue | critères S2–S4 et décision S5 de la [roadmap](ROADMAP.md) distincts |

Composants livrés : Person Rich 3.4.7 et Person History Map 1.4.2. La réserve du banc de capture automatique Puppet ne remet pas en cause la vérification effectuée dans le navigateur utilisateur authentifié. Elle ne constitue pas non plus une preuve de campagne visuelle automatisée complète.

## Résultat du correctif visuel

`v0.1.2-rc.1` conserve les contrôles internes de provenance, date, cohérence des sources et séparation d’adresse, mais retire de l’affichage Person Rich :

- le bandeau de présence / dernière position ;
- le dépliant de qualité et tout son contenu ;
- la note de fraîcheur sous Proximité / Trajet / Destination.

Le libellé compact et détaillé utilise la zone HA nommée en priorité, sinon le nom de ville seul. Une rue, un code postal, un pays ou une donnée future/incohérente ne deviennent pas le libellé courant. La ligne d’adresse distincte reste affichée lorsqu’elle est rapprochable. La durée n’est accolée qu’à `Maison`, jamais à une ville hors domicile.

Les originaux dans `src/`, les types YAML, Person History Map, Memoji, batteries, équipements, navigation et blocs de trajet sont préservés.

## U3 et suites

L’ancien U3 « adresse dans les bulles historiques natives » est **écarté par décision utilisateur et non livré**. Aucun prototype supplémentaire n’est lancé. Son remplacement est le backlog [#10](https://github.com/smornierHA/ha-board/issues/10) : graphe historique durée + position dans chaque vignette Person Rich. Ce backlog reste séparé.

Le lot localisation [#8](https://github.com/smornierHA/ha-board/issues/8) est clos sur ce périmètre. Le lot météo #12 est également clos. Garage #13 puis Portail #14 suivent la [roadmap](ROADMAP.md) ; aucune modification Core/OS/NAS/Livebox/Frigate n’est incluse.

## Recharge · 27 décembre 2026

La [PR #41](https://github.com/smornierHA/ha-board/pull/41) prolonge le moteur hors ligne par le [registre 0.1.5](EV-HISTORY.md), la [supervision 0.2.0](EV-SUPERVISION.md) et la [maquette HTML 0.3.0](EV-PREVIEW.md). Candidats préparés et testés localement sur données fictives. Les preuves de CI par révision sont attachées à la PR. Le moteur accepte les états natifs en lecture seule. La collecte continue reste à installer sur mandat ultérieur. Sans modification du bundle, du tarif global, des ressources ni de la production. Validation de la maquette et calibration sur charge naturelle en attente.

### Complément du 27 décembre 2026 · véhicule 0.3.1 à 0.5.0

Sur la même PR #41, la révision [0.3.1](EV-PREVIEW.md) corrige les quatre régressions de consolidation, d’alerte et d’objectif. Le [collecteur 0.4.0](EV-COLLECTOR.md) a passé les quatre parcours de [recette Core isolée](EV-HA-ACCEPTANCE.md). La [carte Maison 0.5.0](EV-MAISON.md) réemploie le plan de #40 sans modifier cette branche.

Préparé et testé en local sur données synthétiques. La suite ordinaire compte 193 tests réussis, dont 174 véhicule. Le test Core facultatif de l’API a été exécuté séparément. La matrice Chromium couvre cinq écrans, trois formats et deux thèmes. La preuve CI datée de chaque combinaison figure sur la PR. Aucun changement de la distribution, aucune fusion ni publication. Les preuves éventuelles de mise en service sont séparées des vérifications du code. La vérification à la prochaine charge reste ouverte.

| Sortie locale | SHA-256 du candidat |
|---|---|
| Collecteur passif 0.4.0 | `6da96c12e8f588307394c039604c74c0ace78b4817058a41f2c6fe0772763fb1` |
| Profil facultatif Maison 0.5.0 | `8e20f0ecd05779ad5d5cc2bc9ea6bf2be8dc5e2a694fb691c730e2578586d189` |
| Module Lovelace 0.5.0 | `5d011d6d42db3c6f4b210fef5419344c4d53bfab1c2e50bebd058d6dc7950af1` |

### Seconde revue du 27 décembre 2026

Le collecteur passif 0.4.0 reste candidat. Les empreintes ci-dessus remplacent celles de `dd6f732` pour les trois sorties. La recette vérifie les 24 permutations du paquet final en trois parcours, le débranchement avant réception du pourcentage et la disponibilité après une perte de source. Les quatre phases de la recette isolée et les treize tests de l’API facultative ont réussi sous Core de laboratoire. [Maison 0.5.0](EV-MAISON-API.md) consomme le diagnostic agrégé. Les [aperçus iPhone 0.6.0](EV-IPHONE.md) restent hors paquets. Ni transport ni compte réel ne participent aux essais.

### Décision suivante du 27 décembre 2026 · Maison 0.5.0 et propositions 0.6.0

Cette décision prévaut sur les mentions antérieures de candidat passif. La collecte 0.4.0 issue de [8d81784](https://github.com/smornierHA/ha-board/commit/8d81784e282afe1461504b49f422d2942db3bf86) est validée par le responsable de l’installation. Elle reste inchangée. Aucun redémarrage, envoi réel, changement de tarif général ni déploiement des nouveaux profils à ce jalon. La [PR #41](https://github.com/smornierHA/ha-board/pull/41) reste en préparation. Aucun changement de #40 ou des ressources HACS.

- [da4d539](https://github.com/smornierHA/ha-board/commit/da4d539a047be2c8b45886f5ed8c845d8d74ac8b) conserve les observations originales, permet la confirmation du début, sépare les fins historiques incomplètes du direct, produit le diagnostic et rattache chaque alerte d’objectif au véhicule, à la session et à la cible.
- [f029833](https://github.com/smornierHA/ha-board/commit/f0298338b631251d1b6a2f657a3a26e17767ea20) prépare les accès et propositions locales. L’adaptateur mobile de laboratoire est exclu des paquets ordinaires. [8928cc2](https://github.com/smornierHA/ha-board/commit/8928cc240301314fcc7d1ac2b5c52b26f4e06bf3) prépare la carte et les scénarios. Le [plan commun](EV-INSTALLATION.md) donne les empreintes des fichiers, le parcours et le retrait.
- Recette locale sur données de test, 233 tests Python dont 214 véhicule. Sur Core 2026.2.3, huit étapes de [recette isolée](EV-HA-ACCEPTANCE.md), dont retour au passif sur le même registre, et 21 tests Maison avec l’option native. Les suites se recouvrent. Aperçu Chromium sur 18 scénarios, cinq écrans, trois formats et deux thèmes. Aucune validation sur téléphone physique ni sur la version Core cible pour cette édition. La preuve CI est à relever sur la combinaison exacte dans la PR.

### 27 décembre 2026 · qualification du transport iOS séparé

Le [serveur avec transport](EV-DELIVERY.md) de [bda38b0](https://github.com/smornierHA/ha-board/commit/bda38b0739e3be23a8e54714618bb681d43839c5) et la [carte avec réglages d’envoi](https://github.com/smornierHA/ha-board/commit/6ad5e5ad2bd8cd1869d2686b6576bd4d1397fe8b) sont préparés sur la PR #41. Les références du profil sont dans le guide. En local, 242 tests Python dont 223 véhicule et essais de la carte sur les deux thèmes. Sur Core 2026.12.3, huit phases de collecte et de transition réussies et vérification de l’action réservée aux administrateurs avec appareil fictif. La réception réelle reste un contrôle privé. Aucun déploiement ne se déduit de ces tests. Aucun changement de #40 ni publication.

### 27 décembre 2026 · Garage 0.5.1

La carte 0.5.0 et le serveur 0.6.0 avec transport constituent le point de retour constaté sur la cible. [Garage 0.5.1](EV-GARAGE.md) ajoute une composition distincte à partir de [cf64fbb](https://github.com/smornierHA/ha-board/commit/cf64fbb9ff3f393a6215f510fdd82afe4aacc598) avec les [contrôles Chromium](https://github.com/smornierHA/ha-board/commit/0430521be35f41c70a5f273aef038c1fa2a0e0b4). Vérifier sur la [PR #41](https://github.com/smornierHA/ha-board/pull/41) le résultat de la CI et le dernier état de déploiement. La distribution HACS ne change pas.

### 29 décembre 2026 · continuité des données du véhicule

[Moteur 0.3.2](https://github.com/smornierHA/ha-board/commit/ee257c888a66bae4d94ba1ca1c4cd3082ee2f39c), [collecteur 0.6.1](https://github.com/smornierHA/ha-board/commit/b0e94c31066e00773f8eb1e84661ff3d0d8ec4cd) et [Garage 0.5.2](https://github.com/smornierHA/ha-board/commit/16a6e8db04af5d2837869773e0cb0e0c584fcd58) préparés et testés localement. Les 265 tests Python passent. Le [guide de reprise](EV-CONTINUITY.md) distingue la ressource activable à chaud du processus chargé au redémarrage. Consulter #41 pour la CI et le dernier état des deux opérations.

### 30 décembre 2026 · fin de recharge déclarée

La [PR #41](https://github.com/smornierHA/ha-board/pull/41) prépare le collecteur Maison 0.6.2 et Garage 0.5.5. Le [guide de continuité](EV-CONTINUITY.md) décrit le suivi d’une ligne provisoire, l’attente après dix minutes et la confirmation administrative possible après quatre heures de silence. La fin déclarée reste distincte des observations constructeur. La recette porte sur la conservation de l’estimation, la clôture persistante, les cumuls et l’absence de renvoi historique. Distinguer les versions préparées, les fichiers installés et les versions réellement chargées.

### Compatibilité Garage 0.5.4 · 30 décembre 2026

La révision locale de fin confirmée prime sur un doublon de lecture ancien strictement identique. Le moteur et les archives du collecteur restent inchangés. Voir [la procédure de continuité](EV-CONTINUITY.md).

