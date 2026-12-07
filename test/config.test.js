import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, gridTextOf } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps the grids the user typed, trimmed', () => {
  const config = normalizeConfig({ loto_grid: ' 3 5 20 28 31 + 9 ', euromillions_grid: null });
  assert.equal(config.loto_grid, '3 5 20 28 31 + 9');
  assert.equal(config.euromillions_grid, '');
  assert.equal(gridTextOf(config, 'loto'), '3 5 20 28 31 + 9');
  assert.equal(gridTextOf(config, 'euromillions'), '');
});

test('normalizeConfig coerces the refresh interval coming from a form', () => {
  const config = normalizeConfig({ refresh_minutes: '60' });
  assert.equal(config.refresh_minutes, 60);
  assert.equal(typeof config.refresh_minutes, 'number');
});

test('normalizeConfig keeps the refresh interval within its bounds', () => {
  assert.equal(normalizeConfig({ refresh_minutes: 1 }).refresh_minutes, 10);
  assert.equal(normalizeConfig({ refresh_minutes: 10_000 }).refresh_minutes, 720);
  assert.equal(
    normalizeConfig({ refresh_minutes: 'soon' }).refresh_minutes,
    DEFAULT_CONFIG.refresh_minutes,
  );
});
