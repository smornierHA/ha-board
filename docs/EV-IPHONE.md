# Notifications iPhone 0.6.0

**Complément du 27 décembre 2026.** Le [profil de production avec envoi facultatif](EV-DELIVERY.md) remplace les indications de construction, d’empreinte et de transport ci-dessous pour la variante explicitement choisie. Les profils antérieurs décrits ici conservent leurs limites.

Candidat du 27 décembre 2026 à valider en environnement isolé. Le paquet commun construit avec `--maison` inclut [le moteur de propositions](../src/candidate/ev_charging/alerts.py) et le [raccordement Maison](../src/candidate/ev_collector/maison.py). Le paquet passif n’embarque pas ces deux fichiers. Aucun de ces profils n’envoie de notification ni de commande au véhicule. Aucun réglage de la fiche ne peut activer un transport réel.

## Paramétrer depuis Maison

Dans les réglages, un administrateur choisit le ou les destinataires, le créneau de réception, le capteur extérieur et les alertes individuelles. Par défaut, la préparation est désactivée, sans destinataire. Une fois la préparation activée, chaque cycle crée uniquement des propositions locales. Les clients en lecture ne voient ni le profil de notification, ni les destinataires, ni le contenu ou les boutons de la file.

- Destinations disponibles parmi les actions `mobile_app_…` du domaine `notify` enregistrées dans HA, dans la limite de douze destinations distinctes. Un nom enregistré ne prouve ni le type de téléphone ni la livraison.
- Une plage commune aux destinataires utilise le fuseau de Home Assistant. Le début est inclus et la fin exclue. Deux heures identiques autorisent toute la journée. Une plage allant de 22 h à 7 h traverse minuit. Les événements survenus hors plage, pendant une désactivation ou dans une catégorie désactivée ne sont pas rediffusés ensuite. La plage vaut aussi pour les alertes critiques.
- Le mode privé remplace les détails du message par une invitation générique à consulter Maison. Le passage au mode privé efface les anciens aperçus détaillés. Retirer un destinataire supprime ses aperçus de la file. Le bouton facultatif mentionne la cible de 100 % et demande une authentification. Retirer le type de dérogation pour masquer aussi ce bouton.

| Types | Déclenchement et garde |
|---|---|
| `recommended`, `low`, `critical` | Seuils inclusifs à 30, 15 et 10 % par défaut. Priorité au niveau le plus grave, réarmement avec hystérésis, rappel après 60 minutes uniquement si la condition est encore vérifiée. |
| `started` | Charge observée sur la session active, câble et charge confirmés. Un premier relevé en cours de charge ne garantit pas l’heure de démarrage. |
| `prealert`, `target` | Par défaut 77 et 80 %, ou 97 et 100 % pour la dérogation. L’arrivée directe à la cible évite une préalerte tardive. Une pause peut confirmer l’atteinte de la cible. |
| `override` | Proposition temporaire réservée au domicile confirmé, en mode quotidien, sur charge active et cohérente. Acceptation valable pour cette session seulement, sans modification de l’objectif quotidien. |
| `interrupted` | Arrêt sous la cible avec câble branché, état « hors charge » confirmé et niveau final disponible, hors mode manuel. Une attente programmée reste distincte. |
| `finished`, `unplugged` | Fin confirmée après consolidation du registre, puis retrait physique du câble. Si l’arrêt a été signalé comme interruption, le retrait ne crée pas de seconde fin. Un ajustement manuel ne produit aucun événement de fin. |
| `cold` | Protection hivernale active, niveau inférieur au seuil conseillé et température extérieure négative. Le raccordement vérifie que le capteur, de classe température en °C, n’est pas restauré et date de moins de dix minutes. |
| `offline` | Une fois par session au bout de dix minutes sans mesure exploitable pendant une charge précédemment observée. Le sommeil d’un véhicule stationné et débranché ne déclenche rien. |

## Registre privé et actions

Le serveur appelle `alert_tick` à partir des états locaux, y compris sans navigateur ouvert. Il conserve dans la table additive `ev_alerts` du SQLite privé une ligne par véhicule. La transaction sérialise la décision, les vingt dernières propositions individuelles et la mémoire des alertes. Le moteur conserve jusqu’à 256 identités par type. La combinaison véhicule, session, objectif et type distingue une nouvelle charge rapprochée ou un changement de cible du rejeu de la même observation. Les alertes physiques de début, d’arrêt et de retrait utilisent la session sans dépendre de l’objectif. La temporisation des alertes de niveau bas reste indépendante.

