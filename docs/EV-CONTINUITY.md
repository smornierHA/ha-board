# Suivre une recharge malgré les interruptions de données

Candidats du 30 décembre 2026 pour la [PR #41](https://github.com/smornierHA/ha-board/pull/41) · moteur 0.3.3, collecteur Maison 0.6.2 avec transport et Garage 0.5.5. La ressource du plan reste indépendante. Ces numéros ne désignent pas une publication HACS.

## Horloges et preuves

Garage 0.5.4 traite aussi la transition entre les deux lecteurs du registre. Si le lecteur antérieur renvoie à la fois la révision confirmée et exactement sa dernière observation encore ouverte, seule la fin déclarée est affichée. La source, le premier relevé, le dernier relevé et son niveau doivent correspondre. Une autre mesure, une révision exclue ou le statut natif 0.6.2 désactive ce rapprochement en lecture. Le diagnostic technique du lecteur reste indépendant.

Conserver la date du constructeur et la réception de cette date par HA. Une nouvelle interrogation peut renvoyer le même échantillon. Le journal des changements ne compte donc ni les appels HTTP ni les messages arrivés à l’identique. Ne jamais fabriquer une série de mesures durant un silence. Une avance de cinq secondes au plus reste en attente jusqu’à l’heure source. L’événement suivant ou le contrôle local de trente secondes la réévalue sans interroger le véhicule. Rejeter les échantillons déjà vieux de dix minutes à leur réception, les sauts impossibles et les niveaux pleins suspects.

Le diagnostic du collecteur et `report.tracking` restent distincts de `report.session_status`, lu dans `ev_collector/view`. L’écoute des événements peut fonctionner pendant une panne de données. Le tableau décrit les situations à reconnaître dans Garage.

| État | Critère | Affichage |
|---|---|---|
| En charge (`charging`) | Session ouverte et recharge attestée par un relevé de moins de dix minutes | En cours, avec heure du relevé et coût provisoire si calculable |
| Actualisation en attente (`waiting`) | Session ouverte depuis le dernier relevé, âgé de moins de quatre heures. La mesure a au moins dix minutes ou ne confirme plus la charge active | En attente de nouvelles données, avec dernières valeurs connues |
| Fin à confirmer (`confirm_end`) | Session ouverte sans nouvelle mesure depuis au moins quatre heures | Maintenir l’estimation et proposer la confirmation lorsque le serveur l’autorise |
| Débranchée (`unplugged`) | Débranchement explicite récent ou confirmé par l’administrateur | Indiquer la provenance et l’heure de la confirmation le cas échéant |
| En veille (`sleeping`) | Dernier relevé ancien compatible avec une voiture au repos, sans recharge ouverte | Dernier niveau et heure du relevé, sans alerte de panne |
| Au repos (`idle`) | Aucune session ouverte et charge inactive ou programmée | Distinguer le câble branché de la recharge effective |
| Renault indisponible (`unavailable`) | Source indisponible ou état inexploitable | Conserver les données utiles et leur ancienneté, y compris la session ouverte |

Une incohérence reste à vérifier. Le silence seul ne prouve ni une panne ni une fin. Suspendre les prévisions jusqu’au retour d’une série récente et cohérente. La confirmation du lieu pendant une interruption reste limitée à la même session et à moins de quatre heures.

## Une ligne pendant toute la recharge

Depuis Garage 0.5.5, la durée présentée pour une fin déclarée est calculée à partir des instants de départ et de fin déclarée, même si le dernier échantillon technique arrive quelques secondes plus tard. Le registre conserve cet échantillon. La carte ne rattache un lieu à la fin confirmée que si une unique révision correspondante en apporte la preuve. Ce lieu ne détermine ni la position actuelle ni le tarif de la prochaine charge.

Garage affiche `report.live` dès l’ouverture dans l’historique de l’onglet Coûts. Le registre SQLite permet de reconstituer cette ligne et son estimation après minuit, après fermeture du navigateur et après reprise du Core. Conserver la première observation technique comme clé, même si le départ affiché est déclaré. Ne pas dupliquer cette ligne dans `report.history`. Le montant provisoire du mois reste identifiable séparément et ne doit pas recouvrir une recharge clôturée.

Une fin fiable remplace la ligne provisoire par la ligne terminée. Compter une recharge complète une seule fois dans la semaine, le mois et l’année de sa fin locale. Les fragments archivés et les sessions partielles ne contribuent pas aux montants des recharges terminées. Une confirmation de fin ne transforme ni un niveau initial estimé ni une consommation calculée en mesure à la prise.

## Confirmer un débranchement

1. Vérifier le débranchement réel. Si `report.can_confirm_end` est vrai, un administrateur peut choisir **Confirmer la fin de recharge**. Renseigner la date, l’heure locale approximative et le niveau final puis confirmer le débranchement. L’accès en consultation reste sans droit d’écriture.
2. L’action locale `ev_collector/confirm_end` cible `entry_id`, `start` et `last` de la session relue et transmet `end` avec fuseau et `end_soc` en pourcentage. Utiliser `live.start`, même en présence de `declared_start`. Si la session change pendant la saisie ou si l’écriture n’est pas confirmée, relire la fiche avant toute nouvelle tentative.
3. Contrôler `manual_end` dans le rapport et `end_declared`, `end_approximate` dans l’historique. La table SQLite `ev_confirmed_ends` conserve la déclaration séparément des mesures Renault. Conserver le dernier relevé, les révisions et le fichier privé d’origine. Une ancienne mesure reçue à nouveau ne doit ni rouvrir cette session ni déclencher d’alerte.

La confirmation ne commande pas le véhicule et ne déclenche aucun rattrapage de notifications. Pour un audit, distinguer l’aperçu enregistré, la tentative de transport et la réception sur le téléphone. Un aperçu seul ne prouve pas l’envoi.

## Rapprochement et lieu

Deux lectures en charge, branchées, compatibles avec la puissance configurée et sans coupure connue peuvent rester liées après une lacune de dix minutes à quatre heures. Une fin explicite cohérente peut clore cette plage. Une rupture d’observation explicite marque la session partielle. Les points absents ne sont pas interpolés. Une lacune ne prouve pas une connexion physique ininterrompue. Tout doute sur le lieu ou une correction antérieure requiert une vérification.

Les anciens imports fractionnés compatibles reçoivent une révision d’archive `joined`. Les observations et révisions originales restent dans SQLite. Exclure les modifications manuelles, les preuves de paiement, les compteurs et les lieux déjà attribués du rapprochement automatique. La clé de session demeure la première observation technique. La déduplication des alertes utilise aussi les anciennes clés, l’objectif et le type. Si un saut franchit l’approche et l’objectif, annoncer directement l’objectif. Le démarrage du Core ne transmet aucun ancien lot.

Pour intégrer une déclaration vérifiée, conserver en privé un fichier JSON voisin de la base avec le suffixe `.origin.json` à la place de `.sqlite3`. Renseigner `first` (première observation de charge), `declared` (heure attestée) avec fuseau et `level` (niveau précédent estimatif). Le moteur vérifie l’égalité avec la dernière mesure débranchée, la chronologie et la plausibilité. `home_at` est facultatif. Le fournir seulement après vérification indépendante de la zone à cet instant, dans les cinq minutes du départ. Le garder avec la sauvegarde. Sans cette preuve ni autre confirmation, ne pas chiffrer une recharge au prix du domicile.

Pour les nouveaux départs, vérifier le même appareil et la même entrée Renault, la fraîcheur de l’horodatage GPS constructeur, la zone HA et une marge intérieure tenant compte de la précision. Ne garder que l’origine de la décision. Le contrôle automatique ne reçoit aucun droit de commande. Pour les recharges publiques, saisir un justificatif. Les coûts à partir des niveaux dépendent du rendement supposé. Une mesure à la prise reste nécessaire pour le calibrer. Additionner les valeurs avant arrondi et distinguer le clos du provisoire.

## Recette et activation séparée

Le 30 décembre 2026, la construction déterministe locale du profil Maison avec transport 0.6.2 donne le SHA-256 `15aeacdf84fe71ce5083d1fc9854a13fce10b8d91126a480804b21cd08de1366`. Le moteur conserve le dernier calcul provisoire dans `ev_provisional`, en dehors des révisions comptables. La reprise recalcule la ligne à partir des événements durables et des paramètres privés. Les tests de reprise sur disque couvrent la confirmation à la minute, le rejeu, la portée des alertes, le changement de jour et une nouvelle charge après débranchement.

1. Vérifier la révision, le Core, la configuration, les entrées, la capacité de retour et les sauvegardes. Contrôler une copie SQLite hors écriture, avec journal absent ou sauvegarde SQLite cohérente. Conserver les préférences et la ressource précédente à part. Les preuves privées ne vont jamais dans Git.
2. Exécuter `python -m unittest discover -s tests -p 'test_*.py'` et la [recette isolée](EV-HA-ACCEPTANCE.md) avec transport. Construire hors dépôt avec `python scripts/build_ev_collector.py --maison --delivery <archive>`. Relever la révision et l’empreinte propres à 0.6.2. L’empreinte `068c1411122c4ec3f7a384c6f4e033861cf422699f685cf484068fecff187d96` correspond uniquement à [0.6.1](https://github.com/smornierHA/ha-board/commit/b0e94c31066e00773f8eb1e84661ff3d0d8ec4cd) sous Python 3.12 et 3.14.
3. Construire le module [Garage](EV-GARAGE.md) avec `--garage --recette` puis `--garage` avec la même illustration privée. Vérifier les deux empreintes en privé. Tester sur copie réservée aux administrateurs et conserver un seul module par type. Changer la ressource de production avec contrôle des versions et de la configuration de la carte.
4. Si le redémarrage doit attendre, le pont de lecture pour administrateurs est facultatif. Utiliser uniquement sur copie privée le champ `vehicle.reconciliation` avec la déclaration et `entities` indexé par `soc`, `source`, `plug` et `charge`. Sur la vue principale mettre uniquement le chemin de cette copie. L’ancienne réponse autorisée doit correspondre aux quatre historiques locaux, au jour et à la même session. Refuser toute incohérence. Le pont ne modifie ni le registre ni les alertes et s’efface dès que le service expose `tracking`. Retirer ces deux paramètres après vérification du nouveau service.
5. Avant tout redémarrage, vérifier la version chargée, la fin de charge, l’absence de reprise, d’écritures en attente et de conflit d’exploitation, puis valider la configuration. Contrôler ensuite le Core, Recorder, les intégrations, le registre et les versions actives. La présence de `tracking` seule ne distingue pas 0.6.1 de 0.6.2. Vérifier aussi `session_status`, le mode privé et le routage. Ne jamais envoyer de message d’essai pendant cette opération.
6. Si nécessaire rétablir la ressource précédente, retirer uniquement le paramètre de transition, puis rétablir le composant précédent après sauvegarde de la base courante. Ne jamais écraser des observations plus récentes. Si la reprise de l’ancien registre est nécessaire, préserver les deux copies et rejouer les événements manquants sur copie avant toute substitution.

Sur copie isolée, provoquer les deux seuils de silence, franchir minuit et rouvrir le registre avant puis après confirmation. Rejouer l’ancienne mesure, puis un débranchement récent. Vérifier dans Garage une seule ligne, les trois cumuls, les révisions préservées et l’absence de renvoi historique. Contrôler séparément sur la cible les observations disponibles sans solliciter le véhicule.

Cas reproductibles dans [les tests du moteur](../tests/test_ev_silence.py), [la zone](../tests/test_ev_zone.py), [les alertes](../tests/test_ev_alerts_continuity.py), [la reprise des alertes](../tests/test_ev_alerts_recovery.py) et [le pont](../tests/ev-reconciliation.mjs). Les origines, lieux et tarifs sont fictifs.
