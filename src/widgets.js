// -----------------------------------------------------------------------------
// Dashboard widgets (SDK v0.14+, Gladys 5.1+).
//
// The `draw_results` widget shows the last draw of one game (chosen per
// widget instance): its combination, the prize table, the next draw and its
// jackpot, and how the user's grid did. The content is DECLARATIVE — the core
// renders it with its own theme; multi-language objects are picked by the
// core, the values formatted here follow the `language` of the viewer.
//
// Each entry of WIDGETS is keyed by the widget `key` and exposes:
//   - get(gladys, { settings, language, units, config }): the content,
//     registered by index.js with `gladys.onWidgetGet(key, ...)`;
//   - action(gladys, { actionKey, params, settings, config }): a tapped
//     `button` carrying an `action`, registered with `gladys.onWidgetAction`.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { GAME_KEYS, formatCombination, getGame } from './games.js';
import { FEATURE, gameIds, updateGame } from './devices/game.js';
import { resultsOf } from './results.js';
import { FDJ_RESULTS_URLS } from './fdj.js';
import { count, euros, localized, mediumDay, shortDayTime } from './format.js';

const logger = createLogger({ name: 'widgets' });

// Widget key, as declared in the manifest `widgets` field.
export const DRAW_RESULTS_WIDGET = 'draw_results';

// Keys of the `button` actions the content declares.
const ACTIONS = { REFRESH: 'refresh' };

// The `status` component lists 10 rows at most: the best ranks.
const MAX_RANK_ROWS = 10;

const TEXTS = {
  noResults: {
    en: 'The results of this game are not available yet.',
    fr: 'Les résultats de ce jeu ne sont pas encore disponibles.',
    de: 'Die Ergebnisse dieses Spiels sind noch nicht verfügbar.',
    es: 'Los resultados de este juego aún no están disponibles.',
  },
  nextDraw: { en: 'Next draw', fr: 'Prochain tirage', de: 'Nächste Ziehung', es: 'Próximo sorteo' },
  jackpot: { en: 'Jackpot', fr: 'Jackpot', de: 'Jackpot', es: 'Bote' },
  myGain: { en: 'My gain', fr: 'Mon gain', de: 'Mein Gewinn', es: 'Mi premio' },
  refresh: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
  fdj: { en: 'FDJ results', fr: 'Résultats FDJ', de: 'FDJ-Ergebnisse', es: 'Resultados FDJ' },
  refreshed: {
    en: 'Results refreshed.',
    fr: 'Résultats actualisés.',
    de: 'Ergebnisse aktualisiert.',
    es: 'Resultados actualizados.',
  },
  winners: { en: 'winners', fr: 'gagnants', de: 'Gewinner', es: 'ganadores' },
  noWinner: { en: 'no winner', fr: 'aucun gagnant', de: 'kein Gewinner', es: 'sin ganador' },
  pending: {
    en: 'prizes coming soon',
    fr: 'gains bientôt publiés',
    de: 'Gewinne folgen',
    es: 'premios en breve',
  },
  myGrid: { en: 'My grid', fr: 'Ma grille', de: 'Mein Tipp', es: 'Mi boleto' },
  lost: { en: 'no prize', fr: 'perdu', de: 'kein Gewinn', es: 'sin premio' },
  rank: { en: 'rank', fr: 'rang', de: 'Rang', es: 'categoría' },
};

function rankValue(rank, language) {
  if (rank.winners === 0) {
    return TEXTS.noWinner[language];
  }
  return `${euros(rank.amount, language)} · ${count(rank.winners, language)} ${TEXTS.winners[language]}`;
}

function gridText(grid, language) {
  const outcome =
    grid.gain === null
      ? TEXTS.pending[language]
      : grid.won
        ? `${TEXTS.rank[language]} ${grid.rank}, ${euros(grid.gain, language)}`
        : TEXTS.lost[language];
  return `${TEXTS.myGrid[language]} ${grid.combination}: ${outcome}`;
}

