# Carte Maison et Garage

Le [profil connecté Garage 0.5.1](EV-GARAGE.md) remplace le grand bloc de la carte précédente. Les essais simulés ci-dessous restent propres au profil historique.

## Maison et véhicule · candidat 0.5.0

**Complément du 27 décembre 2026.** Le [profil de production avec envoi facultatif](EV-DELIVERY.md) remplace les indications de construction, d’empreinte et de transport ci-dessous pour la variante explicitement choisie. Les profils antérieurs décrits ici conservent leurs limites.

Préparation du 27 décembre 2026 sur la [PR #41](https://github.com/smornierHA/ha-board/pull/41). Les versions du lot véhicule sont indépendantes de la distribution HACS. La [collecte passive 0.4.0](EV-COLLECTOR.md) fonctionne indépendamment de la carte. Cet incrément concerne l’édition facultative, sans installation en production.

## Parcours à essayer

1. Sur Maison, vérifier la batterie, le câble, le mode et l’ancienneté. Les trois montants concernent la recharge en cours, le complément vers la cible et les recharges **terminées et retenues** ce mois-ci. Une recharge en cours ne grossit pas le cumul avant sa consolidation. Ouvrir un montant pour voir son détail, le simulateur ou le mois.
2. Ouvrir la vignette. **Aperçu** résume les données. **Recharge** permet de choisir le mode et sa cible. Vérifier la séparation du quotidien et du manuel. **Confort** présente les simulations du prototype. La carte connectée masque les commandes et signale les capacités non vérifiées. **Statistiques et coûts** permet de passer entre semaine, mois et année, de comparer les périodes, de changer d’unité, de choisir un lieu et de sélectionner une barre.
3. Choisir **Simulation → Lieu à confirmer**. Vérifier que les montants restent inconnus. Confirmer le domicile puis recommencer sur borne publique. La confirmation concerne une seule session. Une fois la session terminée, ouvrir sa ligne pour corriger ses bornes, le lieu, les mesures et la dépense, l’exclure ou la réintégrer.
4. Le coût calculé sur un relevé de compteur se distingue du prix justifié par un ticket. L’énergie déduite des pourcentages reste estimée. Un prix inconnu ne vaut jamais zéro. La distance d’une période ne se déduit pas d’un relevé isolé du compteur kilométrique. Dans **Coûts → Distance parcourue**, indiquer le kilométrage de la période. Il est conservé en mémoire pour ces dates, sans écriture dans HA. Le calcul demande une distance positive, toutes les bornes, des coûts connus et aucune session partielle retenue sur la période. L’écran précise la source des coûts. Une distance saisie ne constitue pas une lecture du compteur.
5. Les tarifs prennent effet à la date locale choisie. Le simulateur accepte deux pourcentages indépendants et un gain positif. Les paramètres du véhicule sont propres au registre. Ni l’objectif ni son changement de mode ne pilotent la voiture. Le registre prépare les propositions iPhone localement. Aucun envoi réel.
6. Revenir via **Maison** et vérifier la conservation du plan, du zoom et de la navigation. L’aperçu autonome contient quatre pièces fictives, les contrôles du plan et 18 situations simulées. Il n’envoie rien. L’actualisation réinitialise la page.

## Contrôles supplémentaires de la version commune

- **Simulation → Début de charge à confirmer**. Une session partielle apparaît avec son premier relevé. Vérifier la date, corriger l’heure et le pourcentage initial si une preuve est disponible et cocher la confirmation. Sans confirmation, la ligne reste partielle et hors cumul. La saisie préserve l’heure de fin d’origine. Ouvrir à nouveau la ligne et déplier les données d’origine. L’API refuse notamment les contradictions avec le premier relevé et les durées physiquement incohérentes. Le scénario autonome illustre le geste, les contrôles du registre font autorité.
- **Coûts → Diagnostic de recharge**. Le rapport du collecteur porte sur la session active ou la dernière recharge non exclue. Il distingue les bornes retenues des relevés et indique les intervalles, délais, alertes et estimations. Une fin inconnue sur une ancienne ligne reste signalée dans l’historique, sans masquer le direct exploitable ni sa confirmation de lieu. Le graphique de l’aperçu utilise des points fictifs.
- **Réglages → Notifications iPhone**. Choisir les destinataires, la plage horaire locale, les types, le masquage des détails et un capteur extérieur facultatif. Enregistrer pour appliquer ces réglages. Le profil de démonstration utilise des destinataires fictifs. L’édition connectée démarre avec les notifications désactivées. Les [propositions locales](EV-IPHONE.md) ne transitent vers aucun appareil.
- **Simulation → Préalerte**, puis cloche et **Viser 100 % cette fois**. La dérogation vise uniquement la session en cours. Elle n’écrit pas de nouvel objectif quotidien et ne pilote pas la voiture. La carte connectée affiche le bouton tant que la proposition serveur correspond à la session et n’a pas expiré. Répéter avec deux recharges distinctes.
- **Simulation → Passer en consultation** permet de vérifier les contrôles masqués. Dans le profil connecté, HA tranche les permissions. Un lecteur autorisé peut consulter et simuler localement des coûts. Il n’accède ni aux destinataires, ni aux propositions, ni aux commandes d’administration. Les modifications du registre exigent un compte administrateur. Un compte refusé conserve l’accès à son plan sans données du registre.


## Architecture et construction

Le composant `custom:home-plan-ev-card` compose une instance du composant `custom:home-plan-card` d’origine. Il conserve son instance pendant la consultation du véhicule et lui transmet la configuration existante, HA et le mode édition. Le changement de configuration remonte avec les options du véhicule intactes. L’éditeur d’origine reste disponible. L’habillage est limité au DOM fantôme de la carte. Aucun fichier de la [PR #40](https://github.com/smornierHA/ha-board/pull/40) ni aucune ressource commune ne sont remplacés.

Le constructeur de l’aperçu vérifie le SHA-256 du plan `14b598ea8a6b840f8389f90af7c3b027e2fbd962b14efb33d65f0e6ec70396d5` reconstruit séparément à la révision `49aabb7963204216b94fdaaeb96ea67dfe6d14b7` de la PR #40. Dans une copie de cette révision, exécuter `npm ci --ignore-scripts` puis `node scripts/build_home_plan.mjs`. Placer les deux copies côte à côte. Depuis la copie de cette PR, exécuter les commandes souhaitées avec des sorties neuves.

```sh
python3 scripts/build_ev_maison.py ../demo.html --plan ../plan/candidates/home-plan/home-plan-card.js
python3 scripts/build_ev_maison.py ../home-plan-ev-card.js
python3 scripts/build_ev_collector.py ../ev-maison.zip --maison
python3 -m unittest discover -s tests -p 'test_ev_*.py'
```

Le premier fichier est une démonstration autonome. Les options privées `--settings` et `--picture` suivent le [guide de la maquette](EV-PREVIEW.md). Le deuxième est un module Lovelace indépendant avec visuel générique. Il ne contient aucun paramètre privé et n’initialise jamais de données de démonstration. L’option facultative `--picture` intègre le visuel WebP au module privé hors Git. N’utiliser que des images sans information sensible et sans métadonnées personnelles. Une ressource frontend peut être accessible publiquement. Le troisième fichier est l’édition facultative du composant HA, avec [API d’administration](EV-MAISON-API.md). Ne jamais utiliser le HTML autonome comme ressource HA.

Le profil connecté utilise `hass.callWS` sur le registre local. Il le relit toutes les 30 secondes hors saisie et vérifie la réponse des écritures sans les rejouer sur échec. Le serveur contrôle les lectures et réserve les écritures aux administrateurs. Un échec laisse le plan accessible. Les entrées, réglages, exemplaires de la carte et historiques sont isolés par véhicule. La carte lit les éventuels capteurs d’autonomie et de kilométrage dans `hass.states` en kilomètres. Les projections suspendues, l’heure cible sans cadence confirmée et les mesures absentes sont signalées.

## Essai ultérieur sur autorisation distincte

Sauvegarder et vérifier l’installation, la configuration du tableau, les ressources et le registre privé. Vérifier l’empreinte du plan utilisé et la compatibilité Core. Après recette de la collecte, essayer l’édition Maison et le module dans un tableau privé de test. Conserver la ressource du plan. Sur une copie de la carte, changer uniquement le type en `custom:home-plan-ev-card` et ajouter la section facultative `vehicle`. Exemple de différences sur données fictives, à compléter avec le plan existant.

```yaml
type: custom:home-plan-ev-card
vehicle:
  name: Mon véhicule
  variant: Électrique
  range_entity: sensor.demo_range
  odometer_entity: sensor.demo_odometer
```

Avec plusieurs entrées, choisir l’entrée explicitement dans l’éditeur. Conserver ses identifiants hors Git. Tester le changement d’utilisateur, la consultation autorisée, le refus aux autres comptes et la restriction des écritures, le retour au plan, la réouverture de l’éditeur, les thèmes, les prix et les conflits de révision. Contrôler la saisie tactile sur Safari et dans l’application HA. Les tests Chromium en émulation et les gestionnaires HA de laboratoire ne constituent pas une validation complète du tableau de bord installé.

Pour revenir en arrière, restaurer la configuration de la carte d’origine, retirer la seule ressource véhicule après contrôle des autres vues et rétablir l’édition passive selon le [guide du collecteur](EV-COLLECTOR.md). Préserver les données du registre et les préférences locales. Vérifier le chargement du plan, de son éditeur et l’écoute du collecteur.
