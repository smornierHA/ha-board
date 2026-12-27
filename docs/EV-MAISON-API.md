# Maison · API du véhicule 0.5.0

Préparation du 27 décembre 2026. L’édition passive 0.4.0 n’embarque ni ce module ni ses commandes. Seule la construction explicite avec `--maison` inclut [maison.py](../src/candidate/ev_collector/maison.py). Les deux éditions partagent le même registre SQLite. Le protocole est réservé aux administrateurs authentifiés de Home Assistant, y compris en consultation.

L’API utilise la connexion WebSocket de Home Assistant. La carte appelle `hass.callWS` avec un objet par requête. Chaque réponse réussie contient `entry_id`, `revision`, `preferences`, `report`, `diagnostics` et le booléen `error`. L’exemple ci-dessous utilise une entrée fictive.

| Type | Champs attendus | Effet |
|---|---|---|
| `ev_collector/view` | `entry_id`, facultatif si un seul collecteur est chargé | Lit le dernier rapport local disponible, sans interroger le véhicule |
| `ev_collector/preferences` | `entry_id`, `revision`, `preferences` complet | Persiste les réglages de ce véhicule puis actualise le rapport local |
| `ev_collector/place` | `entry_id`, `start` exact de la recharge en cours, `location` | Confirme le lieu de cette seule recharge dans le registre local |
| `ev_collector/session` | `entry_id`, `operation`, éventuellement `reference`, `expected_revision`, `fields` | Ajoute ou révise une session locale, puis relit le registre |

Les nombres reçus par la carte sont des nombres JSON, les instants des chaînes ISO avec décalage. Un coût ou un niveau inconnu reste nul. Le rapport suit le contrat [historique](EV-HISTORY.md), avec `live`, `history`, `totals`, `last_source` et les diagnostics d’import. Lorsqu’une actualisation échoue, `error` vaut vrai et le rapport peut encore être le précédent. Signaler l’indisponibilité, suspendre les estimations et relire avant toute nouvelle écriture. Une actualisation échouée peut suivre une écriture réussie.

## Diagnostic affiché par la carte connectée

Les quatre réponses contiennent le même résumé `diagnostics`. Cette partie de la réponse exclut les identifiants de capteur, les horaires, les observations brutes et les messages techniques d’erreur.

- `active` indique si la collecte fonctionne. `data_available` indique si les données requises sont suffisamment récentes et complètes. `missing_count` compte les informations obligatoires manquantes. Le retour de la seule heure de batterie peut donc laisser trois valeurs absentes.
- `health` résume l’état du collecteur. `pending` signale un traitement encore en attente. Sur arrêt, données douteuses, fin non consolidée ou diagnostic absent, la carte suspend les coûts en direct et conserve la consultation des sessions. Une entrée arrêtée encore visible dans le registre refuse les modifications. Une entrée totalement déchargée reste indisponible.
- `partial_sessions` compte les recharges partielles non exclues. `terminal_missing` isole celles dont le niveau de fin manque après un débranchement. La fiche signale « Fin de recharge à vérifier ». Corriger la ligne et lever son statut partiel sur justificatif, ou l’exclure si nécessaire.
- `history_incomplete` signale une lacune potentielle du registre entier, même hors de la période affichée. Les sommes déjà connues restent consultables. L’indicateur couvre aussi les conflits, les fins en attente, les événements invalides ou perdus et les reprises d’historique limitées ou en échec.

## Préférences par véhicule

La révision initiale vaut 1. Les premières hypothèses de prix, capacité utile et rendement viennent des options du collecteur. L’absence de prix donne une liste vide. Les prix prennent effet à minuit dans le fuseau de Home Assistant. Un jour ne peut figurer qu’une fois. Le rendement transmis est un pourcentage. Les objectifs quotidiens et manuels sont indépendants. Une cible initiale inférieure ou égale à 50 % est reprise en mode manuel afin de préserver l’ordre des seuils.

