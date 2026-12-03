// Regression tests for The Wordsmith's Workshop rules and input ordering.
// Node 22, standard library only, no browser needed: `node test-rules.mjs`.
// The browser playthrough (two seeds, mouse + keyboard, hint/forge/pause) is
// covered separately by the acceptance run; this file pins the rules and the
// input-queue ordering that the playthrough caught bugs in.
import { createWorld } from './game/src/world.js';
import { createRandom } from './game/src/random.js';
import { WORDS } from './game/src/words.js';
import { createInput } from './game/src/input.js';

let passed = 0;
let failed = 0;
function check(name, ok, detail = '') {
  if (ok) { passed += 1; console.log('PASS -', name); }
  else { failed += 1; console.log('FAIL -', name, detail); }
}

// ---- world rules, driven through the same seed the browser playthrough uses ----
{
  const world = createWorld(createRandom(3));
  world.startDay();
  check('seed 3 first order is RAIN', world.state.order.word === 'RAIN', world.state.order.word);
  // A short word is refused and keeps the built word for a retry.
  world.typeLetter('R'); world.typeLetter('A');
  check('short word refused, no spark lost', world.submit().kind === 'short' && world.state.sparks === 3);
  check('short word keeps picked letters', world.currentWord() === 'RA', world.currentWord());
  // Backspace then retyping the same letter works (the tile is freed).
  world.backspace();
  world.typeLetter('A'); world.typeLetter('I'); world.typeLetter('N');
  const order = world.submit();
  check('order word completes after backspace + retype', order.kind === 'order' && order.coins === 23, JSON.stringify(order));
  check('fast order pays +5 time bonus (90s left)', order.timeBonus === 5, JSON.stringify(order));
  // A valid non-order word pays, and a word chained off its last letter pays double.
  const tray = world.state.tray;
  const canSpell = (word) => {
    const have = {};
    for (const tile of tray) have[tile.letter] = (have[tile.letter] || 0) + 1;
    for (const letter of word) { if (!have[letter]) return false; have[letter] -= 1; }
    return true;
  };
  const side = WORDS.find((w) => w.length >= 3 && w !== world.state.order.word && canSpell(w));
  for (const letter of side) world.typeLetter(letter);
  const sideResult = world.submit();
  check('side word pays coins', sideResult.kind === 'side' && sideResult.coins > 0, `${side} ${JSON.stringify(sideResult)}`);
  const chained = WORDS.find((w) => w.length >= 3 && w[0] === world.state.chainLetter && w !== world.state.order.word
    && canSpell(w));
  if (chained) {
    // Rebuild the tray view: the side submit refilled the picked tiles.
    const tray2 = world.state.tray;
    const canSpell2 = (word) => {
      const have = {};
      for (const tile of tray2) have[tile.letter] = (have[tile.letter] || 0) + 1;
      for (const letter of word) { if (!have[letter]) return false; have[letter] -= 1; }
      return true;
    };
    const chained2 = WORDS.find((w) => w.length >= 3 && w[0] === world.state.chainLetter && w !== world.state.order.word && canSpell2(w));
    if (chained2) {
      for (const letter of chained2) world.typeLetter(letter);
      const r = world.submit();
      check('chained word pays double', r.kind === 'side' && r.chained === true, `${chained2} ${JSON.stringify(r)}`);
      check('chain letter is always on the tray after a refill', world.state.tray.some((t) => t.letter === world.state.chainLetter), `chainLetter=${world.state.chainLetter} tray=${world.state.tray.map((t) => t.letter).join('')}`);
      check('only the latest score popup is kept', world.state.floats.length === 1, `floats=${world.state.floats.length}`);
      // A second chain in a row pays x3, and a golden word doubles the whole word.
      const tray3 = world.state.tray;
      const canSpell3 = (word) => {
        const have = {};
        for (const tile of tray3) have[tile.letter] = (have[tile.letter] || 0) + 1;
        for (const letter of word) { if (!have[letter]) return false; have[letter] -= 1; }
        return true;
      };
      const chained3 = WORDS.find((w) => w.length >= 3 && w[0] === world.state.chainLetter && w !== world.state.order.word && canSpell3(w));
      if (chained3) {
        for (const letter of chained3) world.typeLetter(letter);
        const r3 = world.submit();
        check('second chain in a row pays x3', r3.kind === 'side' && r3.chained === true && r3.mult === 3, `${chained3} ${JSON.stringify(r3)}`);
      } else check('a second chainable word exists', false, `chainLetter=${world.state.chainLetter}`);
    } else check('a chainable word exists after the side word', false, `chainLetter=${world.state.chainLetter}`);
  } else check('a chainable word exists', false, `chainLetter=${world.state.chainLetter}`);
  // An invalid word costs exactly one spark; three end the day.
  const invalid = (() => {
    const letters = world.state.tray.map((t) => t.letter);
    for (let i = 0; i < letters.length; i++)
      for (let j = 0; j < letters.length; j++) {
        if (j === i) continue;
        for (let k = 0; k < letters.length; k++) {
          if (k === i || k === j) continue;
          const w = letters[i] + letters[j] + letters[k];
          if (!WORDS.includes(w) && w !== world.state.order.word) return w;
        }
      }
    return null;
  })();
  const sparksBefore = world.state.sparks;
  for (const letter of invalid) world.typeLetter(letter);
  check('invalid word loses one spark', world.submit().kind === 'invalid' && world.state.sparks === sparksBefore - 1, invalid);
  // Hint is refused when broke, reveals the first letter once affordable.
  const broke = createWorld(createRandom(11));
  broke.startDay();
  check('hint refused when broke', broke.hint().ok === false && broke.state.message.text.includes('costs 5 coins'), broke.state.message.text);
  check('forge refused when broke', broke.forge().ok === false && broke.state.message.text.includes('costs 10 coins'), broke.state.message.text);
  // The 90-second clock ends the day, and a day of five orders ends with stars.
  const timed = createWorld(createRandom(99));
  timed.startDay();
  for (let i = 0; i < 91 * 60; i++) timed.step(1 / 60);
  check('clock ends the day (reason time)', timed.state.phase === 'over' && timed.state.dayReason === 'time', timed.state.dayReason);
  const full = createWorld(createRandom(11));
  full.startDay();
  while (full.state.phase === 'day') {
    for (const letter of full.state.order.word) full.typeLetter(letter);
    full.submit();
  }
  check('five orders end the day with 3 stars', full.state.served === 5 && full.state.stars === 3 && full.state.coins === 215, `served=${full.state.served} stars=${full.state.stars} coins=${full.state.coins}`);
  check('end of day clears score popups', full.state.floats.length === 0, `floats=${full.state.floats.length}`);
  // The time bonus only applies with 30+ seconds left on the clock.
  const slow = createWorld(createRandom(11));
  slow.startDay();
  slow.state.timeLeft = 20;
  for (const letter of slow.state.order.word) slow.typeLetter(letter);
  const slowOrder = slow.submit();
  check('no time bonus under 30 seconds left', slowOrder.timeBonus === 0 && slowOrder.coins === 40, JSON.stringify(slowOrder));
  // Restart resets the day.
  full.startDay();
  check('restart resets coins and sparks', full.state.coins === 0 && full.state.sparks === 3 && full.state.phase === 'day');
}

