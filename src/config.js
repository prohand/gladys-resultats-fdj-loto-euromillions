// -----------------------------------------------------------------------------
// Integration configuration.
//
// The configuration is filled in by the user in Gladys, from the `config_schema`
// declared in `gladys-assistant-integration.json`. The SDK fetches it for you
// (`gladys.getConfig()`) and notifies you of every change through
// `gladys.onConfigUpdated()`.
//
// This module only provides defaults and normalizes the received object, so the
// rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // The user's own grids, checked against every draw (optional, no default in
  // the manifest: an empty grid means "nothing to check").
  loto_grid: '',
  euromillions_grid: '',
  // Minutes between two reads of the FDJ results. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller
  // in src/devices/index.js). There are a handful of draws a week, so a
  // half-hour is plenty and spares the FDJ servers.
  refresh_minutes: 30,
};

// Bounds of `refresh_minutes`, as declared in the manifest.
const REFRESH_MINUTES = { min: 10, max: 720 };

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const refresh = Number(raw.refresh_minutes ?? DEFAULT_CONFIG.refresh_minutes);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    loto_grid: String(raw.loto_grid ?? '').trim(),
    euromillions_grid: String(raw.euromillions_grid ?? '').trim(),
    // Config may arrive as a string from a form, or out of bounds from an
    // older version: clamp it rather than polling the FDJ every minute.
    refresh_minutes: Number.isFinite(refresh)
      ? Math.min(REFRESH_MINUTES.max, Math.max(REFRESH_MINUTES.min, refresh))
      : DEFAULT_CONFIG.refresh_minutes,
  };
}

/**
 * The grid the user typed for a game ('' when none).
 */
export function gridTextOf(config, gameKey) {
  return config[`${gameKey}_grid`] ?? '';
}
