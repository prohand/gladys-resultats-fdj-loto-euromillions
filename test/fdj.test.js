import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/games.js';
import { FDJ_DRAWS_URL, fetchGameResults, parseDraw, parseNextDraw } from '../src/fdj.js';
import { FIXTURES, mockFdj, withoutShares } from './helpers.js';

const { loto, euromillions } = GAMES;

test('a Loto draw reads its numbers sorted, its Chance number and its prize table', () => {
  const draw = parseDraw(loto, FIXTURES.loto.last[0]);
  assert.equal(draw.game, 'loto');
  assert.equal(draw.name, 'Loto');
  assert.deepEqual(draw.numbers, [3, 5, 20, 28, 31]);
  assert.deepEqual(draw.bonus, [9]);
  assert.equal(draw.date, '2026-12-05T20:55:00.000+01:00');
  assert.equal(draw.jackpot, 2_000_000);
  assert.equal(draw.joker, '9364002');
  // Nine ranks: the raffle and the second draw are not the grid's ranks.
  assert.deepEqual(
    draw.ranks.map((rank) => rank.name),
    ['5 + Chance', '5', '4 + Chance', '4', '3 + Chance', '3', '2 + Chance', '2', '0/1 + Chance'],
  );
  // Amounts in euros, winners counted over every currency (as fdj.fr does).
  assert.deepEqual(draw.ranks[0], { name: '5 + Chance', winners: 2, amount: 1_000_000 });
  assert.deepEqual(draw.ranks[4], { name: '3 + Chance', winners: 3222, amount: 37.7 });
  assert.equal(draw.jackpotWinners, 2);
});

test('an EuroMillions draw reads its stars and the winners across Europe', () => {
  const draw = parseDraw(euromillions, FIXTURES.euromillions.last[0]);
  assert.deepEqual(draw.numbers, [2, 10, 16, 36, 50]);
  assert.deepEqual(draw.bonus, [9, 10]);
  assert.equal(draw.myMillion, 'UC 837 8764');
  assert.equal(draw.ranks.length, 13);
  assert.deepEqual(draw.ranks[0], { name: '5+2', winners: 0, amount: 0 });
  assert.deepEqual(draw.ranks[1], { name: '5+1', winners: 4, amount: 275_327.2 });
  assert.equal(draw.jackpot, 130_000_000);
  assert.equal(draw.jackpotWinners, 0);
});

test('a draw without its prize table yet has no ranks', () => {
  const draw = parseDraw(loto, withoutShares(FIXTURES.loto.last)[0]);
  assert.deepEqual(draw.numbers, [3, 5, 20, 28, 31]);
  assert.deepEqual(draw.ranks, []);
  assert.equal(draw.jackpotWinners, null);
});

test('the next draw reads its date and the jackpot at stake', () => {
  assert.deepEqual(parseNextDraw(euromillions, FIXTURES.euromillions.next[0]), {
    id: FIXTURES.euromillions.next[0].id,
    game: 'euromillions',
    name: 'EuroMillions',
    date: '2026-12-08T21:45:00.000+01:00',
    wageringEndsAt: '2026-12-08T20:15:00.000+01:00',
    jackpot: 140_000_000,
  });
  // The Loto announces a guaranteed amount rather than an estimate.
  assert.equal(parseNextDraw(loto, FIXTURES.loto.next[0]).jackpot, 2_000_000);
});

test('a special Loto draw is named after it', () => {
  const raw = { ...FIXTURES.loto.next[0], game_external_id: 'draw-15' };
  assert.equal(parseNextDraw(loto, raw).name, 'Grand Loto');
});

test('fetchGameResults asks the last drawn and the next draw of the game', async (t) => {
  const fetchMock = mockFdj(t);
  const { last, next } = await fetchGameResults(loto);
  assert.equal(last.id, FIXTURES.loto.last[0].id);
  assert.equal(next.id, FIXTURES.loto.next[0].id);
  const urls = fetchMock.mock.calls.map((call) => new URL(call.arguments[0]));
  assert.equal(urls.length, 2);
  for (const url of urls) {
    assert.equal(`${url.origin}${url.pathname}`, FDJ_DRAWS_URL);
    // Loto, Super Loto and Grand Loto share the same grid.
    assert.equal(url.searchParams.get('game_name'), 'loto,superloto,grandloto');
  }
});

test('fetchGameResults skips a closed draw whose numbers are not out yet', async (t) => {
  const pending = { ...FIXTURES.loto.last[0], id: '9999', results: [], shares: [] };
  mockFdj(t, { ...FIXTURES, loto: { ...FIXTURES.loto, last: [pending, ...FIXTURES.loto.last] } });
  const { last } = await fetchGameResults(loto);
  assert.equal(last.id, FIXTURES.loto.last[0].id);
});

test('fetchGameResults fails on an HTTP error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 503 }));
  await assert.rejects(fetchGameResults(loto), /HTTP 503/);
});

test('fetchGameResults fails on an unexpected answer', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({}) }));
  await assert.rejects(fetchGameResults(euromillions), /unexpected answer/);
});
