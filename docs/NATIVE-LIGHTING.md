# Automatisations d’éclairage et frise prévisionnelle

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
