# Collecte passive Maison EV 0.4.0

Préparation du 27 décembre 2026 pour Home Assistant. Le composant local fonctionne avec les cinq capteurs d’un véhicule de l’intégration Renault déjà configurée. Il n’interroge ni le véhicule ni les serveurs Renault. Il n’envoie ni commande ni notification. Il ne modifie aucun réglage global d’énergie. Le paquet passif n’inclut aucune interface de modification Maison.

## Paquet autonome et validation

Depuis la racine du dépôt à la révision retenue, avec Python 3.12 et un nom de sortie libre, lancer les commandes suivantes.

```sh
python3 -m unittest discover -s tests -p 'test_ev_collector*.py' -v
python3 scripts/build_ev_collector.py ../maison-ev-passif.zip
```

Le constructeur vérifie le contenu et affiche le SHA-256 du ZIP. Il refuse un fichier existant et toute sortie dans le dépôt. Il assemble uniquement les modules déclarés, les traductions et les sources du moteur dans `custom_components/ev_collector/`. La version du manifeste est celle de cette intégration. Le moteur, le paquet HACS et les cartes ont leurs propres versions. Le paramètre facultatif `--maison` construit une édition 0.5.0 distincte avec une API destinée à l’administration locale. L’installation de l’édition passive ne vaut pas accord pour installer cette autre édition.

Les tests isolés [test_ev_collector.py](../tests/test_ev_collector.py) exécutent le registre SQLite sur disque et des événements synthétiques. Ils couvrent notamment une clôture reçue avant le dernier pourcentage, la reprise après huit secondes avec arrivée du niveau à neuf secondes, le rejeu avec chevauchement, une source indisponible, les états restaurés par HA, les pannes de stockage, la concurrence et les contrôles d’assemblage. Les doublures de Recorder ne constituent pas une recette sur l’installation cible.

## Procédure d’installation sur autorisation

1. Confirmer la version Core, la présence de l’intégration Renault, les cinq capteurs activés, leurs unités et l’accès à Recorder. Vérifier la rétention et les exclusions. Confirmer l’espace libre, le droit d’écriture dans la configuration et l’absence de conflit sur `custom_components/ev_collector`. En présence d’une version antérieure, relever sa version et conserver une copie privée pour le retour arrière.
2. Effectuer une sauvegarde HA vérifiée, confirmer qu’elle couvre les éléments concernés et que la clé de restauration est accessible. Pour une base déjà créée, conserver à part une copie cohérente hors du serveur web via la fonction de sauvegarde SQLite. Vérifier `PRAGMA integrity_check` sur copie. Ne copier à chaud aucun fichier SQLite isolé.
3. Vérifier la révision, le SHA-256 et la liste des fichiers du paquet passif. Extraire en zone temporaire privée, puis déposer seulement le dossier `ev_collector` dans le répertoire `custom_components` de la configuration. Contrôler la configuration avant le redémarrage planifié de Core.
4. Dans **Paramètres → Appareils et services → Ajouter une intégration**, sélectionner **Maison EV**, puis le capteur natif de niveau de batterie. Le composant exige les cinq capteurs actifs du même appareil et de la même entrée. Il conserve l’identifiant interne du registre de batterie. Une seconde configuration de ce même capteur est rejetée. Après renommage de capteur, recharger l’entrée pour actualiser les correspondances.
5. Renseigner la capacité utile, le rendement provisoire en pourcentage, l’objectif indicatif et la puissance AC maximale compatible. Saisir ensemble le prix TTC local et sa date d’effet, ou laisser ces deux champs libres. Le rendement initial de 75 % reste une hypothèse tant qu’aucun compteur dédié ne permet de vérifier les kWh à la prise. La puissance saisie sert à rejeter les hausses incohérentes, elle ne mesure aucun courant.
6. Contrôler le chargement de l’entrée, le capteur de diagnostic et le répertoire privé. Dans les diagnostics, vérifier que les compteurs d’erreur et de perte sont nuls. Recharger l’entrée une fois véhicule au repos, puis confirmer l’absence de doublon et la reprise de l’écoute. Ne forcer aucune mise à jour des capteurs.
7. À la prochaine recharge naturelle, comparer début, niveaux, fin et retrait avec les événements observés. Contrôler la présence d’une seule session et ses bornes. Signaler toute partie manquante. Sans preuve du domicile, le lieu et le coût restent inconnus. La vérification du lieu, un justificatif ou une mesure du compteur peuvent compléter ultérieurement le [registre](EV-HISTORY.md).

