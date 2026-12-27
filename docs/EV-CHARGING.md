# Suivi des recharges · moteur 0.3.1

Ce candidat travaille sur des données locales. Il fonctionne sans navigateur, sans connexion à une voiture et sans installation dans Home Assistant. Il ne contient aucun appel réseau, envoi de notification ou service de pilotage. La distribution HACS ne change pas.

Le [registre SQLite et son adaptateur](EV-HISTORY.md) complètent la relecture en mémoire. La [supervision simulée](EV-SUPERVISION.md) partage les contrôles du moteur.

## Essai reproductible

Depuis la racine du dépôt, avec Python 3.12 et les données de fuseaux IANA du système, exécuter les deux commandes suivantes.

```sh
python3 -m src.candidate.ev_charging < examples/ev-session.json
python3 -m unittest discover -s tests -p 'test_ev_*.py' -v
```

La voiture fictive se branche, charge de 42 à 44 % et termine encore branchée. Les 40 kWh utiles donnent 0,8 kWh stocké et 1 kWh prélevé avec un rendement de 80 %. Le coût estimé est de 0,30 €. Le dernier état est `idle`. Le temps restant résiduel est ignoré.

## Données d’entrée

Le [fichier fictif](../examples/ev-session.json) décrit le contrat JSON. Utiliser un fichier par véhicule et un alias local. Conserver les données de production, paramètres privés, réponses et exports hors du dépôt et du répertoire web. Aucune adresse, clé de compte, position ou identité constructeur n’est nécessaire.

| Entrée | Convention |
|---|---|
| `vehicle`, `as_of`, `zone` | Alias, instant d’observation avec décalage UTC et fuseau IANA pour les cumuls. Toutes les dates portent un décalage explicite. |
| `capacity_kwh`, `efficiency`, `target_soc` | Capacité utile, rendement dans ]0, 1] et cible en pourcentage. Les hypothèses sont fournies à chaque calcul. |
| `max_input_kw` | Facultatif. Limite de cohérence pour les hausses de batterie, avec un point de tolérance d’arrondi. Ce plafond ne donne pas une puissance mesurée. |
| `tariffs` | Liste des prix domestiques TTC par kWh en euros, avec date de début incluse. Ajouter les nouveaux prix en conservant les précédents. |
| `readings` | Mesures normalisées d’un véhicule, avec `source` (heure de la batterie), `received` (heure HA), `soc` en % ou null. Valeurs facultatives `plug` et `charge` issues des états détaillés, `remaining` en minutes et `remaining_at` propre à cette durée. |
| `evidence` | Sur une deuxième lecture, associer la clé `start` du résultat à un lieu justifié (`home`, `public`, `unknown`), et éventuellement au compteur dédié `metered_kwh` ou au ticket `receipt_eur`. Fournir les kWh de la session, jamais un index brut. Une clé absente ou répétée est rejetée. |
| `distance_km` | Dictionnaire facultatif de distances validées depuis le début de la semaine, du mois ou de l’année, clés `week`, `month`, `year`. Omettre toute période insuffisamment couverte. |

Les nombres en entrée sont des nombres JSON. Les décimaux de sortie sont sérialisés en chaînes pour préserver la précision. Afficher les euros en arrondissant uniquement les montants finaux. Les données HA doivent être normalisées avant import. Une indisponibilité numérique vaut null. Écarter un état sans date source vérifiable. Ne jamais redater une ancienne valeur avec son heure de réception.

## Règles de détection à valider sur véhicule

1. Rejouer les mesures par heure de réception. Ignorer les mesures futures, déjà dépassées ou retardées de dix minutes ou plus. Regrouper les champs arrivés séparément pour une même date source. À dix minutes sans mesure récente, signaler `stale` et masquer les indications en cours.
2. Privilégier les valeurs détaillées. `unplugged` signale un câble retiré. `charge_ended` ou `not_in_charge` sans retrait signalent `idle`. Seul `charge_in_progress` fait foi pour une charge explicite. Une incohérence donne `conflict`. Aucun passage obligatoire par un état branché.
3. En l’absence d’état explicite, trois mesures espacées chacune de quatre à sept minutes, un pourcentage en hausse sans recul et deux baisses du temps positif donnent `probable`. Une durée sans date propre peut contribuer à cette tendance mais ne s’affiche pas comme durée en cours. Si sa date est fournie, elle doit correspondre à la mesure.
4. Rejeter les hausses incompatibles avec la puissance fournie, y compris si l’heure source est récente. La limite vaut 100 × puissance maximale en kW / capacité utile en kWh, en points par heure, avec un point de tolérance. À défaut, le seuil provisoire de 120 points par heure convient uniquement à cette simulation AC. Contrôler à la fois la dernière mesure crédible et le début de session. Un plein isolé sans continuité reste à confirmer.
5. Conserver une pause courte à niveau stable et sa reprise dans la même session. Isoler les interruptions ambiguës, sauts excessifs, baisses et observations commencées en cours de charge. La partie certaine ou estimée reste consultable avec `partial`. Une fin explicite clôt la session une seule fois. Un simple plateau de pourcentage ne signifie aucunement un débranchement.

