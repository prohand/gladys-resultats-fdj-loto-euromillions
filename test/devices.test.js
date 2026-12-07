import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { FEATURE, NO_RANK, gameIds } from '../src/devices/game.js';
import { GAMES } from '../src/games.js';
import { normalizeConfig } from '../src/config.js';
import { FIXTURES, freshResults, mockFdj, withoutShares } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const blueprintOf = (key) => DEVICE_BLUEPRINTS.find((bp) => bp.key === key);

beforeEach(freshResults);

test('one device per game', () => {
  assert.deepEqual(
    DEVICE_BLUEPRINTS.map((bp) => bp.key),
    ['loto', 'euromillions'],
  );
});

test('Gladys accepts the discovery payload', async () => {
  // The SDK fake checks the payload like the host API does: external_id
  // prefix, known category/type/unit, poll_frequency, feature columns... A
  // refusal is a 400 for the WHOLE list.
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(buildDiscoveredDevices(fresh, config));
  assert.equal(fresh.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  // Gladys stores these columns NOT NULL: a missing one fails only when the
  // user clicks "Add", with an HTTP 422.
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name ?? feature.external_id}`;
      assert.ok(typeof feature.name === 'string' && feature.name.length > 0, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min must be a finite number`);
      assert.ok(Number.isFinite(feature.max), `${where}: max must be a finite number`);
      assert.ok(feature.min <= feature.max, `${where}: min must not exceed max`);
      assert.equal(feature.read_only, true, `${where}: results are read-only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the external ids are built from the game, and stay the same', () => {
  // External ids are forever: a change would orphan the user's devices.
  const ids = buildDiscoveredDevices(gladys, config).map((device) => device.external_id);
  assert.deepEqual(ids, [
    'ext:test-integration:game:loto',
    'ext:test-integration:game:euromillions',
  ]);
  assert.deepEqual(
    blueprintOf('loto')
      .buildDevice(gladys, config)
      .features.map((feature) => feature.external_id.split(':').at(-1)),
    Object.values(FEATURE),
  );
});

test('the game devices are polled every minute', () => {
  for (const bp of DEVICE_BLUEPRINTS) {
    const device = bp.buildDevice(gladys, config);
    assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(device.should_poll, true, 'the older cores poll only with should_poll');
  }
});

test('findBlueprintByDevice routes an external_id back to its game', () => {
  for (const bp of DEVICE_BLUEPRINTS) {
    assert.equal(findBlueprintByDevice(gladys, { external_id: bp.deviceExternalId(gladys) }), bp);
  }
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'does-not-exist' }), undefined);
});

test('a poll publishes the last draw, the next draw and the jackpot', async (t) => {
  mockFdj(t);
  const fresh = createFakeGladys();
  await blueprintOf('loto').onPoll(fresh, config);
  const ids = gameIds(fresh, GAMES.loto);
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.COMBINATION)), '3 5 20 28 31 + 9');
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.DRAW_DATE)), '2026-12-05');
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.NEXT_DRAW_DATE)), '2026-12-07 20:55');
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.NEXT_JACKPOT)), 2_000_000);
  // No grid configured: nothing to say about it.
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.GRID_GAIN)), undefined);
});

test('a poll publishes the rank and the gain of the configured grid', async (t) => {
  mockFdj(t);
  const fresh = createFakeGladys();
  const withGrid = normalizeConfig({ euromillions_grid: '2 10 16 36 50 + 9 12' });
  await blueprintOf('euromillions').onPoll(fresh, withGrid);
  const ids = gameIds(fresh, GAMES.euromillions);
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.COMBINATION)), '2 10 16 36 50 + 9 10');
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.GRID_RANK)), '5+1');
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.GRID_GAIN)), 275_327.2);
});

test('a losing grid publishes no rank and a zero gain', async (t) => {
  mockFdj(t);
  const fresh = createFakeGladys();
  await blueprintOf('loto').onPoll(fresh, normalizeConfig({ loto_grid: '1 2 4 6 7 + 1' }));
  const ids = gameIds(fresh, GAMES.loto);
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.GRID_RANK)), NO_RANK);
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.GRID_GAIN)), 0);
});

test('the grid states wait for the prize table', async (t) => {
  mockFdj(t, {
    ...FIXTURES,
    loto: { ...FIXTURES.loto, last: withoutShares(FIXTURES.loto.last) },
  });
  const fresh = createFakeGladys();
  await blueprintOf('loto').onPoll(fresh, normalizeConfig({ loto_grid: '3 5 20 28 31 + 9' }));
  const ids = gameIds(fresh, GAMES.loto);
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.COMBINATION)), '3 5 20 28 31 + 9');
  assert.equal(fresh.fake.lastState(ids.feature(FEATURE.GRID_RANK)), undefined);
});

test('an unchanged result is not published again', async (t) => {
  mockFdj(t);
  const fresh = createFakeGladys();
  await blueprintOf('loto').onPoll(fresh, config);
  const published = fresh.fake.states.length;
  await blueprintOf('loto').onPoll(fresh, config);
  assert.equal(fresh.fake.states.length, published);
});

test('the poller reads the results at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  mockFdj(t);
  const fresh = createFakeGladys();
  const pollDevice = createPoller();
  const loto = { external_id: blueprintOf('loto').deviceExternalId(fresh) };
  const everyTenMinutes = normalizeConfig({ refresh_minutes: 10 });

  assert.equal(await pollDevice(fresh, loto, everyTenMinutes), true, 'the first poll reads');
  for (let minute = 1; minute < 10; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await pollDevice(fresh, loto, everyTenMinutes), false, `skipped at ${minute} min`);
  }
  // Gladys' tick may land a little early: the read is still due.
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await pollDevice(fresh, loto, everyTenMinutes), true, 'read again at 10 min');
});

test('the poller retries a failed read at the next poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const fresh = createFakeGladys();
  const pollDevice = createPoller();
  const euro = { external_id: blueprintOf('euromillions').deviceExternalId(fresh) };
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('network down');
  });
  await assert.rejects(pollDevice(fresh, euro, config), /network down/);

  globalThis.fetch.mock.restore();
  mockFdj(t);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(fresh, euro, config), true, 'not delayed by the failure');
});

test('the poller ignores an unknown device', async () => {
  const pollDevice = createPoller();
  assert.equal(await pollDevice(gladys, { external_id: 'does-not-exist' }, config), false);
});
