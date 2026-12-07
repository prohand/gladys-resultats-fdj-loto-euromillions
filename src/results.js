// -----------------------------------------------------------------------------
// The latest results of each game, and the scene events they fire.
//
// One refresh = one read of the FDJ API for a game, kept in memory for the
// widget and the scene actions, and compared with what was seen before:
//   - a draw never seen fires `new_draw` (its numbers are out);
//   - once its prize table is out, the user's grid is checked against it, and
//     a winning grid fires `grid_won`.
// One event per draw, never one per poll: the ids already handled are kept
// in the state store (src/state.js), across restarts.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { fetchGameResults } from './fdj.js';
import { formatCombination } from './games.js';
import { checkGrid, parseGridOrNull } from './grid.js';
import { gridTextOf } from './config.js';
import { createStateStore, DEFAULT_STATE_FILE } from './state.js';
import { isoDay } from './format.js';

const logger = createLogger({ name: 'results' });

// Scene trigger keys, as declared in the manifest `scene_triggers` field. Keys
// are forever: scenes store them.
export const NEW_DRAW_TRIGGER = 'new_draw';
export const GRID_WON_TRIGGER = 'grid_won';

const cache = new Map();
let store;

function stateStore() {
  store ??= createStateStore(process.env.FDJ_STATE_FILE ?? DEFAULT_STATE_FILE);
  return store;
}

/**
 * Replace the state store and forget the cached results (tests).
 */
export function resetResults(newStore = createStateStore(null)) {
  store = newStore;
  cache.clear();
}

/**
 * The results read last for a game: `{ last, next, grid, fetchedAt }`, or
 * `null` before the first read. `grid` is the check of the user's grid
 * against `last` (null without a valid grid).
 */
export function getResults(gameKey) {
  return cache.get(gameKey) ?? null;
}

/**
 * The user's grid of a game checked against its last draw, or `null`.
 */
export function checkUserGrid(game, config, last) {
  const grid = parseGridOrNull(game, gridTextOf(config, game.key));
  if (!grid || !last) {
    return null;
  }
  return {
    ...checkGrid(game, grid, last),
    combination: formatCombination(grid.numbers, grid.bonus),
  };
}

function newDrawData(game, draw) {
  // Flat, primitives only: the keys of the trigger's `fields` and `variables`.
  return {
    game: game.key,
    draw_name: draw.name,
    draw_date: isoDay(draw.date),
    combination: formatCombination(draw.numbers, draw.bonus),
    numbers: draw.numbers.join(' '),
    bonus: draw.bonus.join(' '),
    jackpot: draw.jackpot,
    jackpot_winners: draw.jackpotWinners,
  };
}

function gridWonData(game, draw, grid) {
  return {
    game: game.key,
    draw_date: isoDay(draw.date),
    combination: formatCombination(draw.numbers, draw.bonus),
    rank: grid.rank,
    gain: grid.gain,
    matched_numbers: grid.matchedNumbers,
    matched_bonus: grid.matchedBonus,
  };
}

async function fireSceneEvents(gladys, game, { last, grid }) {
  const seen = stateStore().get(game.key);
  if (seen.lastDrawId === undefined) {
    // First read ever (a fresh install): today's results are not news.
    stateStore().set(game.key, { lastDrawId: last.id, gridCheckedDrawId: last.id });
    return;
  }
  if (seen.lastDrawId !== last.id) {
    logger.info(`New ${game.name} draw ${last.id}: ${formatCombination(last.numbers, last.bonus)}`);
    await gladys.publishSceneEvent(NEW_DRAW_TRIGGER, newDrawData(game, last));
    stateStore().set(game.key, { lastDrawId: last.id });
  }
  // The grid is checked once per draw, when the prize table is out (gain
  // known), and against the grid configured at that moment.
  if (grid && grid.gain !== null && seen.gridCheckedDrawId !== last.id) {
    if (grid.won) {
      logger.info(`${game.name} grid won rank ${grid.rank} on draw ${last.id}`);
      await gladys.publishSceneEvent(GRID_WON_TRIGGER, gridWonData(game, last, grid));
    }
    stateStore().set(game.key, { gridCheckedDrawId: last.id });
  }
}

/**
 * Read the results of a game, remember them and fire the scene events (the
 * poll only: `fireEvents: false` leaves the news to the next poll).
 * Throws when the FDJ API cannot be read (the cached results stay).
 */
export async function refreshGame(gladys, game, config, { fireEvents = true } = {}) {
  const { last, next } = await fetchGameResults(game);
  const results = { last, next, grid: checkUserGrid(game, config, last), fetchedAt: new Date() };
  cache.set(game.key, results);
  if (last && fireEvents) {
    await fireSceneEvents(gladys, game, results);
  }
  return results;
}

/**
 * The cached results of a game, or a fresh read (without scene events) when
 * there are none yet.
 */
export async function resultsOf(gladys, game, config) {
  return getResults(game.key) ?? refreshGame(gladys, game, config, { fireEvents: false });
}

/**
 * Re-check the cached results against a new configuration (the user typed a
 * new grid): no request, no scene event.
 */
export function recheckGrids(games, config) {
  for (const game of games) {
    const results = cache.get(game.key);
    if (results) {
      cache.set(game.key, { ...results, grid: checkUserGrid(game, config, results.last) });
    }
  }
}
