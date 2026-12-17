## Programmes par lumière · 0.18.0-rc.8

Dans une pièce, ouvrir l’engrenage puis **Horaires** avec un compte administrateur. Sélectionner la pièce et la lampe. Le catalogue associe les lumières individuelles du plan et des zones Home Assistant, sans compter une deuxième fois les groupes. **Ajouter une lumière** permet de rattacher une lumière sans pièce au programme. Son affectation dans le registre des appareils reste intacte.

- Choisir **Semaine**, **Week-end** ou **Vacances**, puis **Ajouter une plage**. Chaque profil accepte 24 plages au maximum. Chaque borne peut être fixe, au lever ou au coucher du soleil, avec un décalage de ±360 minutes. La mention « +1 j » signale une fin le lendemain.
- Régler l’allumage simple, la luminosité ou le blanc variable selon le matériel. Une scène de la pièce peut modifier plusieurs appareils. Seule la lumière programmée reçoit l’extinction en fin de plage.
- Utiliser **Copier** pour remplacer les profils sélectionnés, puis vérifier les horaires sur la frise. Le curseur simule l’heure sans commander d’appareil. Les conflits entre plages actives, y compris au changement de jour, empêchent la validation.
- Enregistrer puis confirmer pour partager les modifications sur les écrans. En cas de conflit, recharger et vérifier les valeurs avant toute nouvelle écriture. Un horaire passé ne se rejoue pas. Une pause individuelle suspend également les extinctions et laisse l’état physique inchangé.
- **Réglages communs** conserve les assistants des règles historiques. Une première personnalisation transfère la lampe au moteur individuel. Pour une scène de nuit indivisible, les deux membres sont transférés ensemble. Des plages dissociées passent à l’allumage simple. Le mode individuel n’hérite plus des conditions communes de présence, de retour ou de coupure collective. **Rétablir les horaires d’origine** rend la main aux règles communes.
- La prolongation du repère saisonnier reste liée à la fin habituelle. Annuler la prolongation en cours avant une modification. Les lampes en état supposé peuvent être consultées et préparées en pause. L’activation exige un retour d’état fiable.

Avec le registre installé, chaque modification de programme actualise la frise de la lampe, dans le mode d’affichage choisi sur cet écran. La vue de la journée utilise le profil du calendrier de la maison. Les prévisions restent distinctes de la disponibilité et de l’état observé.

## Horaires partagés · 0.18.0-rc.7

L’engrenage des pièces programmées donne accès à **Horaires** aux administrateurs de Home Assistant. Le bouton **Affichage** ramène aux préférences locales. Ces dernières restent propres au navigateur. Les heures de la maison sont lues dans Home Assistant et transmises par des appels de service ciblés, uniquement après confirmation.

Les trois onglets permettent de préparer un profil sans l’activer. Pour les règles de chambre et de séjour, le calendrier choisit le profil. Pour le repère quotidien, le mode vacances est indépendant. La modification d’une heure passée ne rejoue pas le créneau. La pause suspend les allumages, tout en préservant les extinctions de sécurité. Le repère quotidien conserve sa prolongation datée et son annulation. Une prolongation encore active doit être annulée avant de modifier la fin.

Les réglages suivent les règles réellement installées. L’ambiance du matin et l’arrêt du soir sont collectifs. La lampe du soir a son propre décalage. Les membres d’une même scène restent synchronisés. Une lampe momentanément indisponible garde son programme visible avec un état incertain. Ses commandes restent bloquées. Un repère saisonnier explicitement masqué conserve sa règle de visibilité.

### Raccordement

Utiliser le [guide des règles et du retour arrière](NATIVE-LIGHTING.md). Pour une pièce, copier dans `rooms[].lighting_hours` les champs de `settings.bedroom` ou `settings.living` fournis par le générateur et ajouter `kind: bedroom` ou `kind: living`. Ajouter pour cette dernière la clé `accent` avec la lumière du soir. Les valeurs sont des identifiants, jamais des heures dupliquées dans le tableau de bord. Conserver les associations `light_programs`.

Exemple fictif d’un repère quotidien équipé de son programme partagé.

```yaml
markers:
  - id: reading
    point: [20, 45]
    entity: light.example_reading
    room: example
    status_entity: sensor.example_next
    schedule:
      weekday_entity: input_datetime.example_week
      weekend_entity: input_datetime.example_rest
      vacation_entity: input_datetime.example_leave
      vacation_mode_entity: input_boolean.example_leave
      enabled_entity: input_boolean.example_active
      off_entity: input_datetime.example_end
      extension_entity: input_datetime.example_extension
      script_entity: script.example_extend
```

Le formulaire vérifie les valeurs, les droits de session et la cohérence du brouillon avec les états reçus. Il attend le retour de chaque écriture avant de poursuivre. Une mise à jour sur plusieurs assistants reste séquentielle. En cas d’interruption, relire les changements confirmés avant de reprendre. Les droits et validations côté Home Assistant restent déterminants.

## Plages des automatisations natives · 0.18.0-rc.6

Avec les commandes compactes, associer les lumières de la pièce à leurs capteurs dans `rooms[].light_programs`. Reprendre cette association sur la fiche directe et le plan de l’étage. Une lumière déjà présente dans la pièce peut afficher la frise sans repère. Ce réglage ne crée aucune lampe et ne modifie aucun groupe.

```yaml
rooms:
  - id: atelier
    entities: [light.demo_table, light.demo_bibliotheque]
    light_programs:
      light.demo_table: sensor.demo_plages
      light.demo_bibliotheque: sensor.demo_plages
```

Le capteur publie dans son état une liste JSON de couples début et fin. Chaque instant porte sa date et son décalage UTC. Exemple fictif avec deux plages, dont une à cheval sur minuit.

```json
[["2025-02-08T06:00:00+01:00","2025-02-08T09:00:00+01:00"],["2025-02-08T17:10:00+01:00","2025-02-09T08:20:00+01:00"]]
```

Limiter chaque plage à 24 heures, sans chevauchement, et l’état à 255 caractères. Conserver la plage de la veille jusqu’à sa fin. Le cadran montre la partie du programme qui couvre le jour civil de Home Assistant. La tuile affiche le prochain début prévu si la lampe est éteinte ou la prochaine fin prévue si elle est allumée, aujourd’hui ou demain. Une condition de présence ou de scène peut empêcher l’action. Seul l’état de la lampe détermine le libellé **Allumé** ou **Éteint**.

Une liste vide `[]`, une source indisponible ou des dates inexploitables ne génèrent aucune échéance. Les quatre styles et les préférences locales s’appliquent aussi à ces prévisions. Le programme avec prolongation et l’échéance datée d’un repère gardent la priorité. La lecture des plages n’ajoute aucun bouton de prolongation et n’envoie aucune commande. Pour revenir à la version précédente, retirer uniquement `light_programs` puis rétablir l’URL de la ressource précédente et recharger.

## Préférences d’affichage · 0.18.0-rc.5

Ouvrir une pièce puis l’engrenage près de l’étage. Choisir **Maison**, **Pièce** ou **Lumière**. L’exemple du tiroir illustre le style choisi. **Enregistrer** applique le brouillon aux cartes du même plan, pour le compte et le navigateur courants. **Annuler**, la croix, un clic extérieur ou Échap abandonnent le brouillon. Aucune de ces opérations ne pilote d’appareil.

| Style | Tuile avec programme ou échéance |
| --- | --- |
| `detaille` | Grande tuile avec axe horaire, courbe solaire, cible et temps restant |
| `arriere-plan` | Courbe en filigrane et plage lumineuse dans la tuile. Valeur par défaut |
| `micro-barre` | Jauge de 3 px en bas, plage prévue et curseur |
| `desactive` | Aucun graphique. Les commandes et les alertes restent disponibles |

En mode compact, les formats courts visent 96 px de hauteur aux largeurs testées. Un éclairage sans programme et sans échéance exploitable garde sa tuile classique. Un style préparé pour cette lumière prendra effet quand une source valide deviendra disponible. Le calendrier, le bouton de prolongation et son annulation restent indépendants du choix graphique. L’exemple de la lampe dans le tiroir est fictif.

### Configuration et priorité

Extrait à fusionner par identifiant dans les cartes existantes. Voir aussi la [vue de démonstration complète](../examples/compact-room.yaml).

