// The screenshot scenes behind ?shot=start|play|chain|end. Each one plays the real rules
// forward from a fresh world with a fixed seed, steered by a small autopilot that spells
// real words from the tray, so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { RESULT_ORDER } from './world.js';
import { WORDS } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The longest word the tray can spell right now, optionally starting with a letter. */
function longestSpellable(world, startsWith) {
  let best = null;
  for (const word of WORDS) {
    if (word.length < 3) continue;
    if (word === world.state.order.word) continue;
    if (startsWith && word[0] !== startsWith) continue;
    if (!world.trayCanSpell(word)) continue;
    if (best === null || word.length > best.length) best = word;
  }
  return best;
}

function typeWord(world, word) {
  for (const letter of word) {
    if (!world.typeLetter(letter)) {
      // A word that cannot be spelled must not sit half-built on screen: clear
      // it and report the failure so the caller can try another word.
      world.clearWord();
      return false;
    }
  }
  return true;
}

/** Type the first `length` letters of `word`; on any miss, clear and fail. */
function typePartial(world, word, length) {
  return typeWord(world, word.slice(0, length));
}

/** Candidate chainable words, longest first, for the staging to try in turn. */
function chainCandidates(world) {
  const found = [];
  for (const word of WORDS) {
    if (word.length < 3) continue;
    if (word === world.state.order.word) continue;
    if (world.state.chainLetter !== null && word[0] !== world.state.chainLetter) continue;
    if (!world.trayCanSpell(word)) continue;
    found.push(word);
  }
  found.sort((a, b) => b.length - a.length);
  return found;
}

function stepWorld(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP);
}

/**
 * Set `world` to the named scene (start, play, chain or end; any other name is start) and
 * return the screen to draw over it and the best coins to show.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'chain' && name !== 'end') {
    world.reset();
    return { screen: SCREEN_TITLE, best: 0 };
  }

  world.startDay();
  if (name === 'end') {
    // Stage the end screen under time pressure (staging only — DAY_SECONDS is
    // untouched): the clock shows a dozen seconds left when the day is served.
    world.state.timeLeft = 14;
    // Serve every customer: spell each order word from its tray until the day ends.
    let guard = 0;
    while (world.state.phase === 'day' && guard < 40) {
      guard += 1;
      const target = world.state.order.word;
      if (!typeWord(world, target)) break;
      world.submit();
      stepWorld(world, 0.4);
    }
    return { screen: SCREEN_OVER, best: world.state.coins };
  }

  // Play a side word first, so coins, a message and a score popup are on screen.
  const first = longestSpellable(world, null);
  if (first !== null) {
    typeWord(world, first);
    world.submit();
    stepWorld(world, 0.5);
  }

  if (name === 'chain') {
    // Chain a second word off the first word's last letter, for the ×2 banner.
    const chained = longestSpellable(world, world.state.chainLetter);
    if (chained !== null) {
      typeWord(world, chained);
      world.submit();
      stepWorld(world, 0.5);
    }
  }

  // Leave a new word half-built, so the tray and the current word are mid-play.
  // Only a word that chains (it must start with the chain letter, as the banner says),
  // and only if its opening letters all type: a word that fails mid-way is cleared
  // and the next candidate is tried, so no half-spelled word is ever left on screen.
  for (const next of chainCandidates(world)) {
    const partial = next.slice(0, Math.max(2, next.length - 2));
    if (typePartial(world, next, partial.length)) break;
  }
  stepWorld(world, 0.3);
  return { screen: SCREEN_PLAY, best: 0 };
}
