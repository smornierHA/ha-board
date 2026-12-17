## Migration individuelle · 0.18.0-rc.8

Le générateur hors ligne [program_engine.py](../scripts/program_engine.py) lit le profil JSON privé sur son entrée standard. Le profil contient les identifiants individuels autorisés (`lights`, `scenes`), les cibles de la scène de nuit (`night`), de l’absence (`bedroom`) et du groupe principal (`living`), les liaisons saisonnières (`lamp`, `stop`, `extension`, `plug`), les calendriers (`weekend`, `public`, `leave`, `location`, `schoolday`, `breaks`, `holiday`, `vacation_mode`), les champs des assistants par lampe (`rules`) et les trois configurations originales de la rc.7 (`originals.day`, `originals.living`, `originals.bedroom`). La sortie contient les trois configurations protégées, les options initiales et la nouvelle automatisation. Conserver les deux flux et les sauvegardes hors du dépôt.

1. Comparer les empreintes des trois automatismes, vérifier les déclencheurs, la sauvegarde, l’espace, l’inventaire et les règles concurrentes. Conserver le module servi et les configurations avant bascule. Arrêter en cas de dérive.
2. Créer par l’API native les assistants de stockage `input_select.home_plan_programmes` (options générées) et `input_text.home_plan_cycle` (255 caractères, sans valeur initiale forcée). L’option sélectionnée ne déclenche aucune action. Les options de la collection portent la version, les cibles W, les métadonnées M, les liens A, les prises en charge L et les plages P. Ne jamais écraser des options déjà personnalisées avec le profil initial. Lors d’un ajout de matériel, synchroniser les listes autorisées côté moteur et côté registre en conservant A, L et P.
3. Amorcer le cycle du jour à partir des événements solaires datés de Home Assistant. Le format est `v1:` suivi de la liste JSON du jour puis de la veille. Chaque ligne contient la date locale, les minutes de lever et de coucher, puis les indices de profil de la maison, de la chambre et de la prise saisonnière. Une valeur inconnue vaut −1. Vérifier le rendu des modèles et l’absence de tâches à envoyer.
4. Installer le moteur avec les options initiales sans aucune ligne L ou P. Observer un passage naturel à la minute. Conserver les identifiants et déclencheurs des trois règles. Appliquer leur filtre d’appartenance avant d’exposer la nouvelle ressource. La perte du registre bloque les envois protégés. Surveiller sa disponibilité. Vérifier l’état actif des règles, les traces et les horaires inchangés.
5. Mettre à jour uniquement l’URL du module autonome avec son empreinte. Ouvrir le tiroir sans enregistrer et vérifier les profils. Les écritures partagées utilisent la collection persistante Home Assistant avec comparaison avant sauvegarde et relecture après. Les modifications simultanées dans la très courte fenêtre entre lecture et écriture ne sont pas transactionnelles. Restreindre les droits de modification des assistants et des automatismes aux comptes de confiance.
6. Le moteur travaille à la minute locale. Il ne rejoue pas les créneaux ordinaires manqués pendant un arrêt. Les scènes sont envoyées une fois par lot et ne prouvent pas l’état de leurs membres. Les ordres individuels classiques vérifient le retour jusqu’à trois fois. Le repère saisonnier garde ses attentes et son contrôle à +3 minutes. Les équipements indisponibles ou à état supposé ne reçoivent aucun nouvel ordre du moteur ordinaire. Contrôler les programmes externes avant de personnaliser d’autres lampes.

**Retour arrière.** Suspendre les modifications, conserver une copie privée à jour des programmes et repasser à l’URL précédente. Arrêter le moteur individuel avant de rétablir les trois configurations originales avec leurs identifiants. Vérifier les prochaines échéances et la présence de chaque règle en un seul exemplaire. Garder les assistants pour récupération jusqu’à vérification des dépendances. Aucun changement de programme ne doit servir de test sur une lampe réelle.

# Automatisations d’éclairage et frise prévisionnelle

## Horaires partagés et observation · 0.18.0-rc.7

Les trois générateurs fonctionnent hors ligne. Conserver hors Git les entrées et sorties personnalisées. Les exemples utilisent des entités fictives.

```sh
python3 scripts/shared_lighting.py examples/native-lighting.json
python3 scripts/seasonal_lighting.py PROFIL_SAISON.json
python3 scripts/presence_trial.py PROFIL_PRESENCE.json
```

1. Avant intervention, relever la configuration des seules règles, du script, des capteurs et des cartes concernés. Vérifier la révision du tableau de bord, sa ressource et les actions en cours. Choisir une fenêtre hors échéance.
2. Pour les horaires partagés, créer les assistants manquants de `helpers` d’après leur `config`. Contrôler chaque identifiant et initialiser les seuls nouveaux assistants à leur `value`. Une nouvelle génération doit préserver les réglages existants. `settings` associe `weekday`, `weekend` et `vacation` aux champs du [tiroir](HOME-PLAN.md). Les deux capteurs du soir calculent chacun leur date avec le décalage choisi. Le coucher suit le calendrier du lendemain.
3. Pour l’éclairage saisonnier, fournir les configurations natives existantes `automation`, `sensor`, `script` et les identifiants distincts `enabled`, `vacation_mode`, `vacation`. Initialiser le mode vacances à désactivé et préserver la date exceptionnelle. Les horaires habituels et les reprises de l’extinction restent en place.
4. Mettre à jour uniquement les modèles et les règles qui changent par les interfaces Home Assistant, en conservant leurs identités. Comparer les prochaines échéances avant et après. Conserver une seule source de commande par usage. Ajouter les liaisons des cartes, remplacer la référence de la ressource autonome et vérifier son empreinte puis la lecture du tiroir. Ne pas déclencher les règles pour les tester.
5. Les validations de la carte s’ajoutent aux permissions du serveur. L’enregistrement est séquentiel. En cas de conflit ou de réponse incertaine, relire chaque champ avant toute nouvelle tentative. Une écriture déjà confirmée reste acquise.

