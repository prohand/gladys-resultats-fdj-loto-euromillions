// -----------------------------------------------------------------------------
// What the integration already saw, kept across restarts.
//
// The scene triggers fire on a NEW draw: the id of the last draw seen (and of
// the last draw the user's grid was checked against) is remembered per game,
// so a container restart does not fire them again for the same draw. Stored
// in /data, the only writable volume of the container; when it cannot be
// written (a test, a misconfigured volume), the state lives in memory only.
// -----------------------------------------------------------------------------

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'state' });

export const DEFAULT_STATE_FILE = '/data/fdj-state.json';

export function createStateStore(file = DEFAULT_STATE_FILE) {
  let data = {};
  if (file) {
    try {
      data = JSON.parse(readFileSync(file, 'utf8'));
    } catch (err) {
      if (err.code !== 'ENOENT') {
        logger.warn(`Cannot read ${file}, starting afresh`, err.message);
      }
    }
  }
  return {
    get(gameKey) {
      return data[gameKey] ?? {};
    },
    set(gameKey, values) {
      data = { ...data, [gameKey]: { ...data[gameKey], ...values } };
      if (!file) {
        return;
      }
      try {
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, JSON.stringify(data));
      } catch (err) {
        logger.warn(`Cannot write ${file}, the state stays in memory`, err.message);
      }
    },
  };
}