```yaml
preferences_id: demo-plan
timeline_mode: arriere-plan
compact_controls: true
rooms:
  - id: bureau
    timeline_mode: micro-barre
    section_order: [climate, covers]
markers:
  - id: guirlande
    timeline_mode: detaille
```

La valeur la plus précise l’emporte pour chaque option. La lumière a priorité sur la pièce qui a priorité sur la maison. À portée égale, le réglage local passe avant le YAML. Le tiroir affiche la source de chaque réglage. Pour une lumière sans repère, le fragment peut utiliser le dictionnaire `rooms[].light_timeline_modes` indexé par entité. Un choix explicite sur un repère est prioritaire sur ce dictionnaire.

Pour le plan et ses fiches directes, reprendre le même `preferences_id` et le même libellé d’étage (`floor`, sinon `level_name`). À défaut de libellé, la clé utilise l’identifiant du niveau. Les pièces utilisent leur `id` et les lumières leur identifiant d’entité. Donner des identifiants de préférences distincts aux plans indépendants. La valeur implicite est `default`. Les étages secondaires placent leurs dérogations dans `levels[].rooms` et `levels[].markers`.

**Maison** et **Pièce** permettent de choisir la densité et de déplacer un bloc avec les flèches. Les sections absentes du YAML suivent dans l’ordre habituel, les sections vides restent masquées. Déclarer `compact_controls` à la racine pour activer la nouvelle interface sur toutes les pièces. Retirer les répétitions au niveau des pièces pour qu’elles héritent de la densité choisie pour la maison. Sur cette interface, désactiver le mode compact espace les commandes. Les anciennes cartes sans activation gardent leur présentation.

### Enregistrement et retour au YAML

- **YAML → Copier le YAML** exporte les réglages d’affichage du niveau ouvert et des pièces accessibles dans cette carte. Ce fragment inclut le brouillon. Conserver les horaires, entités, positions et autres propriétés lors de la fusion. L’export ne remplace jamais le tableau de bord.
- **Style initial** ou **Rétablir** enlève une seule surcharge. **Réinitialiser au YAML → Enregistrer** efface toutes les surcharges du plan pour ce compte sur ce navigateur.
- Les valeurs validées sont enregistrées dans `localStorage` par origine, compte et plan. Les cartes et onglets ouverts se synchronisent. Si une autre fenêtre a modifié les préférences entre-temps, rouvrir le tiroir pour repartir des dernières valeurs. Si le stockage est bloqué, les préférences restent temporaires sur la page.
- Pour revenir à la version précédente, rétablir les anciennes propriétés des cartes depuis la copie préalable, remettre la ressource unique à son ancienne URL et recharger. Les options locales n’affectent ni le serveur ni l’ancienne carte.

Contrôles reproductibles avec `node scripts/build_home_plan.mjs`, puis `node tests/home-plan-compact-timeline.mjs` et `node tests/home-plan-preferences.mjs` en définissant `CHROME_BIN` pour Chromium. Les jeux de données sont fictifs.

## Frise jour et nuit · 0.18.0-rc.4

Le [modèle de pièce](../examples/compact-room.yaml) comporte un éclairage programmé. Avec `compact_controls`, le repère `schedule` et le capteur `status_entity` suffisent. Le calendrier du jour reste visible en cas de changement manuel. La tuile distingue la plage prévue, l’état reçu et le temps restant. Le décalage d’un soir prolonge le trait de trente minutes. Les états en cours ou en échec conservent leur texte. Le masquage hors saison reste prioritaire.

Pour une lampe sans calendrier mais avec une extinction datée, ajouter un seul champ au repère ou utiliser le champ **Extinction prévue** de l’éditeur. Exemple pour un repère fictif de la pièce témoin.

```yaml
- id: lecture
  entity: light.demo_lecture
  room: sample
  name: Lecture
  point: [35, 40]
  off_deadline_entity: input_datetime.demo_fin_lecture
```

Le champ accepte aussi un capteur ISO avec décalage horaire. Il exclut `schedule`. Une échéance future aujourd’hui ou demain produit un trait à partir de maintenant si la lampe est allumée. La date de demain est indiquée en texte. Le cercle de fin n’apparaît que le jour de l’extinction. Une heure sans date et un capteur indisponible ne suffisent pas. Aucun horaire n’est déduit d’un simple allumage.

Le cadran couvre le jour civil dans le fuseau de Home Assistant. Il se recale à chaque minute et au retour au premier plan. Les événements de `sun.sun` priment s’ils concernent ce jour. Pour un événement déjà passé, le composant peut calculer une estimation locale d’après la configuration géographique de HA. L’infobulle et le libellé accessible signalent l’estimation. Sans référence solaire exploitable, le rail horaire reste seul. Le composant ne transmet aucune coordonnée à un service externe.

La version 0.18.0-rc.4 a été installée et contrôlée en production le 13 décembre 2026. Pour l’installer, vérifier l’empreinte du fichier, puis remplacer l’URL de la ressource autonome existante en gardant son identifiant et son type module. Pour revenir à 0.18.0-rc.3, restaurer l’URL versionnée précédente et recharger la page. Garder une seule ressource active. Aucun changement de programme n’est requis. Les assistants de l’[observation à blanc](LIGHT-OBSERVER.md) sont indépendants et ne doivent pas apparaître comme échéances réelles.

## Ordre des blocs par pièce · 0.18.0-rc.3

Dans l’éditeur, choisir le niveau et la pièce, activer les commandes compactes et ouvrir **Ordre des blocs de commande**. Les flèches déplacent chaque bloc. Le bouton **Rétablir l’ordre par défaut** retire la préférence de la pièce sélectionnée.

```yaml
rooms:
  - id: studio
    compact_controls: true
    section_order: [climate, covers]
    climate_entities: [climate.demo_thermostat]
    entities: [cover.demo_unique, light.demo_liseuse]
```

Le [tableau de bord de démonstration](../examples/compact-multiple-rooms.yaml) contient le modèle complet. Chaque carte conserve sa configuration. Reprendre la même liste dans les entrées de `rooms` ou `levels[].rooms` des différents accès, y compris les cartes `room_only`.

Une liste partielle suffit. Les sections restantes suivent l’ordre habituel `lights` (éclairages), `covers` (volets et écrans), `openings` (contacts), `favorites` (accès rapides), `media` (multimédia), `climate` (chauffage). Les répétitions ne produisent qu’un bloc. Les clés inconnues déclenchent un message de configuration. Les blocs sans contenu restent masqués. Le chauffage se déplie à l’entrée quand `climate` est explicitement en tête. L’utilisateur peut le replier. Les changements d’état respectent son choix. Les commandes collectives et les limites des moteurs restent inchangées.

Pour annuler la personnalisation, retirer `section_order` des accès concernés. Pour revenir au module précédent, rétablir ensuite son URL versionnée et recharger le navigateur. Les équipements et automatisations restent en place.

## Commandes de plusieurs pièces · 0.18.0-rc.2

L’[exemple à deux pièces](../examples/compact-multiple-rooms.yaml) utilise uniquement des entités fictives. Activer `compact_controls: true` dans chaque pièce voulue, y compris les entrées de `levels[].rooms` et celles des cartes dédiées. Le même rendu fonctionne avec les vues photo, galerie, 2D et 3D. Garder les associations de scène et les conditions de visibilité existantes. Pour une page directe, préciser `room_only: true` et `start_room` avec le même identifiant que dans le modèle.

- Le paramètre facultatif `presence_entity` cible le capteur binaire de la pièce. Les états « aucune présence » et « présence indisponible » sont distincts. Les badges ouvrent les signalements de la pièce, puis les fiches des appareils concernés.
- Une lumière indisponible garde sa fiche et perd son interrupteur. À partir de cinq lumières, la grille réduit les marges. Les groupes ne commandent que les membres disponibles.
- Un seul volet garde ses boutons individuels et son curseur. Dès deux volets, la barre du groupe propose ouverture, arrêt, fermeture et les positions 25, 50 et 75 %. Un écran de projection est exclu de ces commandes. Le groupe natif sert uniquement si ses membres correspondent aux cibles. En cas de disponibilité partielle, la carte adresse les membres compatibles.
- Lier les contacts des fenêtres aux ouvertures du modèle et, le cas échéant, au groupe de fenêtres. Cette liste prime sur les portes des appareils ménagers. Les entités dans `favorite_entities` donnent accès au robot, aux médias et aux équipements utiles. Le chauffage se déplie à la demande.

