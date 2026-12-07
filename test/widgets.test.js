import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { DRAW_RESULTS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { FIXTURES, freshResults, mockFdj, withoutShares } from './helpers.js';

const config = normalizeConfig({
  loto_grid: '3 5 20 40 41 + 9',
  euromillions_grid: '1 3 4 5 6 + 1 2',
});
const drawResults = WIDGETS[DRAW_RESULTS_WIDGET];

// What the SDK passes to onWidgetGet, plus the config index.js adds.
const getContent = (gladys, game, language = 'en', cfg = config) =>
  drawResults.get(gladys, { settings: { game }, language, units: 'metric', config: cfg });

const textsOf = (content, variant) =>
  content.components.filter((c) => c.type === 'text' && c.variant === variant);

beforeEach(freshResults);

for (const game of ['loto', 'euromillions']) {
  test(`the ${game} content is rendered exactly as sent`, async (t) => {
    mockFdj(t);
    // [] = nothing the core would drop, truncate or trim to the content budget.
    assert.deepEqual(validateWidgetContent(await getContent(createFakeGladys(), game)), []);
  });
}

test('the content shows the draw, the prize table and the grid outcome, in 4 languages', async (t) => {
  mockFdj(t);
  const content = await getContent(createFakeGladys(), 'loto');
  const [heading] = textsOf(content, 'heading');
  const [body] = textsOf(content, 'body');
  assert.deepEqual(Object.keys(heading.text), ['en', 'fr', 'de', 'es']);
  assert.equal(heading.text.fr, 'Loto · 5 déc. 2026');
  assert.match(body.text.en, /^3 5 20 28 31 \+ 9\nJoker\+ 9364002\n/);
  assert.match(body.text.fr, /Ma grille 3 5 20 40 41 \+ 9 : |Ma grille 3 5 20 40 41 \+ 9: /);
  assert.match(body.text.fr, /rang 3 \+ Chance, 37,70\s€/);

  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items.length, 9);
  assert.equal(status.items[0].label, '5 + Chance');
  assert.match(status.items[0].value.en, /€1,000,000 · 2 winners/);
  const mine = status.items.find((item) => item.color === 'success');
  assert.equal(mine.label, '3 + Chance', 'the rank of the grid stands out');
});

test('the EuroMillions prize table is capped to the 10 best ranks', async (t) => {
  mockFdj(t);
  const content = await getContent(createFakeGladys(), 'euromillions', 'fr');
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items.length, 10);
  assert.equal(status.items[0].value.fr, 'aucun gagnant');
});

test('before the prize table, the grid outcome says it is coming', async (t) => {
  mockFdj(t, { ...FIXTURES, loto: { ...FIXTURES.loto, last: withoutShares(FIXTURES.loto.last) } });
  const content = await getContent(createFakeGladys(), 'loto');
  assert.deepEqual(validateWidgetContent(content), []);
  assert.match(textsOf(content, 'body')[0].text.en, /prizes coming soon/);
  assert.equal(
    content.components.find((c) => c.type === 'status'),
    undefined,
  );
});

test('a game without results shows an empty state', async (t) => {
  mockFdj(t, { ...FIXTURES, euromillions: { last: [], next: [] } });
  const content = await getContent(createFakeGladys(), 'euromillions');
  assert.deepEqual(validateWidgetContent(content), []);
  assert.match(textsOf(content, 'body')[0].text.en, /not available yet/);
});

test('the live tiles reference features the integration publishes', async (t) => {
  mockFdj(t);
  const gladys = createFakeGladys();
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((device) =>
      device.features.map((feature) => feature.external_id),
    ),
  );
  for (const game of ['loto', 'euromillions']) {
    const liveTiles = (await getContent(gladys, game)).components.filter((c) => c.device_feature);
    assert.ok(liveTiles.length > 0, 'the jackpot follows the published state');
    for (const tile of liveTiles) {
      assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
    }
  }
});

test('the refresh button reads the results again, without scene events', async (t) => {
  const fetchMock = mockFdj(t);
  const gladys = createFakeGladys();
  const buttons = (await getContent(gladys, 'loto')).components.filter(
    (c) => c.type === 'button' && c.action,
  );
  assert.equal(buttons.length, 1);
  const message = await drawResults.action(gladys, {
    actionKey: buttons[0].action.key,
    params: buttons[0].action.params,
    settings: { game: 'loto' },
    config,
  });
  assert.equal(message.en, 'Results refreshed.');
  assert.ok(Object.values(message).every((text) => text.length <= 200));
  assert.equal(fetchMock.mock.callCount(), 4, 'the widget read, then the refresh');
  assert.deepEqual(gladys.fake.sceneEvents, []);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    drawResults.action(createFakeGladys(), {
      actionKey: 'unknown',
      params: {},
      settings: {},
      config,
    }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
