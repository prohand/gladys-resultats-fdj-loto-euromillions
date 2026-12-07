import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { GAMES } from '../src/games.js';
import { normalizeConfig } from '../src/config.js';
import {
  GRID_WON_TRIGGER,
  NEW_DRAW_TRIGGER,
  getResults,
  recheckGrids,
  refreshGame,
  resetResults,
} from '../src/results.js';
import { createStateStore } from '../src/state.js';
import { FIXTURES, freshResults, mockFdj, withDrawId, withoutShares } from './helpers.js';

const { loto, euromillions } = GAMES;
const config = normalizeConfig();
const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

// The core keeps the trigger's `fields` keys (filters) and `variables` keys
// (exposed to the scene): any other key would be silently dropped.
function assertDeclaredData({ key, data }) {
  const trigger = manifest.scene_triggers.find((entry) => entry.key === key);
  const declared = [...trigger.fields, ...trigger.variables].map((entry) => entry.key);
  for (const [dataKey, value] of Object.entries(data)) {
    assert.ok(declared.includes(dataKey), `${key}: data.${dataKey} is not declared`);
    assert.ok(value === null || typeof value !== 'object', `${key}: data.${dataKey} is flat`);
  }
  const game = trigger.fields.find((field) => field.key === 'game');
  assert.ok(
    game.options.some((option) => option.value === data.game),
    'game is a filter option',
  );
}

// The Loto answers once the next draw (id 1111) is out.
const nextLoto = (draws = FIXTURES.loto.last) => ({
  ...FIXTURES,
  loto: { ...FIXTURES.loto, last: withDrawId(draws, '1111') },
});

beforeEach(freshResults);

test('the first read fires nothing: the results of the day are not news', async (t) => {
  mockFdj(t);
  const gladys = createFakeGladys();
  await refreshGame(gladys, loto, normalizeConfig({ loto_grid: '3 5 20 28 31 + 9' }));
  assert.deepEqual(gladys.fake.sceneEvents, []);
  assert.equal(getResults('loto').last.id, FIXTURES.loto.last[0].id);
});

test('a new draw fires new_draw once, with flat data', async (t) => {
  const gladys = createFakeGladys();
  const fetchMock = mockFdj(t);
  await refreshGame(gladys, loto, config);
  fetchMock.mock.restore();
  mockFdj(t, nextLoto());
  await refreshGame(gladys, loto, config);
  await refreshGame(gladys, loto, config);

  assert.equal(gladys.fake.sceneEvents.length, 1, 'one event per draw, not per poll');
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, NEW_DRAW_TRIGGER);
  assertDeclaredData(gladys.fake.sceneEvents[0]);
  assert.deepEqual(data, {
    game: 'loto',
    draw_name: 'Loto',
    draw_date: '2026-12-05',
    combination: '3 5 20 28 31 + 9',
    numbers: '3 5 20 28 31',
    bonus: '9',
    jackpot: 2_000_000,
    jackpot_winners: 2,
  });
});

test('a winning grid fires grid_won once the prize table is out', async (t) => {
  const gladys = createFakeGladys();
  const withGrid = normalizeConfig({ loto_grid: '3 5 20 40 41 + 9' });
  let fetchMock = mockFdj(t);
  await refreshGame(gladys, loto, withGrid);

  // The numbers are out, the prize table is not: new_draw only.
  fetchMock.mock.restore();
  fetchMock = mockFdj(t, nextLoto(withoutShares(FIXTURES.loto.last)));
  await refreshGame(gladys, loto, withGrid);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((event) => event.key),
    [NEW_DRAW_TRIGGER],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.jackpot_winners, null);

  // The prize table is out: grid_won, once.
  fetchMock.mock.restore();
  mockFdj(t, nextLoto());
  await refreshGame(gladys, loto, withGrid);
  await refreshGame(gladys, loto, withGrid);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((event) => event.key),
    [NEW_DRAW_TRIGGER, GRID_WON_TRIGGER],
  );
  assert.deepEqual(gladys.fake.sceneEvents[1].data, {
    game: 'loto',
    draw_date: '2026-12-05',
    combination: '3 5 20 28 31 + 9',
    rank: '3 + Chance',
    gain: 37.7,
    matched_numbers: 3,
    matched_bonus: 1,
  });
  assertDeclaredData(gladys.fake.sceneEvents[1]);
});

test('a losing grid fires no grid_won', async (t) => {
  const gladys = createFakeGladys();
  const withGrid = normalizeConfig({ euromillions_grid: '1 3 4 5 6 + 1 2' });
  const fetchMock = mockFdj(t);
  await refreshGame(gladys, euromillions, withGrid);
  fetchMock.mock.restore();
  mockFdj(t, {
    ...FIXTURES,
    euromillions: { ...FIXTURES.euromillions, last: withDrawId(FIXTURES.euromillions.last, '2') },
  });
  await refreshGame(gladys, euromillions, withGrid);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((event) => event.key),
    [NEW_DRAW_TRIGGER],
  );
});

test('a read without events leaves the news to the next poll', async (t) => {
  const gladys = createFakeGladys();
  const fetchMock = mockFdj(t);
  await refreshGame(gladys, loto, config);
  fetchMock.mock.restore();
  mockFdj(t, nextLoto());
  await refreshGame(gladys, loto, config, { fireEvents: false });
  assert.deepEqual(gladys.fake.sceneEvents, []);
  await refreshGame(gladys, loto, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('the draws already seen survive a restart', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'fdj-'));
  const file = join(dir, 'state.json');
  try {
    const gladys = createFakeGladys();
    resetResults(createStateStore(file));
    const fetchMock = mockFdj(t);
    await refreshGame(gladys, loto, config);
    fetchMock.mock.restore();
    mockFdj(t, nextLoto());
    await refreshGame(gladys, loto, config);
    assert.equal(JSON.parse(readFileSync(file, 'utf8')).loto.lastDrawId, '1111');

    // Restart: same draw, no second event.
    resetResults(createStateStore(file));
    await refreshGame(gladys, loto, config);
    assert.equal(gladys.fake.sceneEvents.length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a new grid is checked against the results already read, without a request', async (t) => {
  const fetchMock = mockFdj(t);
  await refreshGame(createFakeGladys(), loto, config);
  assert.equal(getResults('loto').grid, null);
  recheckGrids([loto, euromillions], normalizeConfig({ loto_grid: '3 5 20 28 31 + 9' }));
  assert.equal(getResults('loto').grid.rank, '5 + Chance');
  assert.equal(getResults('euromillions'), null, 'a game never read stays unread');
  assert.equal(fetchMock.mock.callCount(), 2);
});