function bodyText(game, { last, grid }, language) {
  const lines = [formatCombination(last.numbers, last.bonus)];
  if (last.joker) {
    lines.push(`Joker+ ${last.joker}`);
  }
  if (last.myMillion) {
    lines.push(`My Million ${last.myMillion}`);
  }
  if (grid) {
    lines.push(gridText(grid, language));
  }
  return lines.join('\n');
}

/**
 * The widget content for the results of a game (pure, for the tests).
 */
export function buildDrawResultsContent(gladys, game, results) {
  const ids = gameIds(gladys, game);
  const buttons = [
    {
      type: 'button',
      label: TEXTS.refresh,
      icon: 'refresh-cw',
      style: 'secondary',
      action: { key: ACTIONS.REFRESH, params: { game: game.key } },
    },
    {
      type: 'button',
      label: TEXTS.fdj,
      icon: 'external-link',
      style: 'secondary',
      link: { url: FDJ_RESULTS_URLS[game.key] },
    },
  ];
  const { last, next, grid } = results ?? {};
  if (!last) {
    return {
      ttl_seconds: 300,
      components: [
        { type: 'text', variant: 'heading', text: game.name },
        { type: 'text', variant: 'body', text: TEXTS.noResults },
        ...buttons,
      ],
    };
  }
  const tiles = [];
  if (next) {
    tiles.push({
      type: 'value',
      label: TEXTS.nextDraw,
      icon: 'calendar',
      value: shortDayTime(next.date),
    });
  }
  // Live tile: follows the published jackpot state, no nudge needed.
  tiles.push({
    type: 'value',
    label: TEXTS.jackpot,
    icon: 'award',
    device_feature: ids.feature(FEATURE.NEXT_JACKPOT),
  });
  if (grid && grid.gain !== null) {
    tiles.push({
      type: 'value',
      label: TEXTS.myGain,
      icon: 'star',
      color: grid.won ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
      device_feature: ids.feature(FEATURE.GRID_GAIN),
    });
  }
  const components = [
    {
      type: 'text',
      variant: 'heading',
      text: localized((language) => `${last.name} · ${mediumDay(last.date, language)}`),
    },
    {
      type: 'text',
      variant: 'body',
      text: localized((language) => bodyText(game, results, language)),
    },
    ...tiles,
  ];
  if (last.ranks.length > 0) {
    components.push({
      type: 'status',
      items: last.ranks.slice(0, MAX_RANK_ROWS).map((rank) => ({
        label: rank.name,
        value: localized((language) => rankValue(rank, language)),
        icon: 'award',
        color: grid?.won && grid.rank === rank.name ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
      })),
    });
  }
  components.push(...buttons);
  return {
    // The results change a few times a week; every poll that reads them
    // nudges the widget (see index.js), the TTL is a safety net.
    ttl_seconds: 1800,
    components,
  };
}

export const WIDGETS = {
  [DRAW_RESULTS_WIDGET]: {
    // `settings.game` is the per-instance choice declared in the manifest.
    async get(gladys, { settings, config }) {
      const game = getGame(settings?.game ?? GAME_KEYS.LOTO);
      logger.debug(`onWidgetGet <- ${DRAW_RESULTS_WIDGET} (${game.key})`);
      return buildDrawResultsContent(gladys, game, await resultsOf(gladys, game, config));
    },

    // After a successful action the core drops the cached content and every
    // open dashboard refetches it: no nudge needed.
    async action(gladys, { actionKey, params, config }) {
      logger.info(`onWidgetAction <- ${DRAW_RESULTS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await updateGame(gladys, getGame(params.game), config, { fireEvents: false });
        return TEXTS.refreshed;
      }
      // Throwing acks the action as failed: the message reaches the user.
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/**
 * Freshness nudge: ask the core to re-pull every widget NOW instead of
 * waiting for the content TTL (rate-limited core-side to 1 per 10 s per
 * widget, dropped silently while disconnected).
 */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
