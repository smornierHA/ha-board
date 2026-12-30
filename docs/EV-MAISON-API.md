# Maison · API du véhicule 0.5.0

**Complément du 27 décembre 2026.** Le [profil de production avec envoi facultatif](EV-DELIVERY.md) remplace les indications de construction, d’empreinte et de transport ci-dessous pour la variante explicitement choisie. Les profils antérieurs décrits ici conservent leurs limites.

Préparation du 27 décembre 2026. L’édition passive 0.4.0 n’embarque ni ce module ni ses commandes. Seule la construction explicite avec `--maison` inclut [maison.py](../src/candidate/ev_collector/maison.py). Les deux éditions partagent le même registre SQLite. Un administrateur désigne dans les options de chaque entrée HA les utilisateurs autorisés à consulter le véhicule. Par défaut, aucun lecteur supplémentaire. Le serveur exige un compte actif hors système et la permission HA de lire chacun des capteurs associés, en plus de la sélection du lecteur. Un administrateur garde son accès. Toute modification exige le droit administrateur côté serveur. Les restrictions visuelles de la carte complètent ce contrôle.

L’API utilise la connexion WebSocket de Home Assistant. La carte appelle `hass.callWS` avec un objet par requête. Chaque réponse réussie contient `entry_id`, `revision`, `preferences`, `report`, `diagnostics` et le booléen `error`. L’exemple ci-dessous utilise une entrée fictive.

| Type | Champs attendus | Effet |
|---|---|---|
| `ev_collector/view` | `entry_id`, facultatif si un seul collecteur est chargé | Lit le dernier rapport local disponible, sans interroger le véhicule |
| `ev_collector/preferences` | `entry_id`, `revision`, `preferences` complet | Persiste les réglages de ce véhicule puis actualise le rapport local |
| `ev_collector/place` | `entry_id`, `start` exact de la recharge en cours, `location` | Confirme le lieu de cette seule recharge dans le registre local |
| `ev_collector/session` | `entry_id`, `operation`, éventuellement `reference`, `expected_revision`, `fields` | Ajoute ou révise une session locale, puis relit le registre |
| `ev_collector/answer` | `entry_id`, `action` de l’offre actuelle | Accepte une cible indicative temporaire à 100 % sur cette seule session |

Le champ `can_admin` commande l’affichage. Les lecteurs ne reçoivent ni profil iPhone, ni destinataires, ni sélecteur de température, ni file, ni action de réponse. Le serveur communique le cas échéant la cible dérogatoire visible. Les administrateurs utilisent `recipients` et `temperatures` pour sélectionner les choix locaux reconnus. La proposition est à usage unique, valable cinq minutes au maximum sur une charge active cohérente au domicile confirmé. Un changement de contexte peut l’invalider plus tôt. Le [contrat des alertes](EV-IPHONE.md) décrit les règles de validation.

Les nombres reçus par la carte sont des nombres JSON, les instants des chaînes ISO avec décalage. Un coût ou un niveau inconnu reste nul. Le rapport suit le contrat [historique](EV-HISTORY.md), avec `live`, `history`, `totals`, `last_source` et les diagnostics d’import. Lorsqu’une actualisation échoue, `error` vaut vrai et le rapport peut encore être le précédent. Signaler l’indisponibilité, suspendre les estimations et relire avant toute nouvelle écriture. Une actualisation échouée peut suivre une écriture réussie.

## Diagnostic affiché par la carte connectée

Les cinq réponses contiennent le même résumé `diagnostics`. Cette partie de la réponse exclut les identifiants de capteur, les horaires, les observations brutes et les messages techniques d’erreur.