## Fonctionnement et limites

- Le composant s’abonne aux changements des cinq capteurs avant la première lecture locale. Les clés natives sont `battery_level`, `battery_last_activity`, `plug_state`, `charge_state` et `charging_remaining_time`. La durée n’est retenue qu’en minutes. Les substitutions de démarrage marquées `restored` ne deviennent jamais des mesures. Une source ou un niveau manquant suspend la projection. Une donnée invalide est remplacée par une indisponibilité, jamais par zéro.
- Chaque entrée possède sa propre file et son propre verrou. Le gestionnaire d’événement ne fait aucune entrée-sortie SQLite. Un travailleur exécute les imports hors de la boucle HA. La minuterie de 30 secondes contrôle les écritures à réessayer, les fins en attente, le changement de jour local et l’ancienneté. Une mesure de dix minutes ou plus est obsolète. La minuterie ne demande aucune actualisation à la voiture.
- La première activation prend l’état courant. Après redémarrage, la base restaure les événements reçus. Si Recorder est chargé, une lecture ciblée de son historique reprend deux minutes avant la dernière écriture réussie, avec une limite de 48 heures et un délai d’attente de 15 secondes. La lecture écarte les données de substitution et ne conserve aucun attribut HA. Si Recorder omet le drapeau de restauration, les clés des substitutions observées en direct permettent de les reconnaître pendant la fenêtre de reprise. Chaque clé contient le champ logique et son instant de réception dans la base du véhicule. En cas d’échec, l’écoute directe continue. Une coupure de HA, un capteur exclu, une purge ou une absence de transmission Renault ne peuvent être reconstitués à partir d’informations inexistantes.
- Une écriture échouée conserve le lot en mémoire pour réessai. La file accepte 2 048 changements. Tout dépassement est signalé, déclenche une tentative de reprise et peut laisser un manque si Recorder ne contient pas les événements. L’arrêt détache les producteurs et attend l’écriture en cours. Les révisions déjà enregistrées ne sont pas supprimées.
- Le diagnostic expose des états opérationnels et des compteurs. `listening` signifie écoute active, `consolidating` indique une fin en cours de consolidation, `source_missing` signifie absence de données, `stale` ancienneté excessive, `conflict` incohérence des données, `review` perte ou conflit à vérifier et `error` erreur locale. Les diagnostics distinguent une reprise initiale, rejouée, limitée, désactivée ou en échec. La réussite d’une requête Recorder ne prouve pas l’exhaustivité des données.
- Les fichiers `ev_collector/<entrée>.sqlite3` sont créés sous le répertoire de configuration, hors de `www`. Les données restent en clair sur ce stockage local. Réserver les droits au service HA, protéger les sauvegardes et conserver ces fichiers hors Git. La version candidate rejoue les observations à chaque import et ne purge pas l’historique. Surveiller la croissance, la durée de traitement et la capacité disponible avant usage durable.

## Retrait et restauration

Désactiver l’entrée sans la supprimer, vérifier l’arrêt de la collecte et conserver la base privée. Une réactivation de la même entrée retrouve sa base. Une entrée recréée possède une autre identité. Pour revenir à une version précédente, arrêter le composant, rétablir uniquement son répertoire sauvegardé, vérifier la configuration et redémarrer Core. Pour un retrait complet, retirer l’entrée via l’interface avant d’enlever le répertoire du composant. Le retrait du code n’efface pas les données. Ne restaurer une base antérieure qu’après comparaison des événements les plus récents et conservation d’une copie de la base actuelle.

## Références techniques

- [Entrées de configuration HA](https://developers.home-assistant.io/docs/config_entries_index/) et [écoute des événements](https://developers.home-assistant.io/docs/integration_listen_events/).
- [Clés des capteurs Renault](https://github.com/home-assistant/core/blob/2026.12.3/homeassistant/components/renault/sensor.py) et [construction des identités](https://github.com/home-assistant/core/blob/2026.12.3/homeassistant/components/renault/entity.py).
- [Lecture de l’historique Recorder](https://github.com/home-assistant/core/blob/2026.12.3/homeassistant/components/recorder/history/__init__.py). Cette dépendance de Core est isolée dans le composant. Recontrôler sa signature et les données renvoyées lors d’une mise à jour de Core.
