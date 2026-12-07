// -----------------------------------------------------------------------------
// Scene actions (SDK v0.14+, Gladys 5.1+).
//
// Each action is declared in the manifest `scene_actions` field (key, label,
// `fields`, scalar `outputs`) and handled here, keyed by that same `key`;
// index.js registers every entry with `gladys.onSceneAction(key, ...)`.
//
// Scene TRIGGERS are the other direction ("a new draw is out"): they are
// fired by the poll, see src/results.js.
//
// The rules that matter:
//   - `fields` arrive RESOLVED: scene variables substituted, defaults applied,
//     validated by the core;
//   - resolve an object of the declared `outputs` (scalars only); keys not
//     declared in the manifest are dropped by the core;
//   - throwing fails THIS action only: the scene logs it and continues;
//   - never fire a scene event as a consequence of a received action: a
//     scene bound to that event would loop through the integration (hence
//     `fireEvents: false`).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { formatCombination, getGame } from './games.js';
import { checkGrid, parseGrid } from './grid.js';
import { updateGame } from './devices/game.js';
import { resultsOf } from './results.js';
import { isoDay, isoDayTime } from './format.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the latest results of a game now, and hand them to the next actions
  // of the scene ("say the Loto numbers", "notify me of the jackpot").
  async get_results(gladys, { fields, config }) {
    const game = getGame(fields.game);
    logger.info(`Scene action get_results <- ${game.key}`);
    const { last, next, grid } = await updateGame(gladys, game, config, { fireEvents: false });
    return {
      combination: last ? formatCombination(last.numbers, last.bonus) : '',
      draw_date: last ? isoDay(last.date) : '',
      jackpot_winners: last?.jackpotWinners ?? 0,
      next_draw_date: next ? isoDayTime(next.date) : '',
      next_jackpot: next?.jackpot ?? 0,
      grid_rank: grid?.rank ?? '',
      grid_gain: grid?.gain ?? 0,
    };
  },

  // Check any grid against the last draw of a game: a grid typed in the
  // scene, or one coming from a previous action.
  async check_grid(gladys, { fields, config }) {
    const game = getGame(fields.game);
    logger.info(`Scene action check_grid <- ${game.key}`);
    // A malformed grid throws: the scene logs why and goes on.
    const grid = parseGrid(game, fields.grid);
    const { last } = await resultsOf(gladys, game, config);
    if (!last) {
      throw new Error(`No ${game.name} draw to check the grid against`);
    }
    const result = checkGrid(game, grid, last);
    return {
      won: result.won,
      rank: result.rank ?? '',
      gain: result.gain ?? 0,
      matched_numbers: result.matchedNumbers,
      matched_bonus: result.matchedBonus,
      draw_date: isoDay(last.date),
    };
  },
};
