# Sessions de recharge · adaptateur et historique 0.1.5, consolidation 0.3.1

Le [moteur de suivi](EV-CHARGING.md) prend aussi en charge les états Renault de Home Assistant (HA) et un registre SQLite local. L’adaptateur exploite uniquement les valeurs déjà présentes dans HA. L’importeur autonome ne crée ni abonnement aux événements, ni tâche planifiée, ni connexion réseau. Aucun accès au véhicule, au compte Renault ou à la configuration HA n’est nécessaire pour les essais.

## Contrat de lecture

[adapter.py](../src/candidate/ev_charging/adapter.py) accepte deux formes de relevés.

- Dans un contexte HA, `snapshot(hass, mapping)` lit les capteurs configurés avec `hass.states.get`. Il écarte les attributs. La capture de l’état courant s’effectue dans la boucle HA. Le traitement SQLite doit s’exécuter hors de cette boucle.
- Pour Recorder, `states` reçoit la liste complète de changements, à plat ou groupée par entité. Chaque changement contient `entity_id`, `state` et `last_updated` ou, à défaut, `last_changed`. Utiliser la précision d’origine, y compris les fractions de seconde. Un export minimal omettant les identifiants doit d’abord être complété à partir de la clé du groupe. Inclure les états initiaux de la période afin de retrouver les valeurs restées stables.

Les identifiants sont fournis dans une correspondance privée. Chaque alias de véhicule possède sa propre correspondance et son propre historique.

| Clé | Source HA | Rôle |
|---|---|---|
| `source` | `battery_last_activity` | Date de la batterie transmise par Renault, obligatoire |
| `soc` | `battery_level` | Pourcentage, obligatoire dans la correspondance |
| `plug` | `plug_state` | État détaillé du câble |
| `charge` | `charge_state` | État détaillé de la charge |
| `remaining` | `charging_remaining_time` | Estimation en minutes |
| `remaining_at` | Horodatage propre à la durée, si exposé | Omettre cette clé si l’horodatage n’existe pas |

L’heure de réception HA ne remplace jamais l’horodatage Renault. Les changements sont classés en UTC. Une nouvelle date de batterie consolide les valeurs connues et les changements reçus jusqu’à huit secondes plus tard, sans franchir le cycle suivant. Cette tolérance de regroupement est une hypothèse à contrôler. Les états `unknown` et `unavailable` effacent la valeur concernée. La perte de l’horodatage de batterie invalide la projection en cours. Les attributs HA, l’identité technique des entités et les coordonnées ne sont pas conservés en base.

## Consolidation du dernier pourcentage · correctif 0.3.1

La réception du dernier pourcentage peut être décalée par rapport à la fin de charge. La date de batterie Renault délimite chaque cycle. Les événements reçus exactement au même instant sont traités ensemble. Un changement de date source prend la priorité sur les compléments au cycle précédent.

- Après un signal explicite de fin ou de débranchement, seul le pourcentage peut compléter ce cycle au-delà des huit secondes habituelles. La tolérance est de 30 secondes incluses après le signal HA. Un nouveau cycle, une source indisponible ou un changement incompatible de statut coupe ce rattachement. Depuis le correctif du collecteur 0.4.0, le retrait du câble qui confirme un arrêt explicite conserve la fenêtre du premier signal sans la prolonger. Les contrôles de plausibilité du moteur continuent de s’appliquer.
- Si le niveau est encore celui du cycle précédent, la session reste en attente jusqu’au niveau final ou à l’échéance de 30 secondes. Une fin explicitement accompagnée d’un niveau conserve le délai court de huit secondes. Ces délais sont des hypothèses à contrôler sur les relevés. Après un arrêt suivi du retrait du câble, un ancien niveau hérité ne suffit plus. Sans niveau fiable, la clôture est partielle, son niveau final reste inconnu et `terminal_level_missing` appelle une vérification. La ligne est exclue des cumuls. Une saisie compensatrice ou son exclusion explicite résout le signalement.
- Si une session a déjà été importée avec un niveau plus bas, un dernier niveau cohérent rattaché à cette même clôture peut produire une unique révision automatique `consolidate`. Les mêmes bornes, le même niveau initial et un motif compatible sont requis. Le retrait du câble peut confirmer le motif d’arrêt. Une intervention manuelle interdit cette révision. Le compteur, le justificatif et les hypothèses initiales restent prioritaires. Une répétition de l’import ne duplique ni la révision ni le coût.

Le test de régression part de 40 %, passe à 42 % et reçoit 44 % neuf secondes après le signal de fin. Avec la capacité, le rendement et le prix fictifs ci-dessous, les cumuls affichent une seule session à 0,60 € en import global, par lots ou après réouverture de la base.

## Essai local sur un jeu fictif

Le module `python3 -m src.candidate.ev_charging.import_history` reçoit en argument un chemin privé de base dédiée et sur l’entrée standard un objet JSON. La valeur spéciale `:memory:` crée une base jetable pour un essai unique. Tous les exemples ci-dessous utilisent des données fictives. Les dates ont un décalage explicite et les prix sont en euros TTC.