La dérogation n’est proposée qu’en accompagnement de la préalerte ou de l’objectif quotidien. Son identifiant aléatoire local expire après cinq minutes. Un changement de session, de destinataires, d’objectif ou de conditions invalide l’offre. Une réponse valide consomme l’offre une fois sous verrou. Le serveur vérifie le droit d’administration et la session avant acceptation. La cible devient indicative à 100 % jusqu’au retrait du câble ou au changement de session ou de mode. La vérification d’une réponse utilise uniquement le point d’entrée administrateur de Maison. Il n’existe aucun écouteur de réponses iOS en production.

## Recette isolée

```sh
python3 -m unittest discover -s tests -p 'test_ev_notifications.py' -v
```

Le [banc de test](../tests/test_ev_notifications.py) raccorde une base temporaire au collecteur et injecte un destinataire factice via `test_sink(domain, service, payload)`. Le rappel reçoit seulement les nouvelles propositions après validation SQLite. Un résultat incertain ne provoque aucun second envoi automatique. Les champs préparés sont `title`, `message` et `data` avec un identifiant de groupe opaque et, le cas échéant, `actions`. Aucun retour, ouverture ou affichage sur appareil physique n’a été testé. Avant un éventuel raccordement réel, vérifier l’autorisation des destinataires, le compte associé à chaque réponse, la confidentialité sur écran verrouillé, les permissions et la livraison sur une seule cible de test autorisée. Ne jamais rejouer la file d’aperçus.

## Simulation unitaire antérieure

Le [module de simulation](../src/candidate/ev_charging/iphone_preview.py) ci-dessous reste en dehors des paquets. Ses jetons, ses exemples en mémoire et son transport fictif sont indépendants du registre persistant du candidat.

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

## Transport expérimental du laboratoire

Le [module mobile](../src/candidate/ev_collector/mobile.py) est exclu des paquets passif et Maison ordinaires. Seule la construction de laboratoire dédiée avec `maison=True, mobile_lab=True` l’inclut. **Ne pas installer cette variante sur une instance connectée.** Son adaptateur sait appeler une action réelle si une telle action est disponible. La recette utilise exclusivement des doubles locaux, sans téléphone ni accès réseau. Une bascule dans les préférences d’une édition standard ne peut pas ajouter ce module.

- Le paramètre `batch` reçoit les seules propositions créées par la transaction courante. Une action par destinataire au maximum, douze destinataires au plus. Le domaine doit être `notify`, le nom doit appartenir à `mobile_app_…` et le registre local doit encore le connaître. Toute autre destination, action personnalisée ou donnée étrangère au format attendu est refusée.
- Les appels sont parallèles avec une limite de cinq secondes, sans nouvelle tentative. `accepted` indique combien de traitements HA se sont terminés sans erreur. `failed` inclut les refus, erreurs et délais dépassés. Une expiration peut suivre une transmission réussie. Aucun de ces compteurs ne prouve la réception sur le téléphone.
- L’écoute de `mobile_app_notification_action` utilise le compte du contexte HA. Une identité incluse dans les données de l’événement ne confère aucun droit. Seul un compte administrateur actif hors compte système peut proposer l’action courante. Revalidation après résolution du compte puis contrôle transactionnel du véhicule, de l’offre, des cinq minutes et de la session par Maison. Le déchargement libère l’écoute et neutralise les réponses en cours.
- Le contexte HA permet d’identifier un compte et ne garantit pas la provenance d’un appareil précis. Pour tout futur essai autorisé sur appareil, rapprocher préalablement comptes et destinataires, puis vérifier le contexte de réponse réellement fourni par iOS. Une réponse dépourvue de contexte identifié est ignorée.

Exécuter `python3 -m unittest discover -s tests -p 'test_ev_mobile.py' -v` pour la [recette avec de faux services](../tests/test_ev_mobile.py). Aucun déploiement, essai de transport réel ou accusé de réception iPhone ne résulte de ces tests.