### Observation indépendante

Le profil de présence décrit `name`, `occupancy`, `illuminance`, `timezone` et `start` (date ISO locale avec décalage et secondes entières). Créer deux assistants de sélection et une nouvelle automatisation avec les identifiants attendus. La simulation exige 20 s de présence et 60 s sous 100 lx, se réarme à 150 lx et simule un arrêt après 5 min d’absence. Une mesure indisponible suspend la décision. Après 168 h la règle se désactive elle-même. Contrôler journal et traces avant de décider de la suite.

### Retour arrière de cette version

Relever les changements opérés depuis la migration. Rétablir la ressource précédente et retirer les seules liaisons ajoutées aux cartes. Restaurer les versions précédentes des règles, modèles et du script par leurs identifiants d’origine. Conserver les horaires saisis entre-temps dans un relevé privé et vérifier les échéances. Laisser les anciens moteurs externes désactivés. Si nécessaire, arrêter uniquement le nouvel observateur. Garder les assistants tant que leurs dépendances ne sont pas vérifiées.

## Référence antérieure

Ce générateur hors ligne transforme un profil local en objets de configuration pour les interfaces natives de Home Assistant. Il ne communique pas avec la maison. Les seules données suivies dans Git sont fictives.

```sh
python3 scripts/native_lighting.py examples/native-lighting.json
python3 tests/native_lighting_test.py
```

Utiliser le même environnement Python que les tests d’éclairage planifié. Le rendu JSON contient les champs de huit capteurs de modèle et les configurations de quatre automatisations. Il ne constitue pas un package YAML à inclure tel quel.

## Fonctionnement

- Les cinq horodatages de lever, de fin du matin et de coucher utilisent les calendriers et les réglages natifs. En cas de source indispensable inconnue, aucune heure de remplacement arbitraire n’est publiée.
- Un assistant date et heure conserve le repère solaire après le coucher. Les déclencheurs solaires restent autonomes. La frise nocturne tient compte du changement de date et des décalages UTC. Une échéance affichée reste une prévision, à vérifier dans les traces.
- La règle de coucher agit uniquement sur le booléen de sommeil. Le retour doit être une transition connue. La scène du soir exige une présence confirmée, une pièce éteinte, la nuit après le décalage solaire et une heure antérieure au coucher. Le nettoyage du matin vérifie le sélecteur de scène actif. Un départ confirmé coupe aussi les lampes annexes.
- L’ambiance commune commande des lampes individuelles distinctes. Un seul éclairage est prévu le soir. La coupure de minuit couvre également les lampes allumées manuellement. Les groupes partagés avec le tableau de bord restent en place.
- Les lampes initialement indisponibles figurent dans `skipped`. Chaque retour d’état est attendu six secondes. Les trois tentatives au maximum ne portent que sur les lampes encore dans l’état opposé. Une perte de disponibilité en cours de commande reste dans `lost`. Une scène partiellement appliquée ne doit pas écraser les autres usages. Un retour logiciel ne certifie pas la puissance physique.

## Mise en place et retour arrière

1. Définir les entités du profil dans une copie privée et vérifier que chaque cible est une lampe individuelle. Vérifier la sélection de scène, le calendrier des jours ouvrés, les vacances locales et les horaires du lendemain. Les identifiants générés par l’interface doivent correspondre au profil.
2. Contrôler la sauvegarde et les anciennes commandes. Créer l’assistant date et heure avec les deux composantes activées. Après le coucher, initialiser le repère à partir de la dernière valeur datée du coucher du jour et du décalage choisi. Créer les cinq capteurs d’heure avant les trois capteurs de plages.
3. Enregistrer les règles désactivées. Relire le contenu et tester les modèles sans exécuter les actions. Une fois les contrôles verts, isoler uniquement les anciennes sorties concernées pendant un créneau sans échéance puis activer les règles natives. Garder les autres flux, les observateurs et les calendriers actifs. Contrôler les nouvelles traces aux échéances réelles.
4. Associer les capteurs de plages par pièce selon le [guide du plan](HOME-PLAN.md). Changer la ressource unique du module en conservant la précédente pour le retour arrière.
5. Pour annuler, désactiver les règles natives avant de rétablir les anciennes sorties sur la révision relue. Si la révision a changé, contrôler le delta avant toute écriture. Retirer uniquement les associations ajoutées et rétablir la ressource précédente. Les assistants peuvent rester en place sans action. Ne restaurer aucune sauvegarde complète pour ce changement ciblé.
