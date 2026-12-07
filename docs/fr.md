# Résultats FDJ

Les résultats du **Loto** et d'**EuroMillions** dans Gladys : numéros du dernier tirage, gains par rang, date et jackpot du prochain tirage, et ce qu'a gagné votre propre grille.

Les résultats viennent des résultats publics de la FDJ, ceux qu'affiche [fdj.fr](https://www.fdj.fr/jeux-de-tirage/loto/resultats) : pas de compte, pas de clé. Les Super Loto et Grand Loto sont suivis avec le Loto.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Résultats FDJ** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.
4. Dans l'onglet **Découverte**, ajoutez les appareils **Loto (FDJ)** et **EuroMillions (FDJ)**. Les résultats sont lus pour les appareils ajoutés uniquement.

## Configuration

Tous les champs sont facultatifs :

- **Ma grille Loto** : 5 numéros de 1 à 49, puis `+` et le numéro Chance de 1 à 10, par exemple `3 5 20 28 31 + 9`.
- **Ma grille EuroMillions** : 5 numéros de 1 à 50, puis `+` et les 2 étoiles de 1 à 12, par exemple `2 10 16 36 50 + 9 10`.
- **Intervalle de rafraîchissement** : toutes les combien de minutes les résultats sont lus (30 par défaut, de 10 à 720).

Le bouton **Lire les résultats maintenant** affiche les derniers tirages et vérifie que vos grilles sont bien écrites.

La grille est vérifiée sur le tirage principal uniquement : les options (second tirage du Loto, Joker+, Étoile+, My Million) sont des jeux à part.

## Appareils

Chaque jeu est un appareil avec ces fonctionnalités, en lecture seule :

| Fonctionnalité    | Exemple             |
| ----------------- | ------------------- |
| Dernier tirage    | `3 5 20 28 31 + 9`  |
| Date du tirage    | `2026-12-05`        |
| Prochain tirage   | `2026-12-07 20:55`  |
| Prochain jackpot  | `2000000` €         |
| Rang de ma grille | `3 + Chance` ou `-` |
| Gain de ma grille | `37.7` €            |

Le rang et le gain de votre grille sont publiés dès que les rapports du tirage sont connus, quelques minutes après les numéros.

## Scènes et tableaux de bord

**Déclencheurs** (filtrables par jeu) :

- **Nouveau tirage** : les numéros d'un nouveau tirage sont publiés. Variables : jeu, nom et date du tirage, combinaison, numéros, numéro Chance ou étoiles, jackpot, nombre de gagnants du jackpot.
- **Ma grille a gagné** : la grille de la configuration a gagné au dernier tirage. Variables : jeu, date, combinaison, rang, gain, bons numéros, Chance ou étoiles trouvées.

Chaque déclencheur se produit une seule fois par tirage, même après un redémarrage. Le jour de l'installation, le tirage en cours n'en déclenche aucun.

**Actions** :

- **Lire les résultats FDJ** : lit le dernier tirage et le prochain jackpot d'un jeu, pour les actions suivantes (par exemple, envoyer un message avec la combinaison).
- **Vérifier une grille** : vérifie n'importe quelle grille par rapport au dernier tirage d'un jeu ; renvoie si elle a gagné, son rang et son gain.

Par exemple : déclencheur « Ma grille a gagné », puis un message qui donne le rang et le gain.

**Widget** : **Résultats FDJ** affiche, pour le jeu choisi, le dernier tirage, les gains par rang, le prochain tirage et son jackpot, le résultat de votre grille, un bouton pour actualiser et un lien vers fdj.fr.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/prohand/gladys-resultats-fdj-loto-euromillions/issues).

Cette intégration n'est pas affiliée à la FDJ. Les résultats officiels font foi : vérifiez toujours un gain sur [fdj.fr](https://www.fdj.fr) ou chez votre détaillant. Jouer comporte des risques : endettement, isolement, dépendance. Pour être aidé, appelez le 09 74 75 13 13 (appel non surtaxé).