- `active` indique si la collecte fonctionne. `data_available` indique si les données requises sont suffisamment récentes et complètes. `missing_count` compte les informations obligatoires manquantes. Le retour de la seule heure de batterie peut donc laisser trois valeurs absentes.
- `health` résume l’état du collecteur. `pending` signale un traitement encore en attente. Sur arrêt, données actuelles douteuses, fin en cours de consolidation ou diagnostic absent, la carte suspend les coûts en direct et conserve la consultation des sessions. Une entrée arrêtée encore visible dans le registre refuse les modifications. Une entrée totalement déchargée reste indisponible.
- `partial_sessions` compte les recharges partielles non exclues. `terminal_missing` isole celles dont le niveau de fin manque après un débranchement. La fiche signale « Fin de recharge à vérifier ». Corriger la ligne et lever son statut partiel sur justificatif, ou l’exclure si nécessaire. Une ancienne fin manquante ne bloque ni le direct ni sa confirmation de lieu. Un chevauchement avec la session active bloque toujours la confirmation.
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
    "capacity": 40, "efficiency": 80, "tariffs": [{"since": "2024-06-01", "rate": 0.30}],
    "notifications": {
      "enabled": false, "recipients": [], "from": "00:00", "until": "00:00",
      "types": ["recommended", "low", "critical", "started", "interrupted", "prealert",
                "target", "override", "finished", "unplugged", "cold", "offline"],
      "private": true, "temperature": ""
    }
  }
}
```

La sauvegarde utilise un Store HA privé par entrée, avec écriture atomique et relecture avant application. Après la première sauvegarde, ces préférences sont prioritaires au redémarrage de l’édition Maison. Elles concernent les projections, les prochains imports et les ajouts manuels. Les anciennes sessions gardent leurs propres hypothèses. Les cycles de supervision continuent même quand la carte est fermée. Une erreur de cette fonction optionnelle remonte dans `supervision_error` sans arrêter la collecte. Cette API ne déclenche aucun envoi, aucune action véhicule et ne modifie aucun tarif général de Home Assistant.

## Lieu de la recharge en cours

Renvoyer sans conversion la chaîne `report.live.start` et choisir `home` ou `public`. Le serveur traite d’abord les événements en attente. Il exige ensuite un lieu encore inconnu, une charge active ou probable et une observation de moins de dix minutes pour le même début de session. Une fermeture, une donnée périmée ou une confirmation concurrente produit `conflict`. Relire la fiche. Une erreur de choix peut se corriger après clôture avec `edit`.

Le registre SQLite enregistre le lieu dans la transaction d’import. Cette indication survit au redémarrage et accompagne la clôture. Aucune position géographique n’est demandée. Le choix reste propre à cette recharge et le domicile ne se déduit jamais d’une recharge précédente. Seul `home` autorise le calcul au tarif domestique applicable. Le coût public reste inconnu sans justificatif.

## Registre et concurrence

- `add` reçoit `fields` avec `start` et `end` horodatés. Les champs disponibles sont `start_soc`, `end_soc`, `partial`, `location` (`home`, `public` ou `unknown`), `metered_kwh` et `receipt_eur`. Fournir une session achevée. Les prix et le rendement sont injectés côté serveur.
- `edit` reçoit la `reference` opaque, `expected_revision` de la ligne et seulement les champs à corriger. Pour changer les dates, fournir les deux bornes. Un justificatif peut être retiré en remettant sa valeur à null.
- `exclude` et `restore` exigent une référence et une révision, sans changement des champs. La suppression définitive n’est pas proposée.
- Les accès SQLite passent par l’exécuteur HA. Les modifications sont sérialisées par véhicule avec le collecteur. Le registre conserve chaque révision et refuse les chevauchements. Une concurrence sur les préférences ou une session produit `conflict`. Recharger la fiche avant de réessayer. Les révisions des préférences et de chaque ligne sont indépendantes.
- Une entrée absente ou ambiguë produit `not_found`. Les valeurs incohérentes produisent `invalid_format`. Après une erreur de stockage ou une perte de réponse, lire l’état avant de répéter une écriture.

Pour un début incomplet, fournir explicitement `start`, `end`, `start_soc` et `partial: false` à la confirmation. Le registre conserve la première observation et les révisions d’origine. Un ancien relevé à l’arrêt ne permet pas de déduire le moment où le câble a été branché. Ne jamais lever l’incertitude sans justificatif.

## Diagnostic de la prochaine charge

`analysis` est calculé automatiquement sur le rapport local dans l’édition commune. Priorité à la recharge active, sinon à la dernière non exclue. Les bornes civiles peuvent être corrigées sans créer de relevé. Le résultat donne les horaires, la durée, la progression, les instants source distincts, l’intervalle médian et le plus long, le retard médian de réception, les cycles tardifs ou futurs, les lacunes, la provenance des kWh et du coût. `losses` compte les événements essentiels explicitement indisponibles, jamais un nombre supposé de relevés que Renault aurait dû publier. `gaps` signale les intervalles d’au moins dix minutes ou une rupture ayant provoqué la clôture.

`forecast` peut rester nul. La prévision exige une charge explicite et fraîche, sans anomalie de continuité, avec au moins trois horodatages récents distincts, cinq minutes observées et un gain de deux points minimum. Au plus six cycles alimentent la pente. Un dernier palier, une vitesse incompatible ou une échéance hors des deux jours à venir suspendent l’affichage. Le coût aux 100 km dépend aussi de la distance saisie pour la période et de coûts complets.

Pour un registre passif 0.4.0, l’[outil en lecture seule](../scripts/inspect_ev_session.py) accepte une **copie SQLite cohérente et privée** obtenue avec l’API de sauvegarde SQLite. Ne copier ni le fichier actif seul ni un ensemble de journaux en cours de modification. Le contrôle rapide et le rapport portent uniquement sur la copie. La sortie JSON reste privée. Une base sans session donne `null`. Cette analyse ne tourne pas dans le collecteur 0.4.0.

```sh
python3 scripts/inspect_ev_session.py ../copie-privee.sqlite3
```

## Recette et retrait

La CI standard lance les tests isolés [test_ev_maison.py](../tests/test_ev_maison.py) sur les fichiers du paquet Maison, avec un Store simulé, un exécuteur et des bases jetables. Une recette supplémentaire, à exécuter dans un environnement isolé disposant déjà de Home Assistant Core, couvre les schémas WebSocket natifs, le filtrage des lecteurs et le refus des écritures aux non-administrateurs et la relecture du Store réel.

```sh
EV_TEST_HOME_ASSISTANT=1 python -m unittest discover -s tests -p test_ev_maison.py -v
```

Les 21 tests de ce fichier avec l’option native ont réussi localement avec Python 3.13 et Core 2026.2.3 sur données fictives. La recette invoque les gestionnaires enregistrés en mémoire. La compatibilité avec la version cible et le trajet complet dans le navigateur HA restent à contrôler. Pour retirer l’API, après sauvegarde et sur mandat, revenir au paquet passif et à ses options d’entrée. Conserver le registre et les sauvegardes des préférences privées. Ne pas modifier directement les fichiers internes de Home Assistant.