```json
{
  "vehicle": "demo-a",
  "zone": "Europe/Paris",
  "as_of": "2032-04-09T12:16:00Z",
  "capacity_kwh": 40,
  "efficiency": 0.80,
  "max_input_kw": 11,
  "target_soc": 85,
  "tariffs": [{"since": "2032-01-01T00:00:00Z", "eur_per_kwh": 0.30}],
  "mapping": {
    "source": "sensor.example_clock",
    "soc": "sensor.example_level",
    "charge": "sensor.example_status"
  },
  "evidence": [{"start": "2032-04-09T12:05:00Z", "location": "home"}],
  "states": [
    {"entity_id": "sensor.example_level", "state": "40", "last_updated": "2032-04-09T12:00:01Z"},
    {"entity_id": "sensor.example_status", "state": "not_in_charge", "last_updated": "2032-04-09T12:00:02Z"},
    {"entity_id": "sensor.example_clock", "state": "2032-04-09T12:00:00Z", "last_updated": "2032-04-09T12:00:03Z"},
    {"entity_id": "sensor.example_clock", "state": "2032-04-09T12:05:00Z", "last_updated": "2032-04-09T12:05:01Z"},
    {"entity_id": "sensor.example_status", "state": "charge_in_progress", "last_updated": "2032-04-09T12:05:04Z"},
    {"entity_id": "sensor.example_level", "state": "42", "last_updated": "2032-04-09T12:10:01Z"},
    {"entity_id": "sensor.example_clock", "state": "2032-04-09T12:10:00Z", "last_updated": "2032-04-09T12:10:02Z"},
    {"entity_id": "sensor.example_clock", "state": "2032-04-09T12:15:00Z", "last_updated": "2032-04-09T12:15:02Z"},
    {"entity_id": "sensor.example_status", "state": "charge_ended", "last_updated": "2032-04-09T12:15:03Z"},
    {"entity_id": "sensor.example_level", "state": "44", "last_updated": "2032-04-09T12:15:05Z"}
  ]
}
```

Résultat attendu après import et après répétition du même import sur la même base, une seule session de dix minutes, de 40 à 44 %, 2 kWh estimés à la prise et 0,60 € estimé. La durée `duration_seconds` mesure le temps écoulé entre les deux relevés, pauses éventuelles comprises. Le prix domestique suppose une preuve explicite du lieu. Sans cette indication, le coût reste inconnu en l’absence de ticket.

## Corrections et audit

Chaque appel contient `vehicle`. L’absence de clé `operation` déclenche l’import ci-dessus. Les autres opérations portent exclusivement sur la base privée.

| Opération | Champs supplémentaires | Effet |
|---|---|---|
| `list` | `as_of`, `zone`, éventuellement `distance_km` | Toutes les révisions courantes, exclusions signalées. Les cumuls s’arrêtent à la date indiquée. |
| `add` | `fields` | Ajout manuel avec début, fin, données physiques et hypothèses |
| `edit` | `reference`, `expected_revision`, `fields` | Corrige uniquement les champs fournis puis recalcule le devis avec les paramètres conservés ou corrigés |
| `exclude` et `restore` | `reference`, `expected_revision` | Retrait des cumuls ou réintégration, sans suppression |
| `audit` | `reference` | Versions successives, opération et heure de chaque changement |

La clé `reference` renvoyée par le registre reste stable, même après correction du début. Pour `expected_revision`, reprendre le dernier numéro `revision` reçu. Une version dépassée ou un chevauchement de sessions actives annule la transaction. Un ajout manuel accepte les champs `start`, `end`, `start_soc`, `end_soc`, `capacity_kwh`, `efficiency`, `tariffs`, `location`, `metered_kwh`, `receipt_eur` et `partial`. Pour compléter une session partielle, contrôler ses deux bornes et corriger explicitement `partial`. Un ticket prévaut sur le devis et les kWh d’un compteur dédié priment sur l’estimation. Remettre ces justificatifs à null si une saisie était erronée.

```json
{
  "operation": "edit",
  "vehicle": "demo-a",
  "reference": "2032-04-09T12:05:00.000000+00:00",
  "expected_revision": 1,
  "fields": {"metered_kwh": 2.2}
}
```

Le résultat corrigé vaut 0,66 €, calculés sur l’énergie mesurée et le prix déjà enregistré. La version d’origine reste disponible dans l’audit.

## Reprise, confidentialité et limites