Pour revenir à la version précédente, restaurer uniquement les champs et sous-vues modifiés, puis l’URL antérieure de la ressource. Recharger le navigateur. Les automatisations et les groupes natifs restent en place.

## Commandes compactes et prolongation du soir · 0.18.0-rc.1

La [vue Lovelace fictive](../examples/compact-room.yaml) illustre la configuration complète. Avec `compact_controls: true`, la pièce affiche un seul titre, sa température, le bilan des lumières, la prochaine échéance et les commandes disponibles. Une lumière momentanément indisponible est signalée en rouge. Le repère saisonnier doté de `hide_when_unavailable` peut disparaître du décompte. Les autres pièces conservent leur affichage. Les scènes 3D prennent en charge ces commandes à partir du candidat suivant.

Pour accéder directement à la pièce, utiliser `start_room` et `room_only: true`. Pour entrer par le plan, ajouter les mêmes options à la pièce et à ses repères dans la carte existante. Un seul volet n’a pas de bandeau collectif. L’écran est indépendant. Sur un moteur inversé, `max_position: 90` limite le déploiement depuis la carte à 90 %, soit 10 % en position native. Ce réglage ne limite pas les autres interfaces du moteur.

### Installer la programmation

1. Créer les trois horaires décrits ci-dessous. Ajouter `input_datetime.demo_report` avec date et heure, sans valeur initiale forcée au démarrage. Régler une fois sa valeur sur `2000-01-01 00:00:00` pour signifier « aucune exception ».
2. Adapter le [script](../examples/scheduled-light-extension.yaml) et les deux modèles ci-dessous. Conserver une seule automatisation. Contrôler les identifiants du script, de l’automatisation et du capteur après enregistrement.
3. Renseigner les cinq champs de `schedule` sur le repère. La carte appelle `script.turn_on` avec `variables.operation` égal à `extend` ou `cancel`. Seul le script écrit l’exception. Les trois horaires habituels restent inchangés.
4. Vérifier la durée et les deux heures affichées, prolonger puis annuler avant l’échéance habituelle. La deuxième demande de prolongation ne cumule aucun délai. Une annulation durant les trente minutes supplémentaires demande une extinction immédiate.
5. Le report vaut uniquement pour la soirée dont l’heure normale plus trente minutes correspond à la date et à l’heure enregistrées. Une valeur périmée est ignorée. L’automatisation décale aussi le contrôle de confirmation à trois minutes après l’heure effective. La date reste valable lors d’un redémarrage ou si le report franchit minuit.

Pour restaurer la version antérieure, annuler le report avant l’heure normale, remettre les anciennes vues et l’URL versionnée précédente, puis restaurer ensemble le capteur et l’automatisation. Vérifier les références avant de retirer le script et l’aide de date. Aucune réinstallation de Home Assistant n’est requise.

## Suivi d’une prise à horaires fixes

Le [modèle d’automatisation](../examples/scheduled-light.yaml) et les [champs du capteur](../examples/scheduled-light-status.yaml) illustrent `status_entity`. Les horaires, les commandes et les alertes restent gérés par Home Assistant. La carte ne déclenche aucune action horaire.

1. Associer une prise, sa lumière, un indicateur de présence réseau et trois horaires de type `input_datetime` sans date. Les deux heures d’allumage précèdent l’heure d’extinction du même jour. Les identifiants sont fictifs.
2. Conserver la configuration précédente, puis adapter le modèle dans l’éditeur YAML d’une seule automatisation. Le contrôle trois minutes après l’extinction protège contre un échec de la séquence principale. Il s’applique si la prise est restée allumée depuis l’échéance. Un rallumage manuel postérieur est respecté.
3. Créer ou modifier un capteur de modèle en reportant les champs `state` et `availability` séparément. Vérifier l’identifiant effectif de l’automatisation dans `state_attr`. Associer le capteur à `status_entity` avec `hide_when_unavailable: true`.
4. Chaque cycle effectue au plus quatre demandes explicites. Le retour de la prise est attendu jusqu’à 10, 20, 30 puis 30 secondes. Une absence de confirmation déclenche une notification locale. Le délai des appels au fournisseur s’ajoute à ces attentes. Une panne durable peut empêcher toute commande.
5. Pour revenir en arrière, restaurer le capteur et l’automatisation enregistrés avant la modification. Ne pas exécuter deux programmations en parallèle.

La suite locale couvre le rendu des modèles et la structure des séquences. Elle ne simule ni le moteur de Home Assistant ni le fournisseur distant.

## Repères lumineux avec suivi — 0.17.0-rc.3

Dans l’éditeur, choisissez un repère associé à une entité `light`. **Entité de suivi** ajoute son état sous celui de la lumière dans la fiche de la pièce, dans les onglets **Commandes** et **Équipements**. Le nom et l’icône du repère identifient la lumière. Pour un compte à rebours, le capteur Home Assistant fournit un texte tel que « Allumage dans 35 min » ou « Extinction dans 1 h 05 ». La carte suit les changements du capteur sans créer de minuterie ni recalculer les horaires.

```yaml
markers:
  - id: guirlande
    room: piece_test
    point: [25, 30]
    entity: light.guirlande
    name: Guirlande
    icon: mdi:string-lights
    status_entity: sensor.prochain_evenement
    hide_when_unavailable: true
```

Les deux options sont facultatives. Si `hide_when_unavailable` vaut `true`, une lumière absente, `unknown` ou `unavailable` disparaît du plan, de la fiche et des commandes groupées de la carte. La même règle s’applique à `status_entity` quand il est renseigné. Le repère reste modifiable dans l’éditeur et revient dès que les états sont connus. Par défaut, la lumière reste affichée et seul le suivi indisponible est omis.

Si la pièce définit un `light_group`, la lumière doit en faire partie pour figurer dans **Commandes**. Le compte à rebours et le calendrier restent gérés dans Home Assistant.

## Plan — objets directs, médias et comptes PC du 31 octobre 2026

Le candidat autonome **0.16.0-rc.1** remplace les filtres et le rail caché par une grille directe de tous les objets associés. Les cartes personnelles démarrent en 3D dans des sections de deux colonnes, placées avant les autres blocs pour leurs utilisateurs. Un assistant administrateur temporaire prépare les comptes dédiés : la création et l’association attendent la saisie explicite des mots de passe dans Home Assistant. Aucun compte réel ni mot de passe n’est créé automatiquement. Le renderer prend en charge les fonds de bibliothèque et les cases réservées ; modèle, illustration et quatre photos privées sont raccordés sans données domestiques dans Git. Installé : neuf fichiers relus à l’identique, delta natif exact et 43 autres ressources conservées. Les comptes attendent toujours les mots de passe ; aucune création réelle ni recette iOS n’est revendiquée. Preuve : `evidence/home-plan-room-setup-2026-10-31.json`.

## Plan — confort mobile et médias du 31 octobre 2026

Le candidat autonome **0.15.0-rc.1** conserve la taille du visuel lors de la sélection mobile, avec commande en dessous. Les objets sont triés par catégorie dans une seule ligne défilante ; la vignette se parcourt indépendamment de l’ouverture d’une pièce. Les réglages lumière passent dans l’en-tête du bouton et les badges attachés aux ouvrants montrent un compteur lisible. L’application Art courante prévaut sur un attribut de statut contradictoire ; les alias multimédias partagent un seul équipement dans le plan. Ajoute deux silhouettes de consoles génériques, ajuste les modèles privés et rapproche légèrement le cadrage. Les intégrations complémentaires sont conservées, sans renommer ni supprimer leurs entités. Code/fixtures publics, photos, géométrie et associations domestiques privées. Installé : cinq fichiers relus à l’identique, delta natif exact et 43 autres ressources conservées. Les deux cartes personnelles sont actualisées. Aucun essai physique iOS, fusion ou release HACS revendiqué. Preuve et limites : `evidence/home-plan-mobile-media-2026-10-31.json`.

## Plan — commandes, signalements et pièces du 30 octobre 2026

