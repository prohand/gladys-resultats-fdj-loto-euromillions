// -----------------------------------------------------------------------------
// Device type: ONE FDJ DRAW GAME (Loto, EuroMillions).
//
// Each game is a device with read-only features, refreshed by polling the FDJ
// results:
//   - the last draw: its combination and its date;
//   - the next draw: its date and the jackpot at stake;
//   - the user's grid (when one is configured): the rank and the gain of the
//     grid on the last draw.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { formatCombination } from '../games.js';
import { GRID_WON_TRIGGER, NEW_DRAW_TRIGGER, refreshGame } from '../results.js';
import { isoDay, isoDayTime } from '../format.js';

const DEVICE_TYPE = 'game';

const logger = createLogger({ name: DEVICE_TYPE });

// Feature keys, kept in one place so discovery and polling always agree. Keys
// are forever: Gladys keys the features (and their history) on them.
export const FEATURE = {
  COMBINATION: 'combination',
  DRAW_DATE: 'draw-date',
  NEXT_DRAW_DATE: 'next-draw-date',
  NEXT_JACKPOT: 'next-jackpot',
  GRID_RANK: 'grid-rank',
  GRID_GAIN: 'grid-gain',
};

// Text shown as the grid rank when the grid won nothing (states are not
// translated by Gladys: a symbol reads in every language).
export const NO_RANK = '-';

// Upper bound of the amount features: above the EuroMillions cap (250 M€).
const MAX_EUROS = 1_000_000_000;

// An unchanged value is re-sent once a day, so it stays recently dated.
const HEARTBEAT_MS = 24 * 60 * 60 * 1000;

// Every feature carries name, min, max, read_only and has_feedback: Gladys
// stores them NOT NULL. A text feature has no range: min 0, max 0.
const textFeature = (name, externalId) => ({
  name,
  external_id: externalId,
  category: DEVICE_FEATURE_CATEGORIES.TEXT,
  type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
  min: 0,
  max: 0,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

const amountFeature = (name, externalId) => ({
  name,
  external_id: externalId,
  category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
  type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.EURO,
  min: 0,
  max: MAX_EUROS,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

/**
 * The external ids of a game device. The platform id is the game key: the
 * FDJ game itself is the "device", unique and stable.
 */
export function gameIds(gladys, game) {
  return gladys.externalIds(DEVICE_TYPE, game.key);
}

/**
 * The states of a game device for a read of its results.
 */
export function buildStates(gladys, game, { last, next, grid }) {
  const ids = gameIds(gladys, game);
  const states = [];
  if (last) {
    states.push(
      {
        device_feature_external_id: ids.feature(FEATURE.COMBINATION),
        text: formatCombination(last.numbers, last.bonus),
      },
      { device_feature_external_id: ids.feature(FEATURE.DRAW_DATE), text: isoDay(last.date) },
    );
  }
  if (next) {
    states.push({
      device_feature_external_id: ids.feature(FEATURE.NEXT_DRAW_DATE),
      text: isoDayTime(next.date),
    });
    if (next.jackpot !== null) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.NEXT_JACKPOT),
        state: next.jackpot,
      });
    }
  }
  // The grid states wait for the prize table: a rank without its gain would
  // say "won" before the amount is known.
  if (grid && grid.gain !== null) {
    states.push(
      { device_feature_external_id: ids.feature(FEATURE.GRID_RANK), text: grid.rank ?? NO_RANK },
      { device_feature_external_id: ids.feature(FEATURE.GRID_GAIN), state: grid.gain },
    );
  }
  return states;
}

/**
 * Read the results of a game and publish them on its device. The poll fires
 * the scene events; the scene actions and the widget button pass
 * `fireEvents: false` (an event fired by an action could loop a scene).
 */
export async function updateGame(gladys, game, config, { fireEvents = true } = {}) {
  const results = await refreshGame(gladys, game, config, { fireEvents });
  await gladys.publishChangedStates(buildStates(gladys, game, results), {
    heartbeat: HEARTBEAT_MS,
  });
  return results;
}

/**
 * The blueprint of a game device (see ./index.js for the shape).
 */
export function createGameBlueprint(game) {
  return {
    key: game.key,
    game,

    // Scene triggers the games fire (checked against the manifest by the tests).
    sceneTriggers: [NEW_DRAW_TRIGGER, GRID_WON_TRIGGER],

    deviceExternalId(gladys) {
      return gameIds(gladys, game).device;
    },

    buildDevice(gladys) {
      const ids = gameIds(gladys, game);
      return {
        name: `${game.name} (FDJ)`,
        external_id: ids.device,
        // Gladys polls once a minute at most; the user's refresh interval is
        // applied by the poll dispatcher (createPoller in ./index.js).
        should_poll: true,
        poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
        features: [
          textFeature('Last draw', ids.feature(FEATURE.COMBINATION)),
          textFeature('Last draw date', ids.feature(FEATURE.DRAW_DATE)),
          textFeature('Next draw', ids.feature(FEATURE.NEXT_DRAW_DATE)),
          amountFeature('Next jackpot', ids.feature(FEATURE.NEXT_JACKPOT)),
          textFeature('My grid rank', ids.feature(FEATURE.GRID_RANK)),
          amountFeature('My grid gain', ids.feature(FEATURE.GRID_GAIN)),
        ],
      };
    },

    async onPoll(gladys, config) {
      logger.debug(`Polling the ${game.name} results...`);
      await updateGame(gladys, game, config);
    },
  };
}
