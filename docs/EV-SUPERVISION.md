# Supervision de la recharge · révision 0.3.1

**Simulation hors ligne du 27 décembre 2026.** Les tests utilisent des relevés fictifs. L'évaluation ne contacte ni Renault, ni Home Assistant, ni un iPhone. Les objectifs servent aux alertes. Aucun seuil ne limite physiquement la charge.

## Rejouer une préalerte

Depuis la racine du dépôt, avec Python 3.12 et sa bibliothèque standard, exécuter le code suivant.

```python
import json
from datetime import UTC, datetime, timedelta

from src.candidate.ev_charging.detection import Reading
from src.candidate.ev_charging.supervision import Context, simulate_trip_action, supervise

t = datetime(2033, 5, 6, 9, tzinfo=UTC)
minute = timedelta(minutes=1)
rows = [
    Reading(t + i*5*minute, t + (i*5+1)*minute, 75+i, "plugged", "charge_in_progress")
    for i in range(3)
]
now = t + 11*minute
ctx = Context(location="home", location_at=now, trip_action_supported=True)
result = supervise(rows, at=now, vehicle="demo", context=ctx)
assert result.soc == 77 and result.estimated_at == t + 25*minute
print(result.preview.payload())
memory = json.loads(json.dumps(result.memory))
repeat = supervise(rows, at=now, vehicle="demo", context=ctx, memory=memory)
assert repeat.preview is None
trip = simulate_trip_action(result, result.preview.action, at=now, vehicle="demo", context=ctx)
assert trip.mode == "long_distance"
```

À chaque évaluation de `supervise`, fournir les `Reading` d'un seul véhicule, depuis au moins le début de la session et, si possible, l'état précédent. Conserver aussi la fenêtre depuis l'activation d'un mode ponctuel. Distinguer heure source et heure de réception. Toutes les dates portent un fuseau et les comparaisons se font en UTC. Les nombres sont des entiers ou des `Decimal`.

Appeler le moteur à chaque observation et périodiquement, même en cas de silence des capteurs. Conserver en privé la dernière `Decision.memory` par véhicule et la restituer au prochain appel, y compris après redémarrage. Cette mémoire sérialisable ne contient pas les relevés. L'appelant conserve séparément la fenêtre, les réglages et le plan actif. Utiliser un alias technique sans identifiant personnel. Une autre voiture ou une horloge qui recule provoque une erreur.

## Décisions et hypothèses à calibrer

Le résultat expose le mode effectif, la cible, l'état issu de `replay`, le pourcentage fiable éventuel, la prévision, les anomalies, le verdict d'une vérification fictive et un éventuel aperçu de notification. Une valeur absente reste inconnue.

| Mode demandé dans `Context.mode` | Comportement par défaut |
| --- | --- |
| `daily` | Préalerte à 77 %, objectif à 80 %. |
| `long_distance` | Sélection explicite horodatée par `selected_at`. Objectif 100 %. Retour quotidien à l'heure de départ ou après débranchement à la suite d'une charge observée. La fin de charge avec câble en place conserve le mode. |
| `vacation` | Objectif 50 %, signalement à 45 % ou moins. Aucun maintien actif. |
| `manual` | Objectif indépendant de 80 % par défaut. Utiliser `Settings(manual=95)` pour viser 95 % sans modifier le mode quotidien. Alertes maintenues et aucune action proposée. |

Les seuils sont réglables dans `Settings`. L'écart entre préalerte et objectif quotidien s'applique aux autres cibles, avec un minimum de 1 % pour la préalerte. La cible manuelle accepte les entiers de 1 à 100. Le signalement du niveau bas retient la gravité maximale à 30, 15 et 10 % inclus. Chaque palier se réarme indépendamment dès que la batterie dépasse son seuil de plus d'un point. Une remontée de 9 à 25 % réarme donc les alertes critique et faible, sans émettre d'alerte pendant la remontée.