Le candidat autonome **0.14.0-rc.1** unifie l’état et les commandes multimédias avec une source canonique et un passage explicite en mode Art. Les signalements s’attachent aux repères existants ou utilisent l’icône de l’appareil absent ; les consommables à états présent/confirmé/absent sont raccordés par règles privées. Le clic des pièces suit leur vrai contour, sans collision des rectangles ; le détail chauffage retourne à toutes les commandes et chaque lumière possède un accès séparé aux réglages. Une vue de pièce dédiée démarre directement en 3D pour les cartes personnelles, sans dépendre de l’accès aux registres. Le renderer ajoute un sofa, un lit sans tête optionnelle et des décors stylisés, conserve les fenêtres/volets avec les murs masqués et rend les écrans actifs lisibles sur leurs deux faces. Le modèle privé secondaire est recalé d’après les photos et descriptions ; la capture numérotée mentionnée n’était pas jointe. Tests purs et navigateur, contrats existants, rendu privé et configuration dédiée sans accès registre réussis. Installé : quatre fichiers relus, delta natif vérifié, deux cartes personnelles ajoutées et 43 autres ressources conservées. Données domestiques privées ; aucune commande physique, fusion, release HACS ou recette réelle des comptes enfants revendiquée. Preuve : `evidence/home-plan-refinements-2026-10-30.json`.

`media_options` choisit `entity`, `state_entity`, `command_entity`, des `aliases` et éventuellement `off_service: samsungtv_smart.set_art_mode`. L’état canonique gouverne le libellé, le bouton et l’animation. L’indisponibilité interdit la commande ; la confirmation reste celle de HA. Le mode Art est au repos. Le service supplémentaire est explicitement limité dans la validation.

Une carte `room_only: true` avec `start_room` et une seule pièce démarre dans son exploration ; le retour interne conserve la pièce. Déclarer ses `scene_entities` fournit les commandes même lorsque les registres sont inaccessibles. La visibilité native par utilisateur personnalise l’accueil et ne remplace pas les autorisations HA.

Les règles de signalement peuvent préciser `equipment_entity` et `equipment_icon`, distincts de l’icône du motif. Un contact associé à un ouvrant reçoit un badge adjacent ; les repères existants sont réutilisés et les groupes restent dédupliqués. Sans repère, le wrapper utilise une icône d’appareil. Un état revenu sain disparaît du résumé ; aucune notification externe n’est créée.

Les nouveaux objets `sofa`, `bed` avec `headboard: false` et `poster` avec `design: wanted | manga` restent des géométries bornées. Les surfaces arrière des écrans actifs utilisent le même shader et la même horloge, sans timer supplémentaire. Les fenêtres ignorent le masquage des parois ; les autres murs et placards conservent ce masquage.

Contrôles : `tests/home-plan-media.mjs`, `tests/home-plan-refinements.mjs` et suite existante. La recette navigateur comprend sélection réelle d’une zone concave, service Art simulé sans arrêt complet, retour chauffage, roue crantée sans action, ancrage à l’ouvrant, icônes d’appareils, démarrage dédié et géométrie arrière des écrans. Les données familiales et les captures de recette sont exclues de Git.

## Plan — deuxième pièce et détails du 30 octobre 2026

Le candidat autonome **0.13.0-rc.1** ajoute les primitives génériques ruban LED, bibliothèque à cases et purificateur vertical. Le modèle privé de la pièce pilote corrige trois détails sans déplacer les autres objets ; une seconde pièce reçoit ses vues 2D/3D, deux fenêtres et volets indépendants et douze associations natives vérifiées. Les scènes conservent éclairage solaire/local, sélection directe, édition des meubles et repères, cadrage et animations bornées. Les touches consécutives de placement lisent désormais la position enregistrée plutôt que celle du dernier dessin. Tests des nouvelles primitives, éclairage, interactions/éditeur et contrats existants réussis ; deux scènes privées sur quatre largeurs. Installé : quatre fichiers et configuration relus, seule ressource du plan actualisée et 43 autres conservées. Code et fixtures fictives publics ; photos, contours et associations domestiques privés. Preuve : `evidence/home-plan-room-expansion-2026-10-30.json`. Pas de fusion, release HACS ni recette physique iOS revendiquée.

Les objets `led-strip`, `shelf` et `tower-fan` utilisent la même scène locale. Les bibliothèques acceptent `columns` et `rows` entiers de 1 à 6 ; la géométrie est bornée. Les rubans suivent leur entité `light` et participent à l’éclairage de proximité. Un purificateur ne devient jamais une source de lumière. Les façades et placards utilisent `wallNormal` pour disparaître depuis l’extérieur. Les scènes de chaque pièce restent indépendantes ; la configuration d’une pièce ne remplace pas celle d’une autre.

# Plan de la maison — candidat autonome

`custom:home-plan-card` affiche un plan local, les pièces et leurs équipements réels. Le nom du sélecteur de cartes est **Plan de la maison**. Le candidat autonome ne modifie pas les distributions météo, Personnes ou Garage.

## Plusieurs niveaux

Le sélecteur du bandeau choisit le plan affiché. Le mode Lumières / Temp. / Ouvertures / Volets est conservé lors du changement ; les fiches précédentes sont fermées. Les associations, géométries et positions appartiennent à chaque niveau. Dans l’éditeur, choisir **Niveau** avant la pièce : déplacer un repère ne réécrit pas les positions d’un autre plan. Les politiques de volets et règles de signalement sont partagées. Une erreur de chargement conserve le sélecteur pour revenir à un autre niveau.

La configuration existante reste le niveau principal. `level_name` donne son libellé court. `levels` ajoute jusqu’à dix entrées uniques avec `id`, `floor`, `level_name`, `model_url` (ou `model`), `rooms`, `apertures` et `markers`. Ces listes sont propres au niveau et ne se mélangent pas aux listes du niveau principal. Les repères visuels mesurent 24 px, avec pictogramme de 14 px et cible tactile de 44 px. Un repère non concerné par le focus reste accessible avec une opacité réduite, comme les portes et volets.

Une pièce peut choisir une entité `climate` et `temperature_attribute: current_temperature` pour sa mesure ambiante. L’état `heat` et la consigne ne sont jamais utilisés comme température. Un modèle peut activer `compact_temperatures: true` pour une lecture à une décimale avec symbole degré sur le plan ; la fiche et le libellé accessible gardent la valeur complète et l’unité. Le périmètre **Pièces du plan** découvre aussi les diagnostics piles/défauts des zones du niveau et écarte les règles associées à un autre niveau. **Toute la maison** conserve une vue globale.

Les commandes groupées de volets découvrent également les autres niveaux natifs, développent les groupes en équipements terminaux et évitent un groupe identique au niveau courant. Les miniatures des volets et de l’écran restent inchangées.

## Proportions et ouvertures

La vignette du second niveau reprend les dimensions rendues de celle du premier ; le cadrage réserve l’espace nécessaire au-dessus des murs sans réduire l’échelle du dessin existant. Les boutons d’ouvrants et les jauges sont extérieurs et espacés selon la référence du premier niveau. Les placards du modèle privé épousent les limites des murs et baies, avec quatre vantaux pour les deux grands et deux pour les autres. Les coordonnées des repères d’équipement existants sont préservées.

## Chauffage et thermostats

La vue **Chauffage** remplace le libellé Temp. sur les niveaux équipés ; le mode technique `temperature` reste compatible. Le plan montre la mesure ambiante choisie, puis → la consigne en vue Chauffage. Il n’ajoute pas de repère flottant. L’activité utilise uniquement `hvac_action` : le mode `heat` et une température inférieure à la consigne ne prouvent pas une chauffe. Le mode HVAC définit l’activation : `heat` signifie **Activé**, `off` signifie **Éteint**. Une activité `idle` ou `off` avec mode Chauffage affiche **Activé · Au repos**, sans prétendre que le radiateur chauffe. Un profil STOP ne remplace jamais ce mode. Seul un vrai retour mode `off` + activité heating/cooling reste **À vérifier**.

Toucher une pièce équipée ouvre le thermostat, avec les commandes natives **Chauffage / Éteint** toujours accessibles, − / +, la mesure propre au régulateur, puis les profils dans **Profils du thermostat** replié. Le profil STOP conserve son libellé natif pour éviter de le confondre avec l’activation. Les détails HA restent accessibles. La fiche normale possède aussi un raccourci Chauffage. La mesure du thermostat peut différer d’un capteur indépendant explicitement choisi pour le plan ; la source est libellée. Auto, Confort, Éco, Hors-gel et STOP ne sont proposés que s’ils figurent dans les profils annoncés ; aucune programmation ni valeur de profil n’est inventée. Le panneau concerne le chauffage ; les autres fonctions éventuelles restent dans les détails HA.

