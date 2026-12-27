# Maison et envoi iPhone · 0.6.0

## Profil de production du 27 décembre 2026

Le serveur proposé associe la carte 0.5.0 au composant 0.6.0. Il s’agit d’une variante explicite et réversible. L’ancien paquet de laboratoire est exclu. La collecte reste passive et aucune commande véhicule n’est disponible. Le tarif général ne change pas.

```sh
python3 scripts/build_ev_collector.py ../ev-live.zip --maison --delivery
python3 scripts/build_ev_maison.py ../ev-live-generic.js
python3 tests/ev-ha-acceptance.py --delivery ../ev-040-r2.zip
python3 -m unittest discover -s tests -p test_ev_delivery.py
```

| Profil de cette révision | Empreinte SHA-256 |
|---|---|
| Serveur avec envoi facultatif | `b4eafe0890e01c1d9277161d67c0e0a433dafb032fcf56390bdbe4ff3d80ae3c` |
| Serveur avec aperçus uniquement, `--maison` | `0074ba4d04a533195aee7de2d1c47d36bc5f34d122a8fefde84163c3d534c45d` |
| Carte Lovelace générique | `75e0cbd79d934a6a1d0904c5b55ad4a17909ad212d9d2b89507bc4a1ae85a6b9` |

Le module privé muni d’une image possède une empreinte distincte. Ne pas exposer de données personnelles dans une ressource web. Les versions, les tests et les sorties de cette branche sont indépendants de la publication HACS.

## Mise en service sur mandat

Appliquer les sauvegardes, le contrôle de configuration, la conservation de l’entrée unique, le contrôle du registre et la recette privée du [plan commun](EV-INSTALLATION.md). Pour ce profil uniquement, utiliser le ZIP `--maison --delivery` à la place du ZIP sans transport. Vérifier la présence de `delivery.py` et `services.yaml`, l’absence de `mobile.py` et les indicateurs `DELIVERY = True` et `MOBILE_LAB = False`. Les alertes sont désactivées par défaut.

1. L’action locale `ev_collector.configure_delivery` exige un compte administrateur actif non système. Demander une réponse. Sans paramètre, elle retourne un état expurgé. Fournir `entry_id` en présence de plusieurs véhicules. Avec `recipient` seul, elle vérifie sans envoi la présence d’une unique inscription Companion iOS, le routage de l’action, le compte associé et ses droits sur le véhicule. Vérifier séparément l’identité réelle du destinataire avant tout essai.
2. Sur mandat limité, envoyer une seule notification de test au moyen de l’action Companion de l’appareil identifié. Ne pas utiliser de groupe. Attendre la confirmation de réception. La soumission à HA et l’absence d’erreur ne sont pas un accusé de réception.
3. Seulement après confirmation, appeler la même action d’administration avec `recipient`, `enabled: true` et `confirmed: true`. Le préréglage active uniquement début, fin, préalerte et objectif, en mode privé toute la journée. La liste `recipients` remplace le destinataire unique pour les appareils confirmés individuellement. Les identifiants restent dans le stockage privé.
4. Relire l’état, le nombre de cibles et les types. Les réglages Maison distinguent préparation des aperçus et envoi effectif. Un changement depuis la carte ne peut pas inscrire un appareil supplémentaire. Les douze choix restent configurables. Les actions de dérogation ne sont proposées qu’en mode détaillé sous conditions et à un administrateur. Elles ne changent que l’objectif indicatif local.
5. Pour couper et révoquer tous les destinataires, utiliser `enabled: false`. Un retour à la collecte précédente conserve la base et les préférences privées. Désactiver l’envoi avant ce retour lorsque le serveur répond encore.

Le serveur vérifie de nouveau le destinataire avant l’envoi. Les nouveaux événements validés sont les seuls transmis. Un appel incertain ne provoque aucune répétition. Lors d’une indisponibilité, des messages peuvent manquer. Le mode privé remplace les détails par un message générique sans action.

## Vérifications

Le laboratoire Core 2026.12.3 sous Python 3.14.11 passe les quatre phases depuis le ZIP passif d’origine, y compris reprise et retour sur les deux sessions, et les 21 tests Maison avec option native. Les neuf [tests dédiés](../tests/test_ev_delivery.py) vérifient le filtrage, la révocation, la confidentialité et l’absence de rejeu. La recette complémentaire sur un destinataire simulé contrôle quatre événements, les droits et la réaffectation du compte. Aucun destinataire, secret, registre ou réglage domestique ne figure dans ces preuves.
