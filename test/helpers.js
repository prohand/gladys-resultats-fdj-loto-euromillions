// -----------------------------------------------------------------------------
// Test helpers: the FDJ API, played from recorded answers (test/fixtures/),
// so the tests never touch the network.
// -----------------------------------------------------------------------------

import { readFileSync } from 'node:fs';
import { resetResults } from '../src/results.js';
import { createStateStore } from '../src/state.js';

const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));

// Real answers of the FDJ API (December 2026): the last drawn draw of each
// game with its prize table, and the next open draw.
export const FIXTURES = {
  loto: { last: fixture('loto-last'), next: fixture('loto-next') },
  euromillions: { last: fixture('euromillions-last'), next: fixture('euromillions-next') },
};

const clone = (value) => structuredClone(value);

/**
 * Answer the FDJ requests from `answers` (defaults: FIXTURES), by game and
 * by direction (last drawn: sort desc, next: sort asc). Returns the mock, its
 * `calls` list the requested URLs.
 */
export function mockFdj(t, answers = FIXTURES) {
  return t.mock.method(globalThis, 'fetch', async (url) => {
    const params = new URL(url).searchParams;
    const game = params.get('game_name').startsWith('loto') ? 'loto' : 'euromillions';
    const which = params.get('sort') === 'planned_at:desc' ? 'last' : 'next';
    return { ok: true, status: 200, json: async () => clone(answers[game][which]) };
  });
}

/** A draw answer of another id: the next draw is out. */
export function withDrawId(draws, id) {
  return draws.map((draw, index) => (index === 0 ? { ...draw, id } : draw));
}

/** A draw answer without its prize table yet (the minutes after a draw). */
export function withoutShares(draws) {
  return draws.map(({ shares: _shares, european_shares: _european, ...draw }) => draw);
}

/** Fresh results cache and an in-memory state store (no /data in tests). */
export function freshResults() {
  resetResults(createStateStore(null));
}