Les thermostats sont découverts par les zones natives ou ajoutés explicitement avec `climate_entities` sur la pièce (sélecteur multiple dans l’éditeur). Les entités sont dédupliquées par niveau. Une consigne respecte les limites et le pas annoncés (0,5° si aucun pas n’est fourni). Sans cible ou bornes utilisables, le réglage reste désactivé. Les modes disponibles peuvent rester accessibles.

Une valeur demandée possède son propre état visuel ; elle n’est jamais écrite dans `hass.states`. Le retour HA confirme la cible. Après 15 secondes sans confirmation, la valeur native est réaffichée et la demande sans retour reste signalée. Des incréments successifs utilisent la dernière demande acceptée ; aucune relance automatique. Changer de niveau ou détacher la carte nettoie les demandes et temporisations. Les acquittements haptiques suivent le chemin de commande existant.

**Chauffage du niveau** présente les zones et ouvre leur thermostat. **Réglage pour tout le niveau** est replié : choisir une commande commune aux zones disponibles dans **Activation** ou **Profils du thermostat**, puis **Appliquer**. L’aperçu distingue le nombre de thermostats activés du nombre en chauffe. Les consignes restent individuelles. Les zones indisponibles sont ignorées et le bilan révèle les refus/échecs partiels. Aucun changement n’a lieu à la sélection d’un niveau, d’une pièce ou d’un mode dans le formulaire collectif.

