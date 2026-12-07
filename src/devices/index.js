// -----------------------------------------------------------------------------
// Device registry.
//
// One device per FDJ game (see ./game.js). Each blueprint exposes:
//   - key                        : the game key (used in logs)
//   - game                       : the game definition (src/games.js)
//   - deviceExternalId(gladys)   : the device external_id (for dispatch)
//   - buildDevice(gladys, config): the discovery payload sent to Gladys. Every
//     feature carries `name`, `min`, `max`, `read_only` and `has_feedback`
//   - onPoll(gladys, config)     : periodic read of the results, for a device
//     published with a `poll_frequency` (see createPoller below)
//   - sceneTriggers              : keys of the manifest `scene_triggers` the
//     device fires with `gladys.publishSceneEvent`
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { GAME_LIST } from '../games.js';
import { createGameBlueprint } from './game.js';

export const DEVICE_BLUEPRINTS = GAME_LIST.map(createGameBlueprint);

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = [
  ...new Set(DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? [])),
];

/**
 * Build the discovery payload for Gladys (all devices).
 */
export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}

/**
 * Find the blueprint that owns a given device, from its external_id
 * (used to route onPoll to the right game).
 */
export function findBlueprintByDevice(gladys, device) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys) === device.external_id);
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 30-minute interval does not slip to 31.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: route the poll to the owner blueprint, at
 * the refresh interval the user chose (`refresh_minutes` config).
 *
 * Gladys polls a device at a fixed pace, read once when the device is
 * created and at most once a minute (DEVICE_POLL_FREQUENCIES). The polled
 * devices declare that minute, and the slower interval of the config is
 * applied here by skipping the polls in between: the user can change it at
 * any time, without re-creating the devices.
 *
 * Resolves `true` when the device was read, `false` when the poll was
 * skipped. A read that throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const blueprint = findBlueprintByDevice(gladys, device);
    if (!blueprint || typeof blueprint.onPoll !== 'function') {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.refresh_minutes * 60 * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await blueprint.onPoll(gladys, config);
    lastReads.set(device.external_id, now);
    return true;
  };
}