Une session complète signifie ici que les transitions nécessaires ont été observées. Les bornes sont les dates des échantillons, avec une incertitude sur la charge entre deux transmissions. Les dates physiques de début et de fin ne sont pas garanties.

## Coûts et historique

- Les valeurs `live.quote` et `live.to_target` distinguent la dépense courante et la projection du complément au prix en vigueur. Cette projection suppose un prix constant. Elle ne réutilise ni le compteur déjà débité ni le ticket. Un objectif atteint ne provoque aucune commande.
- Énergie stockée estimée = capacité utile × hausse du pourcentage / 100. Énergie prélevée estimée = énergie stockée / rendement. Le compteur dédié est prioritaire pour cette dernière, sans seconde majoration.
- Un ticket prévaut sur le calcul. Hors domicile confirmé, le prix domestique ne s’applique jamais. Un tarif absent ou modifié en cours de session donne un coût inconnu à défaut de ticket. La date de fin est exclue de l’intervalle tarifaire.
- Chaque ligne de `history` contient son devis et le tarif effectivement utilisé. Le registre est reconstruit en mémoire. Conserver hors Git le résultat et les hypothèses pour figer un relevé. Modifier une ancienne entrée de prix ou le rendement lors d’un nouveau calcul peut modifier les résultats. Cette commande ne fait aucune écriture dans Recorder. Utiliser le registre pour conserver les sessions. Les doublons identiques sont ignorés et les intervalles ambigus qui se recoupent sont refusés ou signalés pour arbitrage.
- Les cumuls des sessions complètes sont ventilés par lieu et provenance. `meter` qualifie un calcul à partir des kWh mesurés. Seul `receipt` correspond à un prix déclaré payé. Les totaux ne transforment pas les inconnues en zéro. Les sessions partielles sont comptées séparément. La semaine commence le lundi. Le jour local de fin détermine la période.
- Le ratio en euros aux 100 km est calculé uniquement si la distance fournie couvre la même période, que le coût est renseigné et qu’aucune session partielle n’est recensée. Il décrit les achats d’électricité rapportés aux kilomètres, sans corriger le stock de batterie de début ou de fin.

## Recette et retrait

La CI existante découvre les tests Python dans le job de contrats. Les cas synthétiques couvrent les calculs, le changement de prix, les changements d’heure, la séparation des véhicules, les répétitions après reprise, les incompatibilités d’état et le masquage des durées anciennes. La relecture d’une même fenêtre est idempotente. Il faut conserver le début d’une session ouverte pour la reprendre.

À la prochaine charge naturelle, relever séparément les états détaillés, l’heure source et la réception. Vérifier démarrage, attente, fin câble branché puis retrait lorsqu’ils se produisent naturellement. Une variation isolée du niveau ou de l’autonomie ne justifie ni création de session ni alerte. Ne pas commander le véhicule pour ces essais.

Le module ne se lance que sur demande. Pour l’écarter, arrêter de l’invoquer et revenir à la révision précédente du code hors ligne. Les résultats privés restent indépendants. Aucun redémarrage, retour arrière domestique ou changement de tarif n’est requis.

## Exécution continue facultative

La révision 0.3.1 corrige la consolidation de fin de charge, les alertes et la séparation des objectifs. Voir [la collecte passive 0.4.0](EV-COLLECTOR.md) pour le composant HA, sa [recette isolée](EV-HA-ACCEPTANCE.md) et [Maison 0.5.0](EV-MAISON.md) pour la carte et son API locale. Le programme en ligne de commande et le paquet passif restent utilisables sans carte.