```json
{
  "type": "ev_collector/preferences",
  "entry_id": "demo",
  "revision": 1,
  "preferences": {
    "mode": "manual", "daily": 80, "manual": 95, "vacation": 50, "long_distance": 100,
    "pre": 77, "low": 15, "critical": 10, "recommend": 30, "vacLow": 45, "winter": true,
    "capacity": 40, "efficiency": 80, "tariffs": [{"since": "2024-06-01", "rate": 0.30}]
  }
}
```

La sauvegarde utilise un Store HA privé par entrée, avec écriture atomique et relecture avant application. Après la première sauvegarde, ces préférences sont prioritaires au redémarrage de l’édition Maison. Elles concernent les projections, les prochains imports et les ajouts manuels. Les anciennes sessions gardent leurs propres hypothèses. Les seuils de supervision sont préparés pour la suite. Cette API ne déclenche aucun envoi, aucune action véhicule et ne modifie aucun tarif général de Home Assistant.

## Lieu de la recharge en cours

Renvoyer sans conversion la chaîne `report.live.start` et choisir `home` ou `public`. Le serveur traite d’abord les événements en attente. Il exige ensuite un lieu encore inconnu, une charge active ou probable et une observation de moins de dix minutes pour le même début de session. Une fermeture, une donnée périmée ou une confirmation concurrente produit `conflict`. Relire la fiche. Une erreur de choix peut se corriger après clôture avec `edit`.

Le registre SQLite enregistre le lieu dans la transaction d’import. Cette indication survit au redémarrage et accompagne la clôture. Aucune position géographique n’est demandée. Le choix reste propre à cette recharge et le domicile ne se déduit jamais d’une recharge précédente. Seul `home` autorise le calcul au tarif domestique applicable. Le coût public reste inconnu sans justificatif.

## Registre et concurrence

- `add` reçoit `fields` avec `start` et `end` horodatés. Les champs disponibles sont `start_soc`, `end_soc`, `partial`, `location` (`home`, `public` ou `unknown`), `metered_kwh` et `receipt_eur`. Fournir une session achevée. Les prix et le rendement sont injectés côté serveur.
- `edit` reçoit la `reference` opaque, `expected_revision` de la ligne et seulement les champs à corriger. Pour changer les dates, fournir les deux bornes. Un justificatif peut être retiré en remettant sa valeur à null.
- `exclude` et `restore` exigent une référence et une révision, sans changement des champs. La suppression définitive n’est pas proposée.
- Les accès SQLite passent par l’exécuteur HA. Les modifications sont sérialisées par véhicule avec le collecteur. Le registre conserve chaque révision et refuse les chevauchements. Une concurrence sur les préférences ou une session produit `conflict`. Recharger la fiche avant de réessayer. Les révisions des préférences et de chaque ligne sont indépendantes.
- Une entrée absente ou ambiguë produit `not_found`. Les valeurs incohérentes produisent `invalid_format`. Après une erreur de stockage ou une perte de réponse, lire l’état avant de répéter une écriture.

## Recette et retrait

La CI standard lance les douze tests isolés [test_ev_maison.py](../tests/test_ev_maison.py) sur les fichiers du paquet Maison, avec un Store simulé, un exécuteur et des bases jetables. Une recette supplémentaire, à exécuter dans un environnement isolé disposant déjà de Home Assistant Core, couvre les schémas WebSocket natifs, le refus aux non-administrateurs et la relecture du Store réel.

```sh
EV_TEST_HOME_ASSISTANT=1 python -m unittest discover -s tests -p test_ev_maison.py -v
```

Les treize tests ont réussi localement avec Python 3.13 et Core 2026.2.3 sur données fictives. La recette invoque les gestionnaires enregistrés en mémoire. La compatibilité avec la version cible et le trajet complet dans le navigateur HA restent à contrôler. Pour retirer l’API, après sauvegarde et sur mandat, revenir au paquet passif et à ses options d’entrée. Conserver le registre et les sauvegardes des préférences privées. Ne pas modifier directement les fichiers internes de Home Assistant.