Sources API : [Climate](https://www.home-assistant.io/integrations/climate/) et [Climate entity](https://contributors.home-assistant.io/core/entities/climate/).

## Côté de représentation du volet

Une ouverture peut définir `shutter_offset` dans le modèle ou ses associations : nombre de −40 à +40 unités du plan. Un décalage négatif place la barre à gauche d’un segment vertical ou au-dessus d’un segment horizontal ; un positif la place à droite ou en dessous. Les coordonnées du bouton restent indépendantes. Sans option, la convention existante est conservée (−12 vertical, +12 horizontal). Le décalage déplace seulement le dessin de progression ; le contact, les pourcentages et les commandes de volet ne changent pas.

## Utilisation

- Plan / Pièces change la présentation. Pièces, Lumières, Temp., Ouvertures et Volets sélectionne les informations mises en évidence. Lumières et Ouvertures montrent toutes les pièces équipées, même éteintes ou fermées ; les couleurs continuent de porter les états réels.
- Toucher une pièce ouvre sa fiche : illustration/photo, lumières, volets, contacts, détecteurs et autres équipements. Les équipements secondaires ouvrent leur fiche Home Assistant native.
- Toucher une fenêtre ou son repère donne les commandes du volet associé. Le pourcentage indique la fraction ouverte : 0 = fermé, 100 = ouvert. Les commandes respectent les capacités de l’entité ; une position inconnue désactive uniquement le réglage de position. Une entité indisponible désactive les commandes.
- Un contact physique reste indépendant du volet. L’orange repère une ouverture physique ; le bleu les volets. Les commandes n’inventent aucun retour d’état.
- Une porte commandée par impulsion présente **Actionner la porte** et un accès aux détails natifs ; aucun état physique n’est déduit de l’impulsion. Une protection de deux secondes évite les doubles appuis.
- Les commandes de volets se regroupent par pièce ; le mode **Volets** donne accès à **Tous les volets du niveau**. La fiche peut sélectionner les autres niveaux configurés, à partir de leurs groupes HA existants ; l’éditeur permet d’ajouter ces groupes. Les groupes sont développés en entités terminales et dédupliqués ; les équipements indisponibles ou sans la capacité demandée sont ignorés avec un bilan. Les écrans de projection et portes/portails ne sont pas inclus.
- Un écran de projection affiche **Déployer / Rentrer**, avec un pourcentage de déploiement et une course maximale configurable. La limite est appliquée aux commandes envoyées depuis cette carte ; elle ne modifie pas les automatisations ou commandes natives externes. Un ancien retour de position supérieur à la limite reste affiché fidèlement.
- Les groupes de lumières sont développés en lampes uniques. Un seul ensemble **Tout allumer / Tout éteindre** commande la pièce. Le mode Lumières propose **Toutes les lumières du niveau**, les commandes individuelles et les commandes groupées. Le sélecteur découvre les autres niveaux avec éclairages par les registres natifs zones/appareils/entités ; les exclusions du plan courant sont respectées et les membres de groupes sont dédupliqués. Les repères de lumière se commandent sur le plan et deviennent lumineux quand le retour HA les indique allumés.
- La fiche possède deux vues : **Commandes** (accès courants et favoris) et **Équipements** (informations et réglages regroupés par appareil, repliés par défaut). Les capteurs de porte de type enum, les prises et les réglages principaux sont inclus, indépendamment de leur domaine. Les diagnostics/configurations automatiques restent exclus ; ils peuvent être ajoutés explicitement.
- La température ambiante est choisie explicitement dans l’éditeur. Aucune mesure d’appareil n’est automatiquement utilisée comme température de pièce. Les icônes d’entités utilisent le composant natif HA et ses personnalisations.
- Les détecteurs de fumée, de gaz et de fuite au repos sont masqués sur le plan et dans les commandes courantes. Ils restent dans l’inventaire et dans le mode de placement. Leur repère apparaît lors d’un signalement ; une alarme de fumée/fuite est prioritaire, un défaut de capteur relève de la maintenance. La carte ne remplace pas les fonctions d’alarme des équipements.
- Le pied de carte compte uniquement les signalements actifs : **Alertes**, **À récupérer**, **Piles**, **Entretien**, **Actifs**. Le panneau distingue Priorités, À récupérer, Piles, Entretien et Infos, avec filtres de niveau et de pièce. Une priorité de fumée/fuite est mise en évidence ; les ouvrants physiques ouverts sont aussi prioritaires. Les piles faibles possèdent leur propre catégorie ; défauts et consommables relèvent de l’entretien. Les appareils raccordés au suivi persistant restent **À récupérer** jusqu’à une ouverture réelle de leur porte après la fin du cycle, même si le programme conserve son ancien état terminé. Voir [le suivi natif](HOME-PLAN-COLLECTION.md). Un cycle natif non raccordé reste un signal brut ; une consommation nulle ne suffit pas à déduire une fin de cycle. Chaque appareil concerné possède un seul repère de signalement dans sa pièce. Les informations d’activité gardent un petit pictogramme bleu discret. Le repère affiche le nombre de besoins indépendants et adopte la couleur du plus prioritaire : alerte, piles, entretien, récupération, information. Un appui ouvre tous ses signalements ordonnés, même de catégories différentes. Les deux filtres d’un réfrigérateur ne produisent qu’un seul repère, tout en comptant deux interventions distinctes. Les règles utilisent les états courants et ne créent aucune notification externe.
- Un robot sur sa base est exclu du compteur actif, y compris pendant lavage/séchage en station. Seuls nettoyage/déplacement de retour hors base sont proposés par la règle domestique.
- Les actions de commande émettent le signal frontend HA `haptic` de type `light` immédiatement après validation. Un échec émet `failure` ; une commande groupée produit un seul signal initial. Les boutons, repères et curseurs partagent ce chemin. Le mode de placement et la navigation n’émettent pas d’acquittement de commande. Le message visible distingue envoi, réception API et état physique. La vibration dépend de l’app Companion et des réglages système ; elle n’est pas garantie dans Safari.
- La jauge d’un volet est pleine fermé et vide ouvert ; le texte reste le pourcentage ouvert. Celle d’un écran suit son déploiement. Les illustrations retenues sont conservées.
- Un équipement d’un groupe affecté à une autre zone reste dans sa propre pièce. Les commandes de pièce ne suivent pas aveuglément les anciens groupes globaux.

## Ajouter ou associer un équipement

Accueil → Modifier le tableau de bord → Modifier la carte **Maison** → éditeur visuel.

1. Choisir la pièce.
2. Choisir sa zone Home Assistant et activer l’affichage automatique pour suivre les associations de cette zone. Les affectations d’appareils et entités se gèrent dans Paramètres → Appareils et services → Zones. Les entités sans zone propre héritent de celle de leur appareil.
3. Ajouter des entités dans **Équipements ajoutés à cette pièce**. Cela configure la carte sans déplacer l’appareil dans le registre global. Les équipements automatiques indésirables peuvent être masqués.
4. Dans Fenêtres et portes, associer séparément le contact physique, le volet et l’éventuelle commande motorisée.
5. Le plan de placement montre tous les repères existants, y compris ceux du modèle. Glisser un détecteur, une lumière ou la commande d’une ouverture pour le placer. Les flèches du clavier déplacent de 5 unités (Maj : 1 unité) ; les champs X/Y restent disponibles. Le déplacement d’une commande ne change pas la géométrie de la fenêtre. **Placer les lumières** ajoute les lumières de la pièce qui n’ont pas encore de repère.
6. Enregistrer la carte dans Home Assistant.

Les repères de signalement peuvent être déplacés comme les autres. L’option **Afficher seulement si un signalement est actif** les masque au repos ; ils restent visibles dans le placement. Les repères automatiques peuvent aussi être sélectionnés et enregistrés sans persister leur contenu de notification.

Les identifiants de pièces, ouvertures et repères restent stables lors des modifications. Aucun équipement n’est renommé ou déplacé globalement par l’éditeur de la carte.

## Signalements et mode Art

L’éditeur **Alertes et informations** choisit le périmètre du plan ou de la maison, les zones/équipements exclus, les contacts physiques supplémentaires et des règles d’état ou de seuil. Les diagnostics pertinents de pile/défaut sont surveillés même quand ils ne figurent pas dans les commandes courantes. Un appareil mobile ou une zone réseau peut être exclu du résumé sans modifier son registre HA.

Une règle peut utiliser `state_entity` comme source et `aliases` pour plusieurs entités du même équipement. L’exception `unless` permet de traiter un mode Art confirmé comme repos et `idle_label` l’affiche dans la fiche. Une source inconnue ne prouve pas que la TV fonctionne. Aucune présence réseau n’est assimilée à un PC allumé. Les règles de consommables doivent utiliser les états fournis par leur intégration ; **installed** ne signifie pas vide. `fallback_for` conserve un diagnostic agrégé seulement lorsqu’aucune règle détaillée de sa liste n’est active. Les problèmes indépendants sont comptés séparément ; deux sources de la même pile ne créent pas deux avertissements.

Le résumé se met à jour avec HA ; il ne mémorise pas d’anciennes alertes. Un cycle reste « terminé » tant que l’intégration conserve cet état. Les inconnus/indisponibles ne sont pas transformés en états sains.

## Configuration et fichiers

Le module est générique. Les plans, illustrations, photos et identifiants de l’habitation restent hors du dépôt public.

```yaml
type: custom:home-plan-card
name: Maison
floor: Rez-de-chaussée
model_url: /local/example/plan.json?v=1
rooms:
  - id: living
    name: Séjour
    area_id: example_living
    auto_area: true
    entities:
      - light.example_living
apertures:
  - id: living_window
    room: living
    opening_entity: binary_sensor.example_window
    cover_entity: cover.example_living
cover_options:
  - entity: cover.example_screen
    kind: screen
    max_position: 90
    invert_position: false
notification_scope: plan
notification_rules:
  - id: example_filter
    entity: sensor.example_filter
    level: maintenance
    label: Filtre du purificateur
    states: [replace]
markers: []
```

Le modèle JSON contient `bounds: [x,y,largeur,hauteur]`, les surfaces de `rooms` (id, path, x/y/w/h, label), le tracé `artwork`, les `apertures` (id, room, segment, control) et les `markers` (id, room, point). Les photos/illustrations sont des URLs locales. `model` permet aussi un modèle incorporé pour les tests. Seules les URLs `/local/` de la même origine sont chargées ; le tracé SVG est limité aux primitives de dessin, sans scripts ou contenu HTML.

## Construction et contrôle

`node scripts/build_home_plan.mjs` produit `candidates/home-plan/home-plan-card.js` avec le runtime Lit verrouillé par `package-lock.json`. Aucun import CDN ou dépendance à une autre carte à l’exécution. Les [notices propres au candidat](HOME-PLAN-NOTICES.md) recensent le runtime ; la licence BSD est incorporée dans le module. Les notices du package HACS existant sont conservées à l’identique.

`node tests/home-plan-browser.mjs` contrôle les thèmes et formats 320/390/736 px, les cibles de commandes, l’indépendance contact/volet, l’absence d’état optimiste, les capacités, indisponibilités, erreurs de service et de plan, l’éditeur, l’héritage de zone et le nettoyage des abonnements, le dédoublonnage des groupes, les portes enum, les limites de course et les cibles des commandes groupées, ainsi que le glisser-déposer et le déplacement clavier sans action physique. Il utilise des doubles HA et ne commande aucun équipement réel. `CHROME_BIN` sélectionne Chromium. Les contrôles privés peuvent utiliser un modèle fourni hors Git.

`node tests/home-plan-notices.mjs` teste sans navigateur la classification, les inconnus, la déduplication, le mode Art, les consommables, les niveaux et la récupération. Ces contrats sont raccordés à la CI existante. Le banc navigateur reste local.

## Installation candidate et retour arrière

Avant modification, conserver la carte remplacée, la liste des ressources et les propriétés des seuls appareils/entités déplacés. Publier le module et les actifs dans de nouveaux chemins, vérifier les empreintes relues, puis remplacer uniquement la carte ciblée avec le `config_hash` courant. Une seule ressource de module est ajoutée. Aucun redémarrage HA n’est nécessaire.

Inverse : remettre la carte préservée par l’API Lovelace, rétablir les zones et noms capturés pour les appareils/entités concernés, puis supprimer uniquement la ressource candidate ajoutée si la carte n’est plus utilisée. Ne pas restaurer une sauvegarde globale pour cette modification locale. Les zones nouvelles peuvent rester vides ; leur suppression est une action distincte. Ne supprimer aucun fichier antérieur.

Statut d’installation et preuves exactes : `HOME-PLAN-PREVIEW.md` et `evidence/home-plan-native-2026-10-25.json`. Une recette simulée ne prouve ni l’exécution physique des moteurs ni le rendu sur l’iPhone de l’utilisateur.

Sources du retour tactile : [Companion Haptics](https://companion.home-assistant.io/docs/integrations/haptics/), `home-assistant/frontend` `src/data/haptics.ts` blob `55fab84f604a9cea50def54cc30b02d979685a36` et `src/common/dom/fire_event.ts` blob `3fe1f5103a5fde8d304fd538ef20d801ad56d6b4`, lus le 29 octobre 2026. Événement DOM natif documenté, sans nouvelle dépendance.

## Explorer une pièce — 0.7.0-rc.2

Toucher une pièce ou la vignette ouvre une vue dédiée, avec visuel et commandes côte à côte sur grand écran et superposés dans le flux sur mobile. Illustration, photos et cadrage 2D restent accessibles. Une pièce disposant d’un modèle meublé ajoute les vues 2D/3D et des repères qui sélectionnent une commande, sans déclencher l’appareil. Sur mobile, la scène garde ses dimensions ; la commande sélectionnée apparaît en dessous sans défilement automatique. Les commandes existantes, miniatures de volets, haptique et retours natifs sont conservés.

Le plan propose + / − / recentrage (100–300 %), déplacement à la souris ou au doigt après zoom, et un glissement horizontal pour le niveau voisin à 100 %. Le défilement vertical reste disponible à 100 % ; le mode placement conserve ses coordonnées et son glisser-déposer. Les boutons de niveau restent accessibles au clavier.

Modèle privé facultatif par pièce : `scene_url: /local/rooms/example.json`, `scene_entities: {desk: light.example, shutter: cover.example}`. Un `scene` inline équivalent convient aux aperçus hors ligne. Format version 1 : `size: [4, 3.5]`, contour facultatif `outline: [[-2,-1.75],[2,-1.75],[2,1.75],[-2,1.75]]`, `objects: [{type: bed, at: [0,0,0], size: [1.4,1.2,2]}]`, `hotspots: [{key: desk, label: Bureau, icon: mdi:desk-lamp, at: [-1,1,0]}]`. Les coordonnées du modèle utilisent x, hauteur y, profondeur z ; rotation autour de y en degrés. Les dimensions et le mobilier reconstitués visuellement ne constituent pas un relevé coté.

Le renderer WebGL2 est local, sans CDN, dépendance 3D externe, abonnement HA ni boucle de rendu permanente. Il dessine au changement de caméra, d’état ou de taille ; seule une scène visible avec TV ou écran PC actif peut demander une animation bornée, décrite ci-dessous. À la sortie, observateur, frame, buffers, programmes, textures et contexte GPU sont libérés. Le cache de modèles est borné à huit ; les requêtes sont annulées et les réponses tardives ignorées. Sans WebGL2, le plan meublé 2D conserve les commandes. Les pièces sans scène continuent de fonctionner. Les photos, géométries et associations réelles restent hors du dépôt public.

## Objets interactifs et configuration de pièce — 0.8.0-rc.1

En 3D, les pictogrammes flottants laissent place aux objets eux-mêmes : toucher une télévision, un PC, un éclairage mural ou la fenêtre sélectionne sa géométrie en bleu et affiche les commandes associées. Cette sélection ne déclenche aucun service. La liste sous la scène reste disponible pour le clavier et les composants de petite taille. Le volet se sélectionne sur son coffre ou son tablier ; le cadre et le vitrage sélectionnent le contact de fenêtre. Une caméra de capture de couleurs peut partager l’entité de son éclairage d’ambiance, sans inventer un flux vidéo.

Le signal qui anime un objet est défini par `bind`, puis l’entité correspondante dans `scene_entities`. Un repère accepte `states` pour préciser ses états actifs ; par exemple `['home']` pour une détection réseau de PC. Ce signal reste distinct de la lampe du bureau. Une présence réseau ne confirme pas à elle seule que l’ordinateur est alimenté. Les écrans ont une face active orientée vers la pièce. La TV utilise une animation originale de style manga à 10 images/s au maximum, uniquement lorsqu’elle est active et visible. Sortie de pièce, mode photo/2D, scène hors champ, onglet masqué et réduction des animations arrêtent le rendu animé ; aucun abonnement ni polling HA n’est ajouté.

Dans **Modifier la carte**, choisir le niveau et la pièce, puis **Pièce 2D / 3D**. L’onglet comprend Disposition 2D, Aperçu 3D, choix de l’objet, déplacement tactile et au clavier, coordonnées, dimensions, rotation, couleur, cadrage initial et associations HA. Le déplacement groupé peut être désactivé pour ajuster un élément séparément. Les objets d’architecture verrouillés ne sont pas déplacés. Cliquer sur **Enregistrer** dans l’éditeur HA conserve les modifications dans la configuration de la carte, sous `scene` ; le modèle local initial est conservé sous `scene_url` pour rétablir la disposition. Les associations restent propres à cette carte. Aucune commande d’appareil n’est envoyée depuis l’éditeur.

Les identifiants `id` des objets et les groupes `group` permettent l’édition. Un repère peut suivre un objet par `object` et un décalage local `offset` : ses commandes restent alignées après déplacement et rotation. La configuration réelle, l’annotation, les photos et le mobilier domestique restent privés.


## Murs adaptatifs et écrans séparés — 0.9.0-rc.1

La scène efface les parois placées entre la caméra et l’intérieur de la pièce, avec une transition d’opacité suivant l’angle horizontal. Les parois opposées restent pleines. Le bouton **Murs** désactive ce comportement pour inspecter les volumes complets. Une paroi effacée laisse sélectionner l’objet situé derrière ; une paroi pleine conserve son occlusion. Le mode 2D reste inchangé.

Un objet d’architecture peut fournir `wallNormal: [nx, nz]`, normale horizontale dirigée vers l’intérieur, dans le repère global de la scène. Le renderer sépare les passes opaque/transparente et adapte les ombres sans reconstruire le mobilier lors de la rotation. L’architecture privée garde des identifiants stables. Le dressing `wardrobe-inset` représente deux portes au nu du mur, sans armoire autonome.

Le type `monitor` représente un écran orienté avec son pied ; plusieurs écrans peuvent partager `bind: pc`. Le bureau accepte `screen: false` pour retirer son écran intégré et `openRight: true` pour un piètement ouvert. Le jeu spatial est un dessin original du shader, animé au maximum à 10 images/s dans une unique minuterie partagée avec la TV. L’état PC reste celui de la source configurée ; une détection réseau ne devient pas une mesure d’alimentation.

Les Nanoleaf `lines` acceptent `segments: [[[x1,y1],[x2,y2]], ...]` et les `blocks` des `panels: [[x,y,largeur,hauteur], ...]` en coordonnées locales métriques, avant rotation de l’objet. Les formats précédents restent valides. Les segments et panneaux suivent le déplacement et la rotation du groupe ; leurs dimensions locales sont définies dans le modèle.


## Cadrage et vue initiale — 0.10.0-rc.1

Les parois proches définies par `wallNormal` sont désormais entièrement masquées, sans seconde passe transparente. Leur ombre et leur interception de la sélection sont retirées ensemble ; le bouton **Murs** restaure les volumes opaques. La géométrie reste en mémoire, sans reconstruction lors de l’orbite.

En 2D, la taille du SVG comprend ses marges. Le dessin reste centré et entier au cadrage initial ; ses commandes sont en haut à droite. La chaise suit les dimensions configurées. Les zooms 2D et 3D sont distincts : passer par le plan 2D ne remplace pas le cadrage 3D. `scene.camera.zoom` accepte 0,7 à 2,6 ; le zoom 3D initial vaut 1,12 sans valeur explicite, celui du plan 2D vaut 1. **Garder ce cadrage** conserve angle et zoom 3D.

Dans **Modifier la carte**, choisir niveau et pièce, puis **Vue par défaut de cette pièce** : Illustration, Plan 2D ou Vue 3D, puis enregistrer dans Home Assistant. Le champ de pièce `default_view` prend `illustration`, `2d` ou `3d`. Le choix s’applique à chaque ouverture de la pièce ; les onglets restent utilisables pendant la visite. Si l’image ou la scène choisie manque, la vue 2D prend le relais. En l’absence de configuration, le comportement précédent est conservé (3D si une scène existe, sinon illustration disponible, sinon 2D).


## Placer les entités sur le plan de pièce — 0.11.0-rc.1

Dans **Modifier la carte → niveau → pièce → Pièce 2D / 3D**, choisir **Équipements 2D**. Tous les repères du modèle sont affichés, y compris les équipements indisponibles. Toucher une icône ou la choisir dans **Repère d’équipement**, puis la glisser, utiliser les flèches (5 cm ; Maj 1 cm) ou saisir X/Y. L’association Home Assistant du repère sélectionné reste modifiable sous le plan. Terminer par **Enregistrer** dans l’éditeur HA.

`hotspots[].plan: [x, z]` remplace uniquement l’emplacement de l’icône dans le plan 2D, en mètres. Le meuble et l’ancrage 3D (`object`/`offset` ou `at`) sont conservés. **Replacer sur l’objet** retire cette position manuelle et rétablit le suivi automatique. Les positions sont chargées lors des visites et des éditions suivantes. Le zoom de travail reste conservé pendant le placement ; les drags annulés ne changent pas la configuration et chaque geste garde son identifiant de pointeur. Aucun placement ne commande l’équipement.

**Meubles 2D** conserve les outils de mobilier et **Aperçu 3D** permet d’inspecter le résultat. Un meuble intégré peut employer `wallNormal` pour disparaître entièrement avec le mur depuis l’arrière ; son cadre et ses portes partagent ce masquage.


## Lumière et définition — 0.12.0-rc.1

La scène 3D lit le soleil HA (`sun.sun` par défaut, ou champ de pièce `scene_sun_entity`) depuis le snapshot déjà transmis à la carte. L’élévation fait varier jour/crépuscule/nuit ; les volets des fenêtres utilisent leur `current_position` de 0 % fermé à 100 % ouvert, avec repli sur leur état explicite. Un état solaire ou de volet inconnu utilise une ambiance neutre. Les repères 2D restent sur leur fond clair.

La couleur RGB, la température de blanc ou HS et la luminosité des éclairages actifs déterminent des halos locaux sur le sol, les murs et le mobilier. Les objets partageant une même entité forment une seule source ; les repères dépourvus de maillage lumineux peuvent employer leur ancrage 3D. Le champ `plan` de placement 2D ne déplace pas une source lumineuse. Le nombre de sources envoyé au GPU est limité à huit. Le calcul est une approximation de présentation ; il ne remplace pas un relevé de lux et ne calcule pas des ombres séparées pour chaque lampe.

Sur pointeur fin, le dessin utilise 1,5x au minimum, jusqu’à 2,5x suivant la densité de l’écran et un plafond de 2,6 millions de pixels ; les ombres passent à 2048 px. Sur appareil tactile, le plafond reste 2x et 1,2 million de pixels, avec ombres 1024 px. Les limites du GPU sont respectées. Une écoute de changement de densité suit le passage entre écrans ou le zoom du navigateur, puis est retirée au détachement.

Les variations solaires modifient les uniforms sans reconstruire la géométrie. Un éclairage statique n’ajoute aucune boucle de rendu ; les règles de visibilité et la minuterie commune à 10 images/s des écrans animés sont conservées. Aucun service, polling ou abonnement HA supplémentaire. Vérifications locales : `node tests/home-plan-lighting.mjs` et `CHROME_BIN=... node tests/home-plan-ambience.mjs`.

### Navigation compacte de l’explorateur

La vignette du plan possède des boutons précédent/suivant, sans ouvrir la pièce. Sur ordinateur, le survol ou le focus d’une zone disposant d’une image met aussi la vignette à jour. Toucher son image ou son nom ouvre l’explorateur. Chaque niveau choisit parmi ses propres illustrations/photos disponibles ; aucun défilement automatique ni timer n’est ajouté.

Sous le plan meublé, tous les objets associés sont visibles dans une grille compacte. Les équipements sont triés par catégorie puis par nom ; aucun filtre ou défilement horizontal n’est nécessaire. Toucher un objet sélectionne sa commande sans déclencher l’appareil. La sélection conserve la caméra, les dimensions du canvas et la position de défilement.

Les modèles acceptent `type: console`, `variant: ps5` ou `variant: switch`, avec les mêmes coordonnées, rotation, taille et associations que les autres objets. Ces silhouettes procédurales n’ajoutent aucun réseau, texture distante, éclairage de pièce ou boucle d’animation. Une détection réseau reste présentée comme telle.

`media_options` déduplique les alias dans les commandes d’une pièce. Les règles de signalement doivent également déclarer leurs alias pour un seul résumé d’activité. Les connexions Cast, télécommande et TV natives peuvent rester disponibles ailleurs : leur suppression ne fait pas partie de ce regroupement visuel.

### Comptes PC et accueil personnel

`custom:home-plan-pc-setup` est un assistant d’installation temporaire, administrateur uniquement, inclus dans le même bundle. Il reçoit `profiles: [{room_id, name, username}]` et `view_index` (0 par défaut). Un éditeur natif permet de corriger ces libellés ; aucun mot de passe n’est accepté dans la configuration.

Au montage, un seul `config/auth/list` vérifie les comptes ; un échec ne lance aucune boucle de reprise lors des états HA. La soumission explicite crée au besoin un utilisateur `system-users`, sans droit administrateur, puis son identifiant Home Assistant. Les mots de passe restent dans les champs et les appels d’authentification natifs, sont effacés après soumission et ne sont ni journalisés, ni sauvegardés dans Lovelace. Un compte existant de même nom et identifiant est conservé ; un administrateur, un compte système ou une identité ambiguë sont refusés. Aucun changement de mot de passe existant.

L’assistant relit ensuite Lovelace, replace les deux cartes personnelles dans leurs sections de deux colonnes, ajoute les utilisateurs PC aux visibilités existantes et retire l’assistant. Une seconde lecture vérifie l’absence de modification concurrente avant sauvegarde. Après une réponse ambiguë, aucune écriture n’est rejouée automatiquement ; une nouvelle soumission commence par vérifier les comptes existants. La visibilité du tableau de bord personnalise l’accueil, sans limiter les permissions Home Assistant de l’utilisateur.

Contrats natifs vérifiés dans le code officiel de Core **2026.9.4** (`components/config/auth.py` et `auth_provider_homeassistant.py`), version de l’instance. Les tests utilisent des doubles : création réelle et connexion sur les PC attendent l’action de l’utilisateur dans le formulaire. Les appels de configuration ne passent jamais par une modification de `.storage`.

Pour une bibliothèque, `backed: true` ferme le fond entier ; `backed_columns: [0,1]` ferme seulement certaines colonnes (indices depuis zéro). `empty_cells: [[colonne, rangée]]` réserve une case, indices depuis zéro à partir du bas. Les entrées sont bornées et validées ; les lampes conservent leurs propres objets et attaches de sélection.


## Groupes et synthèse de pièce — 0.17

Les champs de pièce `light_group`, `cover_group` et `opening_group` choisissent des entités natives. L’éditeur visuel les expose dans **Équipements et zone de la pièce**. Le groupe de lumières définit les membres du bloc Éclairages ; celui des volets définit le bloc des volets de fenêtre, tandis que les écrans de projection conservent leurs commandes individuelles. Les exclusions et la zone de la pièce restent respectées.

Trois boutons au-dessus du visuel donnent le nombre actif/total : lumières allumées, volets ouverts et fenêtres ouvertes. Les états absents ou inconnus sont explicités. Un clic ouvre `hass-more-info` sur le groupe, ou sur l’entité unique. Sans groupe multi-entité configuré, le bouton rejoint les commandes de la pièce. Une sélection n’actionne aucun appareil. Les boutons sont visibles sur une ligne dédiée au téléphone, sans modifier la taille du plan à la sélection d’un objet.

Les blocs collectifs ont un engrenage ouvrant la fiche native. Le groupe reçoit une seule commande lorsque sa liste de membres développée correspond exactement à la portée, sans cycle, troncature, exclusion ou politique de course individuelle. Le chemin individuel conserve les limites et inversions si nécessaire. Les badges **25 %, 50 %, 75 %** expriment un pourcentage d’ouverture, ou de déploiement pour un écran ; ils ne suivent pas le remplissage visuel de fermeture. Les miniatures retenues restent intactes.

Les défauts attachés à une porte ou fenêtre affichent désormais l’icône de cet équipement avec son compteur, comme les autres repères. Le petit compteur circulaire isolé est retiré. La position reste attachée à l’ouvrant ; le détail indique toujours les raisons et leur niveau.

Les objets `lamp` acceptent `lamp_style: standard | photography | clip`. Le premier conserve le dessin existant, le deuxième dessine un pied à trois branches et une boîte à lumière, et le dernier une pince et une tête orientée. L’éditeur permet de choisir le style. Une console `variant: switch` peut fournir `joycon_colors: ["#e0c040", "#4080b0"]` ; les couleurs claires par défaut sont conservées. Ces primitives n’ajoutent ni requête réseau ni boucle d’animation.

La géométrie réelle, les cotes, le plan PDF, les photos et les associations sont conservés dans la référence privée. Les nouvelles cotes utilisateur priment sur les anciennes estimations ; les dimensions non mesurées restent approximatives.

Validation : `tests/home-plan-room-groups.mjs` couvre les cibles natives, les compteurs, les inconnus, les exclusions, les engrenages, les pourcentages, l’inversion d’écran, les cycles et les quatre largeurs. Les contrôles des modèles, de l’exploration, des signalements, de l’éclairage et de l’édition restent passants. Les essais de commande sont des doubles HA, sans action physique.


## Cadrage adapté à l’écran — 0.17.0-rc.2

Un modèle peut définir `camera.fit: true`. Le cadrage initial utilise alors la largeur réelle du visuel et conserve le contour du sol ainsi que les attaches d’équipements dans le cadre. `camera.zoom` reste le zoom souhaité maximal au démarrage. Les boutons +/− et les gestes gardent un zoom manuel relatif à cette vue ; Recentrer rétablit le cadrage initial adapté. L’option ne change pas les scènes qui ne l’activent pas.

Le calcul dépend du cadrage initial, du modèle et des dimensions de la vue, et reste en cache entre ces changements. Une sélection d’équipement ou une simple mise à jour d’état ne refait pas le cadrage. La hauteur du visuel reste constante sur mobile. Dans l’éditeur **Pièce 2D / 3D**, la case **Adapter le cadrage à l’écran** permet de choisir ce comportement ; **Garder ce cadrage** conserve l’option.

Le modèle privé a été recalé selon les corrections de mesure de l’utilisateur. Le dessin ancien joint sert uniquement à identifier les extrémités des cotes ; il ne remplace pas les corrections déjà retenues. Les valeurs réelles, coordonnées et pièces jointes restent dans la référence privée.

Validation ciblée : le test des modèles exerce le cadrage sur trois largeurs, le zoom manuel, son rétablissement et le rendu GPU. Les parcours d’exploration, sélection et édition restent passants. La recette privée contrôle les dimensions, les dégagements, les vues jour/nuit et la taille constante à la sélection. Les commandes natives déjà qualifiées ne sont pas rejouées physiquement.