- Une transaction SQLite sérialise chaque import ou modification. Les changements normalisés sont uniques par véhicule, champ et heure HA. Deux valeurs différentes pour la même clé annulent l’import. Les observations déjà enregistrées permettent de reprendre une session ouverte après fermeture du processus. Un lieu confirmé reste associé à son début. Redonner les hypothèses et le barème daté à chaque import. Fournir le relevé final du compteur à la clôture. Un relevé intermédiaire ne vaut pas mesure finale.
- Pendant la consolidation, `deferred` signale la session en attente du dernier pourcentage. Relancer l’import à la réception des informations manquantes ou à l’échéance des délais ci-dessus, éventuellement avec `states` vide et une nouvelle heure d’observation. Le registre conserve le compteur et le ticket fournis lors de cette clôture différée, y compris après redémarrage. Ils s’appliquent uniquement au même véhicule avec le même début et la même fin. Des montants contradictoires pour cette clôture annulent l’import.
- Le registre fige le devis, le prix appliqué et les hypothèses à la première clôture consolidée. Un réimport ne réécrit ni ce devis ni les corrections. Hors consolidation autorisée, le champ `conflicts` signale les intervalles en chevauchement et les écarts avec la dernière version importée ou consolidée sur l’heure de fin, les pourcentages de départ ou d’arrivée et le caractère partiel. Consulter `audit` et, si nécessaire, corriger la session avec `edit`. Les totaux utilisent les dernières révisions non exclues.
- Le candidat relit les changements du véhicule pour chaque import. Il ne purge rien automatiquement. Avant une exploitation continue, mesurer la volumétrie et fixer une politique d’archivage. La base contient un historique sensible en clair. Employer un répertoire privé hors Git et hors serveur web, avec contrôle d’accès et stockage chiffré. Le fichier est créé en mode 0600 sur les systèmes compatibles.
- Avant un changement de version de la base, sauvegarder avec l’API de sauvegarde SQLite dans le stockage privé et vérifier l’intégrité sur copie. Le retrait du candidat consiste à arrêter les imports. Pour annuler une correction, utiliser l’audit et enregistrer une révision compensatrice. Ne pas écraser des observations plus récentes en restaurant une ancienne base.
- Les tests `tests/test_ev_adapter.py` et `tests/test_ev_history.py` utilisent des doubles HA et des fichiers temporaires. La prochaine recharge naturelle permettra de vérifier la cadence, l’ouverture réelle, la pause éventuelle et la clôture. Aucun essai physique n’est requis par la suite de tests.

## Ordre des événements · révision du 27 décembre 2026

Le [test de permutation](../tests/test_ev_terminal.py) fait arriver les quatre champs essentiels à une seconde d’intervalle dans les 24 ordres. Pour chaque ordre, comparer le lot de référence aux imports après chaque événement, puis à la même séquence avec arrêt et réouverture de la base après chaque écriture. Une contradiction provisoire conserve la date de la trame responsable de l’interruption. Le registre attend sa stabilisation avant de figer la session au dernier relevé fiable.

Le même test couvre un retrait neuf secondes après l’arrêt, le niveau final à douze secondes et la confirmation au cycle suivant. La borne à trente secondes est incluse. Le test vérifie l’exclusion des cas ambigus, les révisions existantes et l’unicité des cumuls.

## Début de recharge à confirmer et alertes historiques · candidat Maison 0.5.0

Si le premier relevé récent indique déjà une charge, le moteur conserve son heure et son niveau. Une interruption de dix minutes ou plus entre les observations rend le début incertain. La première observation disponible ne documente pas ce qui s’est produit pendant le stationnement. La recharge est marquée `start_unconfirmed` et reste partielle, hors cumuls. Si le conducteur ne connaît ni le début ni le niveau, il peut laisser la ligne en attente.

Après clôture, un administrateur peut confirmer les deux informations dans Maison. L’opération `edit` doit fournir l’heure du début avec son décalage, le niveau de départ et `partial=false`. L’API Maison attend également la date de fin, à retransmettre sans la déplacer si elle est exacte. Le niveau final doit être connu. Une confirmation à l’heure exacte de la première observation est possible si le niveau concorde. Un début renseigné plus tôt doit rester compatible avec le niveau observé, le plafond de puissance et les autres intervalles. Une confirmation valide produit une nouvelle révision avec `start_confirmed=true`. Elle ne crée aucune observation Renault et ne transforme pas les estimations en mesures à la prise.

Le rapport conserve `first_observed`, la clé `reference` d’origine et, après révision, un résumé `original` des valeurs de la première version. L’audit intégral conserve aussi les hypothèses et tous les devis. Le format SQLite reste le même. Pour une ancienne ligne partielle 0.4.0 sans marqueur de début et terminée par un arrêt ou un débranchement, demander une confirmation par prudence. Le premier document demeure intact.

Une fin antérieure inconnue reste visible dans `conflicts` et dans les compteurs d’historique. Elle ne modifie plus la disponibilité d’un nouveau relevé cohérent ni le droit de confirmer son lieu. Un chevauchement effectif entre une session active du registre et la recharge ouverte donne `live_conflict=true`, suspend la confirmation et exige une vérification. Les protections contre les pertes de données ou les relevés trop anciens continuent de s’appliquer.

Les [tests de réparation](../tests/test_ev_history_repair.py) exercent le paquet Maison sur des bases temporaires. Ils couvrent le stationnement prolongé, la confirmation manuelle et les refus, la reprise d’une ligne 0.4.0, l’ancienne fin manquante suivie d’une charge fiable, la perte de fraîcheur et un chevauchement actuel.
