import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { freshResults, mockFdj } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ loto_grid: '3 5 20 40 41 + 9' });

const declarationOf = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

beforeEach(freshResults);

// Outputs are scalars, and only the declared ones reach the scene.
function assertDeclaredOutputs(key, outputs) {
  const declared = declarationOf('scene_actions', key).outputs;
  assert.deepEqual(Object.keys(outputs).sort(), keysOf(declared).sort());
  for (const { key: outputKey, type } of declared) {
    assert.equal(typeof outputs[outputKey], type, `${key}.${outputKey} must be a ${type}`);
  }
}

test('get_results returns the last draw, the next jackpot and the grid outcome', async (t) => {
  mockFdj(t);
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.get_results(gladys, { fields: { game: 'loto' }, config });
  assertDeclaredOutputs('get_results', outputs);
  assert.deepEqual(outputs, {
    combination: '3 5 20 28 31 + 9',
    draw_date: '2026-12-05',
    jackpot_winners: 2,
    next_draw_date: '2026-12-07 20:55',
    next_jackpot: 2_000_000,
    grid_rank: '3 + Chance',
    grid_gain: 37.7,
  });
  assert.deepEqual(gladys.fake.sceneEvents, [], 'an action never fires a scene event');
  assert.ok(gladys.fake.states.length > 0, 'the device states follow');
});

test('check_grid checks any grid against the last draw', async (t) => {
  mockFdj(t);
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.check_grid(gladys, {
    fields: { game: 'euromillions', grid: '2 10 16 36 50 + 9 12' },
    config,
  });
  assertDeclaredOutputs('check_grid', outputs);
  assert.deepEqual(outputs, {
    won: true,
    rank: '5+1',
    gain: 275_327.2,
    matched_numbers: 5,
    matched_bonus: 1,
    draw_date: '2026-12-04',
  });

  const lost = await SCENE_ACTIONS.check_grid(gladys, {
    fields: { game: 'euromillions', grid: '1 3 4 5 6 + 1 2' },
    config,
  });
  assert.equal(lost.won, false);
  assert.equal(lost.rank, '');
  assert.equal(lost.gain, 0);
  assert.deepEqual(gladys.fake.sceneEvents, []);
});

test('check_grid reuses the results already read', async (t) => {
  const fetchMock = mockFdj(t);
  const gladys = createFakeGladys();
  const fields = { game: 'loto', grid: '3 5 20 28 31 + 9' };
  await SCENE_ACTIONS.check_grid(gladys, { fields, config });
  await SCENE_ACTIONS.check_grid(gladys, { fields, config });
  assert.equal(fetchMock.mock.callCount(), 2, 'one read (last + next draw), then the cache');
});

test('a malformed grid or an unknown game fails the action with a reason', async (t) => {
  mockFdj(t);
  const gladys = createFakeGladys();
  await assert.rejects(
    SCENE_ACTIONS.check_grid(gladys, { fields: { game: 'loto', grid: '1 2 3' }, config }),
    /Numbers: 5 expected/,
  );
  await assert.rejects(
    SCENE_ACTIONS.get_results(gladys, { fields: { game: 'keno' }, config }),
    /Unknown game "keno"/,
  );
});

test('the game options of the scene declarations are the games the code knows', () => {
  for (const declaration of [
    ...manifest.scene_actions,
    ...manifest.scene_triggers,
    ...manifest.widgets.map((widget) => ({ fields: widget.settings })),
  ]) {
    const field = declaration.fields.find((entry) => entry.key === 'game');
    assert.deepEqual(
      field.options.map((option) => option.value),
      ['loto', 'euromillions'],
    );
  }
});