- Le rappel de branchement exige un domicile confirmé depuis 15 minutes, une localisation de moins de 10 minutes, un niveau au plus égal au seuil conseillé et un câble explicitement débranché, sans indication contraire récente. Le contexte `manual_intervention=True` neutralise ce rappel, l'alerte d'interruption et l'action exceptionnelle.
- Le risque hivernal exige une température extérieure négative de moins de 30 minutes et un niveau inférieur au seuil conseillé. Un stationnement de moins de 30 minutes ajoute un rappel après roulage.
- L'heure `estimated_at` est une **estimation** linéaire en UTC, calculée depuis l'heure source sur 3 à 6 observations continues pendant au moins 8 minutes. La progression doit être positive sur les trois derniers relevés et cohérente avec la limite physique. Un intervalle supérieur à 7 minutes, une pause ou un plateau peuvent suspendre le calcul. Aucune extrapolation au-delà de 24 heures ni utilisation du compteur de charge complète. Une alerte signale un objectif incertain dans les 60 minutes précédant `departure`, y compris si le niveau manque.
- Les anomalies de `replay` bloquent les alertes de niveau et la prévision lors du rejet. Elles incluent un saut impossible même frais et un 100 % isolé sans confirmation. Le plafond de simulation par défaut de 120 points par heure est un filtre large. Régler `max_points_per_hour` selon les capacités validées du point de charge. Une valeur plausible mais fausse peut encore passer.
- Les données âgées de 10 minutes sont obsolètes. Après 30 minutes, le moteur signale une perte prolongée de mesures. Un véhicule débranché peut dormir. Dans ce cas, seule une preuve séparée de perte de contact via `last_contact` déclenche cet avertissement. L'absence de mesure ne suffit pas à diagnostiquer une panne serveur.

## Aperçu iPhone et vérification simulée

`Decision.preview.payload()` fournit un dictionnaire avec titre, message et données d'affichage. Chaque évaluation regroupe les événements dans un seul aperçu. Une condition persistante reste silencieuse après le premier signalement. Un événement identifié par session, objectif, départ ou vérification est mémorisé par type. La temporisation entre deux alertes du même type vaut 60 minutes par défaut. Une gravité supérieure reste indépendante. Une pause stable puis une reprise conservent l'identité de session.

- Après réarmement, un passage sous le seuil pendant la temporisation reste éligible. Si la batterie passe de 9 à 12 puis à 10 % en 35 minutes, le premier relevé encore valide à 10 % ou moins à partir de la minute 60 déclenche un seul rappel. Cela vaut aussi après redémarrage ou si une remontée intermédiaire et la baisse sont reçues ensemble. On écarte les remontées physiquement incohérentes.
- Un objectif atteint pendant une pause est reconnu uniquement si une session est ouverte. Lorsque fin et retrait arrivent ensemble, l'alerte utilise le niveau de la dernière clôture de moins de dix minutes, même si le niveau de stationnement diffère. L'objectif du trajet reste attaché à sa session au moment du retour au mode quotidien.

Passer `notifications_enabled=False` ou un ensemble `muted=frozenset(...)` à `Settings` pour filtrer les aperçus. Les codes disponibles sont les suivants.

| Famille | Codes |
| --- | --- |
| Niveau et contexte | `recommended`, `low`, `critical`, `vacation_low`, `cold`, `home_unplugged`, `departure` |
| Session | `started`, `probable`, `prealert`, `target`, `interrupted` |
| Fiabilité | `anomaly`, `offline`, `start_failed`, `stop_failed` |

L'action « Viser 100 % cette fois » exige une capacité simulée explicite, désactivée par défaut, un domicile récent et une charge quotidienne confirmée. Elle accompagne seulement une préalerte ou un objectif sous 100 %. Elle expire après cinq minutes. `simulate_trip_action` retourne un nouveau contexte local. Aucune compatibilité native Renault n'est affirmée.

`Context(check=Check("start", issued))` ou `Check("stop", issued)` représente une demande fictive. Le verdict passe de `pending` à `observed` si un état explicite attendu, postérieur à la demande, est reçu dans les dix minutes. La vérification parcourt le lot complet de mesures cohérentes. Une fin de charge ultérieure dans le même lot conserve la preuve d'un démarrage observé. Un refus ou un délai dépassé sans confirmation donne `failed`. Ce test vérifie l'état observé, sans établir la cause du changement. L'interruption inattendue exige un arrêt sous la cible avec câble encore branché, hors pause et arrêt volontaire connu.

## Vérification et suite

Exécuter `python -m unittest discover -s tests -p 'test_ev_supervision.py' -v`. Pour le prochain étalonnage, comparer les instants source et réception, l'évolution du pourcentage et la prévision avec les observations indépendantes de la prochaine charge. Conserver les données réelles hors Git. Le raccordement permanent de cette boucle et le transport vers un téléphone restent désactivés. Aucune restauration de configuration n'est nécessaire pour arrêter la simulation.
