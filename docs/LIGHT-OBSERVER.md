# Essai comparatif d’éclairage pendant sept jours

L’[automatisation native](../examples/light-observer.yaml) calcule des décisions à blanc et observe les retours existants. Elle fonctionne en file d’attente pour préserver les événements rapprochés. Elle ne contient ni appel de scène, ni ordre à un équipement, ni appel de script. Les sept assistants dédiés et les écritures du journal constituent ses seules sorties. Les entités du dépôt sont fictives.

## Installation sur un nouvel essai

1. Vérifier les profils école, maison et vacances, la source de phase et les lampes effectivement concernées. Confirmer que le calendrier utilisé décrit bien les vacances de l’occupant. Une programmation de vacances activée en permanence ne prouve rien sur le jour courant.
2. Créer une seule fois les [assistants dédiés](../examples/light-observer-helpers.yaml) dans l’interface ou par YAML. Réserver cinq textes de 255 caractères et deux dates avec heure. Initialiser les deux dates une fois dans l’interface au 1er janvier 2000 à minuit. Ne pas imposer de valeur initiale au démarrage. Employer des identifiants neufs à chaque campagne.
3. Dans une nouvelle automatisation, adapter les sources fictives et les identifiants des assistants, y compris les deux entrées de la boucle finale. Conserver des cibles d’écriture statiques et isolées de toute autre automatisation. Contrôler que les sources de lecture ne se retrouvent jamais dans une cible. Adapter les chaînes de profil aux libellés de l’installation.
4. Ajuster `variables.debut` avec un horodatage ISO incluant le décalage local. Positionner le bilan à l’heure de démarrage, après les deux repères solaires de la saison. Le modèle vise 168 heures réelles. En cas de changement d’heure, vérifier la répartition des observations par date civile. La fenêtre inclut son début et exclut sa borne finale. Cette limite est vérifiée à l’entrée et à l’exécution, y compris en lancement manuel.
5. Contrôler la configuration, le premier relevé et son historique. Vérifier que les règles en service conservent leurs états d’activation. Les traces courtes servent au diagnostic. Pour le bilan complet, utiliser l’historique des assistants et le journal avec une rétention supérieure à sept jours.

## Relecture des observations

| Relevé | Interprétation |
|---|---|
| Journal | Un instantané par changement utile avec le profil, la présence à domicile et les états des lampes A et B et des effets G et P. Une scène rappelée ne confirme pas l’allumage de ses membres. |
| Matins | À 7 h 45 pour l’école, puis à 10 h et 10 h 30 pour comparer ancien et nouvel horaire à la maison ou en vacances. Un profil inconnu ne génère aucune décision d’arrêt. |
| Soleil angle et soleil retard | Le passage descendant sous −3° et le coucher décalé de 30 minutes sont enregistrés séparément. Chaque série conserve la première observation de chaque date, sous la forme `AAAAMMJJ=HH:MM:SS`. |
| Bilan solaire | Nombre de dates communes, moyenne des différences signées en secondes (coucher +30 moins passage sous −3°), puis amplitude de chaque série (heure la plus tardive moins heure la plus précoce). La plus petite amplitude indique l’horaire le plus stable sur la semaine. Aucun choix automatique sur une série incomplète. |
| Fin de chaque effet | La première entrée en phase Nuit après 16 h fixe deux dates indépendantes à +2 h. L’état d’une lampe ne conditionne jamais la date de l’autre. Une seconde entrée la même soirée ne les prolonge pas. Un redémarrage ne crée pas de faux départ à partir d’une phase restaurée. |
| Effets | Une marque par échéance traitée, par exemple `G1402-0025` pour l’effet G le 14 février à 0 h 25. La boucle examine les deux échéances en cas de simultanéité. Une reprise ou le contrôle de 4 h rattrape une échéance enregistrée mais manquée. Une phase entièrement perdue durant un arrêt reste une donnée manquante. |

La comparaison solaire mesure la stabilité des heures locales et dépend de la cadence des relevés. Elle ne mesure pas le confort visuel de la pièce. Confronter les écarts aux rappels existants et à l’occupation. Les mesures d’angle et d’horaire sont deux hypothèses distinctes, sans second allumage. Une personne à domicile peut être dans une autre pièce.

## Arrêt et retour arrière

À l’issue des 168 heures, la règle reste visible et ses conditions bloquent toute nouvelle écriture. Elle ne bascule jamais en mode commande. Pour interrompre la mesure, désactiver uniquement l’observateur. Après conservation des résultats, vérifier les consommateurs des assistants avant de retirer l’automatisation et, si nécessaire, ses seuls assistants. Ne pas modifier les programmes historiques.

Les [tests hors ligne](../tests/light_observer_test.py) évaluent les modèles Jinja, des retours rapprochés, la séparation des effets, les reprises et la liste des actions autorisées. Les déclencheurs solaires sont documentés par Home Assistant pour le [coucher](https://www.home-assistant.io/triggers/sun.sunset/) et le [franchissement d’une élévation](https://www.home-assistant.io/triggers/sun.elevation_crossed_threshold/). Voir aussi les [dates persistantes](https://www.home-assistant.io/integrations/input_datetime/).
