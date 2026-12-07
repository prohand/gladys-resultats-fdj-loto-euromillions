import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { ACTIONS } from '../src/actions.js';
import { normalizeConfig } from '../src/config.js';
import { createConnectionReporter, FDJ_UNREACHABLE_MESSAGE } from '../src/status.js';
import { freshResults, mockFdj } from './helpers.js';

beforeEach(freshResults);

test('check_results shows the last draws in the 4 languages', async (t) => {
  mockFdj(t);
  const gladys = createFakeGladys();
  const message = await ACTIONS.check_results(gladys, { config: normalizeConfig() });
  assert.deepEqual(Object.keys(message), ['en', 'fr', 'de', 'es']);
  assert.equal(
    message.en,
    'Loto 2026-12-05: 3 5 20 28 31 + 9 · EuroMillions 2026-12-04: 2 10 16 36 50 + 9 10',
  );
  assert.deepEqual(gladys.fake.sceneEvents, [], 'a button never fires a scene event');
});

test('check_results says which configured grid is invalid, and why', async (t) => {
  mockFdj(t);
  const config = normalizeConfig({
    loto_grid: '31 28 20 5 3 + 9',
    euromillions_grid: '1 2 3 4 5 + 13 1',
  });
  const message = await ACTIONS.check_results(createFakeGladys(), { config });
  assert.match(message.fr, /Loto – votre grille 3 5 20 28 31 \+ 9: OK/);
  assert.match(message.fr, /EuroMillions – votre grille: invalide \(Bonus: between 1 and 12/);
});

test('check_results fails when the FDJ results cannot be read', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 500 }));
  await assert.rejects(
    ACTIONS.check_results(createFakeGladys(), { config: normalizeConfig() }),
    /HTTP 500/,
  );
});

test('the connection status is reported on change only', async () => {
  const gladys = createFakeGladys();
  const connection = createConnectionReporter(gladys);
  await connection.ok();
  await connection.ok();
  await connection.failed(new Error('down'));
  await connection.failed(new Error('down'));
  await connection.ok();
  assert.deepEqual(
    gladys.fake.connectionStatuses.map((status) => status.connected),
    [true, false, true],
  );
  assert.deepEqual(
    gladys.fake.connectionStatuses[1].message ?? gladys.fake.connectionStatuses[1].error_message,
    FDJ_UNREACHABLE_MESSAGE,
  );
  connection.reset();
  await connection.ok();
  assert.equal(gladys.fake.connectionStatuses.length, 4, 'reported again after a reset');
});
