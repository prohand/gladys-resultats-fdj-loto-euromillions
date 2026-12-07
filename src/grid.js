// -----------------------------------------------------------------------------
// The user's grid: parse it, check it against a draw.
//
// A grid is typed as text, the numbers then the bonus balls after a "+"
// ("3 5 20 28 31 + 9" for the Loto, "2 10 16 36 50 + 9 10" for EuroMillions).
// Any non-digit separates the numbers, so "3-5-20-28-31 / 9" reads too.
// Everything is computed locally from the published prize table.
// -----------------------------------------------------------------------------

const ascending = (a, b) => a - b;

function checkPart(values, { count, min, max }, label) {
  if (values.length !== count) {
    throw new Error(`${label}: ${count} expected, ${values.length} given`);
  }
  if (values.some((value) => value < min || value > max)) {
    throw new Error(`${label}: between ${min} and ${max}`);
  }
  if (new Set(values).size !== values.length) {
    throw new Error(`${label}: the same value twice`);
  }
}

const integersOf = (text) => (text.match(/\d+/g) ?? []).map(Number);

/**
 * Parse a grid typed by the user. Throws an error that says what is wrong.
 * @returns {{ numbers: number[], bonus: number[] }}
 */
export function parseGrid(game, text) {
  const raw = String(text ?? '').trim();
  if (!raw) {
    throw new Error('Empty grid');
  }
  let numbers;
  let bonus;
  const separator = raw.search(/[+*|/]/);
  if (separator >= 0) {
    numbers = integersOf(raw.slice(0, separator));
    bonus = integersOf(raw.slice(separator + 1));
  } else {
    // No separator: the numbers come first, the bonus balls last.
    const all = integersOf(raw);
    numbers = all.slice(0, game.numbers.count);
    bonus = all.slice(game.numbers.count);
  }
  checkPart(numbers, game.numbers, 'Numbers');
  checkPart(bonus, game.bonus, 'Bonus');
  return { numbers: numbers.sort(ascending), bonus: bonus.sort(ascending) };
}

/**
 * Parse a grid, or return `null` when it is empty or invalid (a config value:
 * the integration keeps running, the Configuration screen action says why).
 */
export function parseGridOrNull(game, text) {
  if (!String(text ?? '').trim()) {
    return null;
  }
  try {
    return parseGrid(game, text);
  } catch {
    return null;
  }
}

/**
 * Check a grid against a drawn draw.
 *
 * `rank` is the prize rank name of the FDJ table ("4 + Chance", "3+2"), or
 * `null` for no prize; `gain` is in euros, `null` while the prize table of the
 * draw is not published yet. Main draw only: the options (Loto second draw,
 * Joker+, Étoile+) are separate bets.
 */
export function checkGrid(game, grid, draw) {
  const matchedNumbers = grid.numbers.filter((n) => draw.numbers.includes(n)).length;
  const matchedBonus = grid.bonus.filter((n) => draw.bonus.includes(n)).length;
  const candidate = game.rankName(matchedNumbers, matchedBonus);
  const pricesKnown = draw.ranks.length > 0;
  const row = draw.ranks.find((rank) => rank.name === candidate);
  // Without a prize table yet, a combination is a winning one when the game
  // rules name it; once published, the table decides.
  const won = pricesKnown ? Boolean(row) : candidate !== null;
  return {
    matchedNumbers,
    matchedBonus,
    won,
    rank: won ? candidate : null,
    gain: pricesKnown ? (row?.amount ?? 0) : null,
  };
}
