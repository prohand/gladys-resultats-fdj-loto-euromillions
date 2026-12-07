// -----------------------------------------------------------------------------
// The FDJ draw games this integration follows, and their rules.
//
// Everything game-specific lives here: the name the FDJ API knows the game by,
// the grid format (how many numbers, in which range, which bonus balls) and
// how a grid maps to a prize rank. The rest of the code is game-agnostic.
// -----------------------------------------------------------------------------

// Game keys: they end up in device external ids, scene trigger filters and
// scene action fields, so they never change.
export const GAME_KEYS = {
  LOTO: 'loto',
  EUROMILLIONS: 'euromillions',
};

export const GAMES = {
  [GAME_KEYS.LOTO]: {
    key: GAME_KEYS.LOTO,
    name: 'Loto',
    // The Loto, Super Loto and Grand Loto draws share the same grid and the
    // same results page: fdj.fr queries the three together.
    apiGameNames: 'loto,superloto,grandloto',
    // `game_external_id` of the special draws, shown next to the game name.
    variants: { 'draw-14': 'Super Loto', 'draw-15': 'Grand Loto' },
    // Result types of the API (`results[].type`).
    mainResultType: 'numeros principaux',
    bonusResultType: 'numero chance',
    numbers: { count: 5, min: 1, max: 49 },
    bonus: { count: 1, min: 1, max: 10 },
    example: '3 5 20 28 31 + 9',
    // Division names of the API: "5 + Chance", "5", "4 + Chance", "4"…,
    // and "0/1 + Chance" for the Chance number alone (or with one number).
    rankName(matchedNumbers, matchedBonus) {
      if (matchedBonus > 0) {
        return matchedNumbers <= 1 ? '0/1 + Chance' : `${matchedNumbers} + Chance`;
      }
      return matchedNumbers >= 2 ? String(matchedNumbers) : null;
    },
  },
  [GAME_KEYS.EUROMILLIONS]: {
    key: GAME_KEYS.EUROMILLIONS,
    name: 'EuroMillions',
    apiGameNames: 'euromillions',
    variants: {},
    mainResultType: 'numeros principaux',
    bonusResultType: 'etoile',
    numbers: { count: 5, min: 1, max: 50 },
    bonus: { count: 2, min: 1, max: 12 },
    example: '2 10 16 36 50 + 9 10',
    // Division names of the API: "5+2", "5+1", "5", "4+2"… down to "1+2"
    // and "2"; the core prize table only (the E+ rows are an option). Two
    // numbers, or one number and both stars, at least.
    rankName(matchedNumbers, matchedBonus) {
      if (matchedNumbers < 2 && !(matchedNumbers === 1 && matchedBonus === 2)) {
        return null;
      }
      return matchedBonus > 0 ? `${matchedNumbers}+${matchedBonus}` : String(matchedNumbers);
    },
  },
};

export const GAME_LIST = Object.values(GAMES);

/**
 * The game of a key, or an error a scene author can read.
 */
export function getGame(key) {
  const game = GAMES[key];
  if (!game) {
    throw new Error(`Unknown game "${key}" (expected ${Object.keys(GAMES).join(' or ')})`);
  }
  return game;
}

/**
 * "3 5 20 28 31 + 9": the numbers then the bonus balls, the format the users
 * type their grid in, so a published draw and a grid read alike.
 */
export function formatCombination(numbers, bonus) {
  const main = numbers.join(' ');
  return bonus.length > 0 ? `${main} + ${bonus.join(' ')}` : main;
}
