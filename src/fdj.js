// -----------------------------------------------------------------------------
// FDJ draw results client.
//
// The results come from the public endpoint fdj.fr itself reads its results
// pages from (no account, no key): one request for the last drawn draw, with
// its results and prize table ("shares"), one for the next open draw, with its
// announced jackpot. The raw payloads are turned into small plain objects
// here, so the rest of the code never touches the API format.
//
// Node 22+ provides `fetch` natively: no dependency needed.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'fdj' });

export const FDJ_DRAWS_URL = 'https://www.sto.api.fdj.fr/anonymous/service-draw-info/v3/draws';

// Results page of each game on fdj.fr, linked from the widget and the docs.
export const FDJ_RESULTS_URLS = {
  loto: 'https://www.fdj.fr/jeux-de-tirage/loto/resultats',
  euromillions: 'https://www.fdj.fr/jeux-de-tirage/euromillions-my-million/resultats',
};

const REQUEST_TIMEOUT_MS = 15_000;
// The last few draws: a draw can be listed (wagering closed) a little before
// its numbers are, the most recent one WITH results is the one to show.
const LAST_DRAWS_PAGE_SIZE = 3;

const EUR = 'EUR';

// API amounts are integers with a decimal `scale` (100000000, scale 2 = 1 M€).
function toEuros(amounts) {
  const eur = (amounts ?? []).find((amount) => amount.currency === EUR);
  if (!eur) {
    return null;
  }
  const value = eur.value ?? eur.amount;
  return Number.isFinite(value) ? value / 10 ** (eur.scale ?? 0) : null;
}

function numbersOf(raw, type) {
  const result = (raw.results ?? []).find((entry) => entry.type === type);
  return (result?.numbers ?? []).map(Number).filter(Number.isFinite);
}

function textOf(raw, type) {
  const result = (raw.results ?? []).find((entry) => entry.type === type);
  return result?.numbers?.join(', ') || null;
}

const ascending = (a, b) => a - b;

/**
 * The prize table of a draw: one row per rank of the main draw, best first.
 * `winners` counts every winning grid (EuroMillions: across Europe, as fdj.fr
 * shows it), `amount` is the prize of one grid, in euros.
 */
function parseRanks(raw) {
  const regular = (raw.shares ?? []).find((share) => share.winset_id === 0);
  const european = (raw.european_shares ?? []).find((share) => share.winset_id === 0);
  return (regular?.prize_levels ?? [])
    .filter((level) => !level.promotional && level.division_name !== 'Raffle')
    .map((level) => {
      const boards = level.winning_boards ?? [];
      const europeanLevel = european?.prize_levels?.find(
        (entry) => entry.division_id === level.division_id,
      );
      return {
        name: level.division_name,
        winners: europeanLevel?.count ?? boards.reduce((sum, board) => sum + (board.count ?? 0), 0),
        amount: toEuros(boards) ?? 0,
      };
    });
}

/**
 * Turn one draw of the API into the plain object the integration works with.
 * `numbers` and `bonus` are empty while the draw has no results yet, `ranks`
 * while its prize table is not published yet (a few minutes after the draw).
 */
export function parseDraw(game, raw) {
  const ranks = parseRanks(raw);
  const top = ranks[0];
  return {
    id: String(raw.id),
    game: game.key,
    name: game.variants[raw.game_external_id] ?? game.name,
    date: raw.planned_at,
    numbers: numbersOf(raw, game.mainResultType).sort(ascending),
    bonus: numbersOf(raw, game.bonusResultType).sort(ascending),
    ranks,
    // The jackpot at stake, as announced (a won Loto jackpot is shared by its
    // winners: their prize is the top row of `ranks`).
    jackpot: toEuros(raw.estimated_jackpot) ?? toEuros(raw.guaranteed_amounts),
    jackpotWinners: top ? top.winners : null,
    // Game-specific extras, shown as is when the API has them.
    joker: textOf(raw, 'joker'),
    myMillion: textOf(raw, 'mymillion'),
  };
}

/**
 * The announced next draw: its date and the jackpot at stake.
 */
export function parseNextDraw(game, raw) {
  return {
    id: String(raw.id),
    game: game.key,
    name: game.variants[raw.game_external_id] ?? game.name,
    date: raw.planned_at,
    wageringEndsAt: raw.wagering_ends_at ?? null,
    jackpot: toEuros(raw.estimated_jackpot) ?? toEuros(raw.guaranteed_amounts),
  };
}

async function requestDraws(params) {
  const url = `${FDJ_DRAWS_URL}?${new URLSearchParams(params)}`;
  logger.debug('FDJ request ->', url);
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`FDJ results HTTP ${response.status}`);
  }
  const body = await response.json();
  if (!Array.isArray(body)) {
    throw new Error('FDJ results: unexpected answer');
  }
  return body;
}

/**
 * Last drawn draw of a game (results and prize table) and its next draw.
 * @returns {Promise<{ last: object | null, next: object | null }>}
 */
export async function fetchGameResults(game) {
  const [lastDraws, nextDraws] = await Promise.all([
    requestDraws({
      game_name: game.apiGameNames,
      include: 'results,shares',
      sort: 'planned_at:desc',
      to_planned_at: 'now',
      page: '0',
      size: String(LAST_DRAWS_PAGE_SIZE),
    }),
    requestDraws({
      game_name: game.apiGameNames,
      sort: 'planned_at:asc',
      from_planned_at: 'now',
      page: '0',
      size: '1',
    }),
  ]);
  const last = lastDraws
    .map((raw) => parseDraw(game, raw))
    .find((draw) => draw.numbers.length === game.numbers.count);
  return {
    last: last ?? null,
    next: nextDraws[0] ? parseNextDraw(game, nextDraws[0]) : null,
  };
}
