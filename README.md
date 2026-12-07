# Résultats FDJ

Loto and EuroMillions results in Gladys Assistant: last draw, prizes by rank, next draw and jackpot, and a check of your own grid, with scene triggers, scene actions and a dashboard widget.

_Les résultats du Loto et d'EuroMillions dans Gladys Assistant : dernier tirage, gains par rang, prochain jackpot et vérification de votre grille._

The results are read from the public FDJ results API that fdj.fr uses (no account, no key). This integration is not affiliated with the FDJ.

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

## Install

From Gladys: **Integrations** → external integrations store → **Résultats FDJ** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/prohand/gladys-resultats-fdj-loto-euromillions · Open in a codespace: https://codespaces.new/prohand/gladys-resultats-fdj-loto-euromillions

The Docker image is published by the **Release** workflow as `ghcr.io/prohand/gladys-resultats-fdj-loto-euromillions:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
