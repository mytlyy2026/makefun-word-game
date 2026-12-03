// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One day: seconds on the clock and customers to serve before the day ends. */
export const DAY_SECONDS = 90;
export const CUSTOMERS_PER_DAY = 5;

/** Sparks are the day's mistakes: an invalid word costs one, at zero the day ends. */
export const SPARKS = 3;

/** Letters on the tray at once; a word must be at least this long to count. */
export const TRAY_SIZE = 8;
export const MIN_WORD = 3;

/** A new tray letter is golden this often; a golden letter is worth double. */
export const GOLDEN_CHANCE = 0.12;

/** Coins for serving an order: a flat fee plus this much per letter of the target word. */
export const ORDER_BASE = 10;
export const ORDER_PER_LETTER = 2;
/** A side word (any other valid word) pays this much per letter value. */
export const SIDE_PER_LETTER = 2;
/** A word that starts with the last letter of the previous word pays this times as much. */
export const CHAIN_MULTIPLIER = 2;

/** The forge (swap the whole tray) and the hint (reveal the first letter) cost this much. */
export const FORGE_COST = 10;
export const HINT_COST = 5;

/** Stars on the end screen: reach these coin totals for 1, 2 and 3 stars. */
export const STAR_COINS = [20, 130, 190];

export const PALETTE = {
  backdrop: '#2b1d12',
  wall: '#4a3220',
  wallDark: '#3d2a1a',
  counter: '#6b4423',
  counterTop: '#8a5a30',
  panel: '#f7ead0',
  panelEdge: '#c9a86a',
  text: '#2e1f10',
  muted: '#7a5c38',
  cream: '#f7ead0',
  gold: '#f2b234',
  goldDark: '#c78d1a',
  tile: '#fdf6e3',
  tileUsed: '#d9c49a',
  tileGold: '#ffe9a8',
  accent: '#e07840',
  green: '#5a9e4b',
  red: '#c0392b',
  chain: '#b8860b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best day's coins are kept between visits (this browser only). */
export const BEST_KEY = 'wordsmith-workshop.best-coins';
