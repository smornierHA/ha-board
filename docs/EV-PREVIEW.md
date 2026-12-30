# Maison · Maquette véhicule 0.3.1

Prototype autonome du 27 décembre 2026 pour revue ergonomique. Aucune connexion externe, écriture HA, commande véhicule ou notification. La [supervision Python 0.3.1](EV-SUPERVISION.md) et le [registre 0.1.5](EV-HISTORY.md) sont indépendants. Cette maquette emploie son propre modèle de démonstration en JavaScript. Les données, le visuel générique et les tarifs de l’exemple public sont fictifs.

## Construire et essayer

Depuis la racine du dépôt, choisir un nom de sortie libre. Python 3.12 suffit pour produire la page.

```sh
python3 scripts/build_ev_preview.py ../ev-maison-demo.html
python3 -m unittest discover -s tests -p 'test_ev_*.py' -v
```

Ouvrir le fichier HTML dans un navigateur. Les interactions ne durent que pendant l’ouverture de la page. Pour réinitialiser, utiliser **Simulation** puis **Réinitialiser la démo**, ou actualiser la page. Le générateur accepte en option une image WebP locale avec `--picture` et un JSON de paramètres avec `--settings`. Les clés disponibles sont celles de `DEMO` dans [le générateur](../scripts/build_ev_preview.py). Le rendement est saisi en pourcentage dans la maquette et en fraction dans le moteur. Tout fichier personnalisé doit rester hors Git, hors des ressources HA et hors serveur web. Le générateur refuse de l’écrire dans le dépôt. La sortie inclut l’image et les hypothèses en clair.

## Révision 0.3.1

Le bandeau présente le coût connu de la session, le complément estimé et les dépenses du mois sur les recharges retenues. Ouvrir le complément pour simuler deux niveaux entiers libres entre 0 et 100 %. Cette projection au prix domestique ne modifie aucun tarif et ne vaut pas justificatif pour une charge extérieure. La fiche de session offre trois boutons de lieu. Le mode manuel possède sa propre cible. Tester 95 %, revenir au quotidien et vérifier que la valeur initiale de 80 % est conservée.

## Parcours de validation

| Parcours | Résultat attendu |
|---|---|
| Maison puis vignette du véhicule | Niveau, autonomie estimée, câble, mode, heure et état disponibles. Retour à l’aperçu. |
| Objectif, modes et réglages | La cible et la préalerte évoluent ensemble. Les seuils incompatibles sont refusés. Le mode manuel conserve les alertes. |
| Recharge, avancer, pause, reprise puis retrait | Progression sans remise à zéro. Le retrait clôt une session fictive. Un second intervalle qui se recoupe est refusé. |
| Simulation, préalerte puis cloche | Aperçu iPhone avec cible exceptionnelle pendant une charge domestique simulée. Retour quotidien au retrait. |
| Borne publique, données anciennes, pic et échecs | Prix domestique écarté à l’extérieur. Prévision et estimation de session suspendues si le relevé est douteux. |
| Confort, départ, froid et absence | Réglage de température, heure et préconditionnement de démonstration. Tester la réserve basse et l’alerte de départ. |
| Statistiques et coûts | Choisir semaine, mois ou année, lieu, euros ou kWh. Explorer une barre ou comparer à la période précédente. Les jours disponibles de chaque période sont affichés. |
| Historique | Ouvrir, compléter, exclure, réintégrer ou rétablir la révision précédente. Les totaux suivent les sessions retenues. |
| Tarifs et rendement | Modifier le prix TTC par date, la capacité et le rendement. Les hypothèses des sessions passées restent figées. |

## Lecture des chiffres

Les 18 scénarios ne représentent aucune observation de conduite. « Compteur » et « Justificatif » simulent des sources mesurées ou déclarées. Une donnée absente s’affiche par un tiret. Les valeurs d’autonomie, de kilométrage et d’évolution sont illustratives. L’heure de cible de la maquette utilise une pente fictive constante. La supervision Python exige une série de relevés cohérents avant toute estimation.

Les statistiques sont rattachées à la date de fin dans le calendrier fictif. Le graphique distingue énergie au compteur et estimée, ou montant sur justificatif et montant calculé. Le total connu peut être partiel. Le coût aux 100 km est le rapport entre les dépenses et la distance simulée sur toute la période. Il est masqué après filtrage par lieu, ou s’il manque un coût ou une partie de session. Le moteur utilise des montants décimaux et des instants avec fuseau pour les vrais imports.

## Validation et retrait

Les tests de construction, de modèle et de navigateur sont découverts par la CI actuelle via [test_ev_preview.py](../tests/test_ev_preview.py). Utiliser Node avec WebSocket et Chrome ou Chromium, éventuellement via `CHROME_BIN`. Un test marqué ignoré faute de navigateur ne constitue aucune preuve visuelle. Vérifier également l’usage tactile sur téléphone réel avant de retenir une interface définitive.

Fermer ou retirer le fichier de démonstration suffit. La maquette ne figure ni dans le bundle HACS ni dans les ressources du tableau de bord. Toute intégration future devra reprendre les données du moteur et les capacités vérifiées, conserver les sources des observations et isoler l’état par véhicule. La validation visuelle ne vaut pas autorisation de déploiement.

La [composition Maison 0.5.0](EV-MAISON.md) réutilise la même vue et le même simulateur. Le scénario **Lieu à confirmer** montre le traitement d’une recharge de provenance inconnue.
