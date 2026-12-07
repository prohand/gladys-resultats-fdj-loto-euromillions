# Résultats FDJ

The **Loto** and **EuroMillions** results in Gladys: the numbers of the last draw, the prizes by rank, the date and jackpot of the next draw, and what your own grid won.

The results come from the public FDJ results, the ones [fdj.fr](https://www.fdj.fr/jeux-de-tirage/loto/resultats) shows: no account, no key. The Super Loto and Grand Loto draws are followed with the Loto.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Résultats FDJ** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.
4. In the **Discovery** tab, add the **Loto (FDJ)** and **EuroMillions (FDJ)** devices. The results are read for the added devices only.

## Configuration

Every field is optional:

- **My Loto grid**: 5 numbers from 1 to 49, then `+` and the Chance number from 1 to 10, e.g. `3 5 20 28 31 + 9`.
- **My EuroMillions grid**: 5 numbers from 1 to 50, then `+` and the 2 stars from 1 to 12, e.g. `2 10 16 36 50 + 9 10`.
- **Refresh interval**: how often the results are read, in minutes (30 by default, 10 to 720).

The **Read the results now** button shows the last draws and checks that your grids are well written.

The grid is checked against the main draw only: the options (Loto second draw, Joker+, Étoile+, My Million) are separate bets.

## Devices

Each game is a device with these read-only features:

| Feature        | Example             |
| -------------- | ------------------- |
| Last draw      | `3 5 20 28 31 + 9`  |
| Last draw date | `2026-12-05`        |
| Next draw      | `2026-12-07 20:55`  |
| Next jackpot   | `2000000` €         |
| My grid rank   | `3 + Chance` or `-` |
| My grid gain   | `37.7` €            |

The rank and gain of your grid are published as soon as the prizes of the draw are known, a few minutes after the numbers.

## Scenes and dashboards

**Triggers** (filtered by game):

- **New draw results**: the numbers of a new draw are out. Variables: game, draw name and date, combination, numbers, Chance number or stars, jackpot, number of jackpot winners.
- **My grid won**: the grid of the configuration won a prize on the last draw. Variables: game, date, combination, rank, gain, matched numbers, matched Chance or stars.

Each trigger fires once per draw, even after a restart. On the day of the installation, the current draw fires none.

**Actions**:

- **Read the FDJ results**: reads the last draw and the next jackpot of a game, for the next actions (e.g. send a message with the combination).
- **Check a grid**: checks any grid against the last draw of a game; returns whether it won, its rank and its gain.

For example: trigger "My grid won", then a message giving the rank and the gain.

**Widget**: **FDJ draw results** shows, for the chosen game, the last draw, the prizes by rank, the next draw and its jackpot, how your grid did, a refresh button and a link to fdj.fr.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/prohand/gladys-resultats-fdj-loto-euromillions/issues).

This integration is not affiliated with the FDJ. The official results prevail: always check a prize on [fdj.fr](https://www.fdj.fr) or with your retailer. Gambling involves risks: debt, isolation, addiction. For help in France, call 09 74 75 13 13 (standard rate).
