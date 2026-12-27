# Aperçus iPhone 0.6.0

Préparation hors production du 27 décembre 2026. Le [module de simulation](../src/candidate/ev_charging/iphone_preview.py) reste en dehors des paquets passif 0.4.0 et Maison 0.5.0. Il ne contient aucun destinataire, appel à un service, abonnement à un événement ou transport. Il ne sollicite ni la voiture ni le téléphone. Aucune installation ni désinstallation n’est nécessaire.

## Parcours simulé

Depuis la racine du dépôt, exécuter cet exemple Python avec des données fictives.

```python
import json
from datetime import UTC, datetime, timedelta

from src.candidate.ev_charging.detection import Reading
from src.candidate.ev_charging.iphone_preview import Access, iphone_tick
from src.candidate.ev_charging.supervision import Context

now = datetime(2034, 8, 1, 10, tzinfo=UTC)
earlier = now - timedelta(minutes=5)
rows = [Reading(earlier, earlier, 76, "plugged", "charge_in_progress"),
        Reading(now, now, 77, "plugged", "charge_in_progress")]
context = Context(location="home", location_at=now, trip_action_supported=True)
access = Access(enabled=True, unlocked=True, can_plan=True)
first = iphone_tick(rows, at=now, slot=1, context=context, access=access)
assert first.codes == ("prealert",)
print(first.payload)
button = first.payload["data"]["actions"][0]["action"]
restored = json.loads(json.dumps(first.memory))
result = iphone_tick(rows, at=now + timedelta(minutes=1), slot=1,
                     context=context, access=access, memory=restored, response=button)
assert result.payload is None and result.reply == "simulated"
assert result.new_plan.mode == "long_distance" and context.mode == "daily"
```

La sortie regroupe les événements d’une même évaluation dans un aperçu avec titre, message et données d’affichage. La liste `codes` sert au test interne. Le libellé et les champs d’action illustrent une proposition de rendu, sans vérification sur téléphone. Le bouton « Viser 100 % cette fois » retourne uniquement une proposition de plan local. Il ne lance pas la charge et ne règle aucune consigne physique.

## Conditions et reprise

- L’aperçu est désactivé par défaut. Un écran simulé verrouillé masque le niveau, la localisation et le détail des alertes. Le bouton exige un écran déverrouillé et un droit simulé de modification. Les permissions fournies par le banc de test ne constituent aucune authentification d’un appareil réel.
- Le moteur [de supervision](EV-SUPERVISION.md) applique les seuils, l’hystérésis, le délai de rappel et les exclusions. Un événement masqué ou survenu pendant une désactivation ne ressort pas au prochain appel. Une hausse de gravité garde sa propre priorité. Le sommeil d’un véhicule débranché ne suffit pas à conclure à une coupure de service.
- Seules une préalerte et une atteinte d’objectif quotidien peuvent proposer une cible ponctuelle de 100 %. Il faut un domicile confirmé récemment, un câble explicitement branché et une recharge active cohérente. Toute intervention manuelle ou vérification de commande en cours bloque la proposition. Une recharge publique, probable ou d’origine inconnue n’y donne jamais accès.
- À chaque évaluation, fournir les observations du même véhicule depuis le début de la session et les réglages actuels. Au clic, vérifier de nouveau la capacité déclarée, les droits, la cible, la fraîcheur des données et la session. Le bouton expire à cinq minutes. Un nouvel aperçu remplace le précédent. Un changement de session ou une perte de permission annule le bouton.
- Sérialiser les évaluations par emplacement anonyme `slot`. Conserver hors Git la mémoire JSON retournée et, si acceptée dans la simulation, la proposition de plan dans une même transaction. Les tests simulent cette continuité, y compris au redémarrage. Le module n’écrit pas de fichier. Il n’assure pas la déduplication entre deux exécutants auxquels la même ancienne mémoire serait fournie en parallèle.
- Une réponse `refused` ne change aucun objectif. Après une réponse `simulated`, la nouvelle mémoire retire la proposition. La valeur de bouton est une référence de simulation et ne doit jamais être employée comme justificatif d’autorisation.

## Recette et suite

```sh
python3 -m unittest discover -s tests -p 'test_ev_iphone.py' -v
python3 -m unittest discover -s tests -p 'test_ev_supervision.py' -v
```

Les [tests de l’aperçu](../tests/test_ev_iphone.py) couvrent notamment le rejet des répétitions, la perte d’autorisation, la séparation entre deux véhicules, les données périmées, la recharge extérieure et l’absence du module dans les deux paquets. Un essai réel nécessitera une autorisation distincte, une vérification des droits côté serveur et une recette privée du rendu, des actions et de la confidentialité sur appareil. Aucun envoi réel n’est prévu par ce module.