// ---- input ordering: one queue, arrival order (regression for the lost-letter bug) ----
{
  // Minimal window/target stubs: input.js only needs addEventListener.
  const handlers = {};
  globalThis.window = { addEventListener: (type, fn) => { handlers[type] = fn; } };
  const target = { addEventListener: () => {} };
  const input = createInput(target);
  const key = (code) => handlers.keydown({ code, repeat: false, preventDefault() {} });
  // Backspace then the same letter: the letter must come AFTER the backspace.
  key('KeyR'); key('KeyA'); key('Backspace'); key('KeyA'); key('Enter');
  const events = input.takeEvents();
  const kinds = events.map((e) => (e.kind === 'letter' ? e.letter : e.action));
  check('backspace sorts before the retyped letter', JSON.stringify(kinds) === JSON.stringify(['R', 'A', 16, 'A', 4]), JSON.stringify(kinds));
  // Letters typed ahead of a Delete stay ahead of it (Delete clears them).
  key('KeyW'); key('KeyA'); key('Delete');
  const events2 = input.takeEvents();
  const kinds2 = events2.map((e) => (e.kind === 'letter' ? e.letter : e.action));
  check('delete sorts after the letters it clears', JSON.stringify(kinds2) === JSON.stringify(['W', 'A', 8]), JSON.stringify(kinds2));
  // Held-key repeats are still dropped.
  handlers.keydown({ code: 'KeyZ', repeat: true, preventDefault() {} });
  check('repeated keydowns are dropped', input.takeEvents().length === 0);
  delete globalThis.window;
}

console.log(`\n${passed}/${passed + failed} checks passed`);
process.exit(failed ? 1 : 0);
