# Recette isolée du collecteur passif 0.4.0

Le [test facultatif](../tests/ev-ha-acceptance.py) s’exécute sous Linux, en dehors de la découverte automatique de la CI. Utiliser uniquement un interpréteur dédié au test. Aucune adresse de serveur, configuration utilisateur ou clé d’accès n’est demandée.

## Environnement de référence du 27 décembre 2026

Python 3.13.5, Home Assistant Core 2026.2.3 et les dépendances de Recorder. Le laboratoire emploie une dérogation locale à la dépendance lru-dict, en version 1.4.1 faute de roue compatible pour 1.3.0. Cette substitution concerne uniquement le laboratoire et ne constitue aucune instruction de mise à jour pour une installation domestique.

Pour recréer ce laboratoire depuis la racine du dépôt, avec uv et Python 3.13.5 disponibles, utiliser un répertoire temporaire dédié. Le téléchargement des dépendances concerne la préparation uniquement.

```sh
lab=$(mktemp -d)
uv venv --python 3.13.5 "$lab/venv"
printf 'lru-dict==1.4.1\n' > "$lab/override.txt"
uv pip install --python "$lab/venv/bin/python" --overrides "$lab/override.txt" \
  homeassistant==2026.2.3 SQLAlchemy==2.0.41 fnv-hash-fast==1.6.0 psutil-home-assistant==0.0.1
"$lab/venv/bin/python" -B tests/ev-ha-acceptance.py
```

## Attendus

Le script construit le ZIP passif, imprime son empreinte et charge l’intégration via le formulaire HA. Deux répertoires de configuration temporaires isolent les parcours. Chaque démarrage utilise un processus neuf. Le réseau IP sortant est bloqué dans le banc Python. Aucun frontend, serveur HTTP ou compte Renault n’est démarré. Les cinq capteurs et leurs dates de réception sont fictifs. L’avertissement HA de détection d’intégrations personnalisées est attendu.

- `start` ouvre une charge de 40 à 42 % et s’arrête pendant la consolidation.
- `finish` redémarre, reçoit 44 % neuf secondes après le signal de fin puis retrouve une seule session à 2 kWh estimés. Le lieu est inconnu, ce qui exclut l’application du tarif domestique.
- `verify` redémarre une nouvelle fois, vérifie les états de substitution, le déchargement, le rechargement, les options et le refus d’une deuxième inscription. Il contrôle la copie et la restauration sur fichiers distincts avec l’API SQLite, puis le retrait de l’entrée en conservant la base.
- `gap` désactive le collecteur seul pendant la fin et le débranchement. Recorder doit restituer l’heure de fin d’origine. Une panne simulée du capteur source puis son retour doivent préserver cette unique session. La source seule doit indiquer `incomplete` avec écoute active et données non disponibles. Le banc réémet les états synthétiques inchangés pour vérifier le rétablissement du diagnostic. Ce mécanisme de test n’est jamais utilisé par le collecteur.

Les quatre mentions `passed` et un code de sortie nul sont nécessaires. La réussite sur ce Core de laboratoire ne qualifie ni une autre version de Core, ni l’intégration Renault en conditions réelles. Un arrêt simultané de HA et de Recorder peut laisser des périodes sans aucune donnée récupérable.

## Revue de compatibilité

La révision Core 2026.12.3 a été vérifiée sur les clés Renault, les identités de registre, les événements, les entrées de configuration, les sélecteurs et la signature de lecture de Recorder. Le chargement sur la cible reste un contrôle distinct. Après activation passive, comparer les diagnostics à l’historique, contrôler l’intégrité de SQLite sur copie cohérente au repos et vérifier que la relecture d’une même fenêtre n’ajoute ni événement identique ni session. Préserver toute observation nouvelle.

## Passage en édition commune et retour au passif · 27 décembre 2026

Utiliser une copie neuve de l’environnement isolé précédent et une archive passive issue de `8d81784`. Les données, utilisateurs et services de ce banc sont fictifs. L’empreinte de l’archive est contrôlée. Les quatre premiers processus couvrent le profil passif de la branche. Les quatre suivants exercent le passage depuis la version antérieure. Le guide de [préparation commune](EV-INSTALLATION.md) décrit les limites de cette vérification.

```sh
python tests/ev-ha-acceptance.py
python tests/ev-ha-acceptance.py --maison ../ev-040-r2.zip
EV_TEST_HOME_ASSISTANT=1 python -m unittest discover -s tests -p test_ev_maison.py
```

| Profil | Étapes exécutées sous Core 2026.2.3 | Critères vérifiés |
|---|---|---|
| Passif candidat 0.5.0 | `start`, `finish`, `verify`, `gap` | Démarrage, consolidation, relecture, reprise et lacune |
| 0.4.0 → commun 0.6.0 → commun 0.6.0 → 0.4.0 | `seed`, `maison`, `resume`, `retreat` | Même entrée, deux sessions, persistance, intégrité, aucune sollicitation du service mobile factice |

Huit étapes réussies. Les 21 tests du fichier Maison avec l’option native ont réussi séparément. Le test du raccordement iPhone utilise un registre de services factice et un bus en mémoire. Deux réponses simultanées à la même proposition ne provoquent qu’une acceptation. Les tests de laboratoire n’attestent ni la livraison iOS ni la compatibilité effective d’un autre Core.
