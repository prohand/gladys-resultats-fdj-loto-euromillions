import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/games.js';
import { parseDraw } from '../src/fdj.js';
import { checkGrid, parseGrid, parseGridOrNull } from '../src/grid.js';
import { FIXTURES, withoutShares } from './helpers.js';

const { loto, euromillions } = GAMES;
// Loto of 2026-12-05: 3 5 20 28 31 + 9. EuroMillions of 2026-12-04: 2 10 16 36 50 + 9 10.
const lotoDraw = parseDraw(loto, FIXTURES.loto.last[0]);
const euroDraw = parseDraw(euromillions, FIXTURES.euromillions.last[0]);

test('a grid reads with any separator, sorted', () => {
  const expected = { numbers: [3, 5, 20, 28, 31], bonus: [9] };
  assert.deepEqual(parseGrid(loto, '31 28 20 5 3 + 9'), expected);
  assert.deepEqual(parseGrid(loto, '3-5-20-28-31 / 9'), expected);
  assert.deepEqual(parseGrid(loto, '3,5,20,28,31,9'), expected, 'no separator: bonus last');
  assert.deepEqual(parseGrid(euromillions, '2 10 16 36 50 + 10 9'), {
    numbers: [2, 10, 16, 36, 50],
    bonus: [9, 10],
  });
});

test('an invalid grid says what is wrong', () => {
  assert.throws(() => parseGrid(loto, ''), /Empty grid/);
  assert.throws(() => parseGrid(loto, '1 2 3 4 + 5'), /Numbers: 5 expected, 4 given/);
  assert.throws(() => parseGrid(loto, '1 2 3 4 50 + 5'), /between 1 and 49/);
  assert.throws(() => parseGrid(loto, '1 2 3 4 4 + 5'), /the same value twice/);
  assert.throws(() => parseGrid(loto, '1 2 3 4 5 + 11'), /Bonus: between 1 and 10/);
  assert.throws(() => parseGrid(euromillions, '1 2 3 4 5 + 1'), /Bonus: 2 expected/);
  assert.throws(() => parseGrid(euromillions, '1 2 3 4 5 + 1 13'), /between 1 and 12/);
});

test('parseGridOrNull turns an empty or invalid config value into null', () => {
  assert.equal(parseGridOrNull(loto, ''), null);
  assert.equal(parseGridOrNull(loto, 'my numbers'), null);
  assert.deepEqual(parseGridOrNull(loto, '3 5 20 28 31 + 9').bonus, [9]);
});

test('the Loto jackpot grid wins rank 5 + Chance', () => {
  const result = checkGrid(loto, parseGrid(loto, '3 5 20 28 31 + 9'), lotoDraw);
  assert.deepEqual(result, {
    matchedNumbers: 5,
    matchedBonus: 1,
    won: true,
    rank: '5 + Chance',
    gain: 1_000_000,
  });
});

test('Loto ranks: 3 numbers + Chance, 2 numbers, the Chance number alone, nothing', () => {
  const check = (text) => checkGrid(loto, parseGrid(loto, text), lotoDraw);
  assert.deepEqual(
    [check('3 5 20 40 41 + 9').rank, check('3 5 20 40 41 + 9').gain],
    ['3 + Chance', 37.7],
  );
  assert.deepEqual([check('3 5 40 41 42 + 1').rank, check('3 5 40 41 42 + 1').gain], ['2', 3.8]);
  assert.deepEqual(
    [check('3 40 41 42 43 + 9').rank, check('3 40 41 42 43 + 9').gain],
    ['0/1 + Chance', 2.2],
  );
  const lost = check('3 40 41 42 43 + 1');
  assert.equal(lost.won, false);
  assert.equal(lost.rank, null);
  assert.equal(lost.gain, 0);
});

test('EuroMillions ranks: 5+1, 1+2, and 1+1 which wins nothing', () => {
  const check = (text) => checkGrid(euromillions, parseGrid(euromillions, text), euroDraw);
  const fivePlusOne = check('2 10 16 36 50 + 9 12');
  assert.equal(fivePlusOne.rank, '5+1');
  assert.equal(fivePlusOne.gain, 275_327.2);
  assert.equal(check('2 20 21 22 23 + 9 10').rank, '1+2');
  const lost = check('2 20 21 22 23 + 9 12');
  assert.equal(lost.won, false);
  assert.equal(lost.gain, 0);
});

test('before the prize table, the rank is known but not the gain', () => {
  const pending = parseDraw(loto, withoutShares(FIXTURES.loto.last)[0]);
  const won = checkGrid(loto, parseGrid(loto, '3 5 20 40 41 + 9'), pending);
  assert.equal(won.rank, '3 + Chance');
  assert.equal(won.gain, null);
  const lost = checkGrid(loto, parseGrid(loto, '3 40 41 42 43 + 1'), pending);
  assert.equal(lost.won, false);
  assert.equal(lost.gain, null);
});
