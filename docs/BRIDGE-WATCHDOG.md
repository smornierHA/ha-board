# Reprise surveillée du pont Tydom2MQTT

Ce modèle complète une installation qui possède déjà une sonde MQTT, un compteur plafonné à trois, une minuterie restaurée de vingt minutes, une notification persistante et une règle de réarmement après trente minutes de communication continue. Il cible uniquement le processus de pont. Il n’agit sur aucun équipement et ne remplace ni le courtier ni le superviseur.

## Pourquoi distinguer les deux lectures

Un client MQTT peut rester connecté après la perte du lecteur Tydom. Une valeur conservée par MQTT ou un processus démarré ne prouve donc pas que le pont fonctionne. Après épuisement des reprises rapides, un second lecteur qui interroge directement la passerelle signale quand une relance du pont redevient utile. Son horodatage doit provenir d’un échange réussi. Ne pas utiliser l’heure de démarrage d’un capteur ni la réception d’un message conservé.

| Situation | Comportement |
|---|---|
| Application arrêtée, état inconnu ou démarrage depuis moins de cinq minutes | Aucune action |
| Communication hors service depuis moins de deux minutes ou minuterie en cours | Aucune action |
| Moins de trois essais et perte confirmée | Armer la minuterie puis compter et redémarrer uniquement le pont |
| Trois essais, lecture secondaire en erreur, manquante ou ancienne | Attendre et informer à la fin de la temporisation |
| Trois essais, lecture secondaire réussie depuis moins de six minutes, postérieure à la panne et au dernier démarrage | Relancer le pont et imposer au moins deux heures entre deux reprises de secours |
| Trente minutes de télémétrie continue | La règle séparée remet le compteur à zéro et annule le délai |

La télémétrie peut déjà comporter une expiration avant les deux minutes de confirmation. Le contrôle périodique couvre un événement manqué ou un rechargement. Un arrêt manuel reste prioritaire. Si le réseau ou la passerelle restent hors service, le modèle ne force aucune coupure électrique. Une réponse de diagnostic signale la disponibilité du lecteur, sans prouver celle du pont ou le mouvement d’un volet.

## Préparation et contrôle

Conserver le relevé privé de la règle en place, sa révision et les choix de l’utilisateur hors Git. Le générateur lit un fichier JSON privé. Il refuse un profil dont les cibles ou la structure initiale diffèrent du modèle attendu.

- `config` contient l’automatisation native actuelle avec son identifiant.
- `app` désigne le module ciblé. `running` et `link` sont ses deux capteurs binaires.
- `attempts` et `cooldown` sont les identifiants du compteur et de la minuterie.
- `collector` passe à `ok` lors d'une lecture indépendante. `observed_at` est le capteur horodaté issu de cette lecture.

```sh
python3 -m unittest discover -s tests -p test_bridge_watchdog.py -v
python3 scripts/bridge_watchdog.py PROFIL_PRIVE.json
```

Comparer le résultat hors ligne. Tester dans Home Assistant les conditions sur des exemples de lecture récente, expirée, absente et future. Remplacer la règle existante par son API native uniquement si sa révision est inchangée. Relire la règle, ses deux voisines et leurs états. Ne pas lancer les actions pour valider la logique. Observer les traces naturelles et la fraîcheur des données du pont.

Pour revenir en arrière, contrôler les éventuelles éditions concurrentes et réappliquer le relevé initial au même identifiant. Conserver les temporisations en cours. Aucun nouveau helper ni deuxième règle de reprise à supprimer.

## Vérification du 17 décembre 2026

Sept tests locaux sur données fictives et quatre évaluations temporelles ont réussi. L’automatisation actualisée a été relue à l’identique, avec les deux règles voisines inchangées. Ce contrôle de configuration est indépendant de la remise en ligne du boîtier. La distribution de cartes reste inchangée.
