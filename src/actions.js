// -----------------------------------------------------------------------------
// Manifest actions: the buttons of the Configuration screen.
//
// Each key is declared in the `actions` field of the manifest; index.js
// registers every entry with `gladys.onAction(key, ...)`. The resolved
// multi-language message is shown under the button, a thrown error too.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { GAME_LIST, formatCombination } from './games.js';
import { parseGrid } from './grid.js';
import { gridTextOf } from './config.js';
import { updateGame } from './devices/game.js';
import { isoDay, localized } from './format.js';

const logger = createLogger({ name: 'actions' });

const TEXTS = {
  noDraw: { en: 'no draw yet', fr: 'aucun tirage', de: 'noch keine Ziehung', es: 'ningún sorteo' },
  grid: { en: 'your grid', fr: 'votre grille', de: 'Ihr Tipp', es: 'su boleto' },
  invalid: { en: 'invalid', fr: 'invalide', de: 'ungültig', es: 'no válido' },
  ok: { en: 'OK', fr: 'OK', de: 'OK', es: 'OK' },
};

// What the user typed in the grid field, checked: a typo in a grid would
// otherwise silently never win.
function gridLine(game, config, language) {
  const text = gridTextOf(config, game.key);
  if (!text) {
    return null;
  }
  try {
    const grid = parseGrid(game, text);
    return `${game.name} – ${TEXTS.grid[language]} ${formatCombination(grid.numbers, grid.bonus)}: ${TEXTS.ok[language]}`;
  } catch (err) {
    return `${game.name} – ${TEXTS.grid[language]}: ${TEXTS.invalid[language]} (${err.message}, ex. ${game.example})`;
  }
}

export const ACTIONS = {
  // Read the results of every game now, and check the configured grids.
  async check_results(gladys, { config }) {
    logger.info('Action check_results -> live read of the FDJ results');
    const read = [];
    for (const game of GAME_LIST) {
      read.push({ game, results: await updateGame(gladys, game, config, { fireEvents: false }) });
    }
    return localized((language) =>
      [
        ...read.map(({ game, results: { last } }) =>
          last
            ? `${last.name} ${isoDay(last.date)}: ${formatCombination(last.numbers, last.bonus)}`
            : `${game.name}: ${TEXTS.noDraw[language]}`,
        ),
        ...GAME_LIST.map((game) => gridLine(game, config, language)).filter(Boolean),
      ].join(' · '),
    );
  },
};
