// The game's rules and state, with no drawing and no browser in it: the day, its five
// customers and their orders, the letter tray, scoring, the chain bonus, the forge and the
// hint, sparks and the clock. The caller drives it with pickTile/typeLetter/submit/forge/
// hint and a fixed step(); every action returns a small result the caller can announce.
import {
  CHAIN_MULTIPLIER, CUSTOMERS_PER_DAY, DAY_SECONDS, FORGE_COST, GOLDEN_CHANCE,
  HINT_COST, MIN_WORD, ORDER_BASE, ORDER_PER_LETTER, SIDE_PER_LETTER, SPARKS,
  STAR_COINS, TRAY_SIZE,
} from './config.js';
import { CUSTOMERS, LETTERS, LETTER_WEIGHTS, ORDERS, WORDS } from './words.js';

const VALID = new Set([...WORDS, ...ORDERS.map((order) => order.word)]);

const TOTAL_WEIGHT = LETTERS.reduce((sum, letter) => sum + LETTER_WEIGHTS[letter], 0);

export const RESULT_SHORT = 'short';
export const RESULT_ORDER = 'order';
export const RESULT_SIDE = 'side';
export const RESULT_INVALID = 'invalid';

export function createWorld(random) {
  const state = {
    phase: 'title', // 'title' | 'day' | 'over'
    coins: 0,
    sparks: SPARKS,
    timeLeft: DAY_SECONDS,
    customerIndex: 0,
    order: ORDERS[0],
    customer: CUSTOMERS[0],
    tray: [],
    picked: [], // tray indices, in the order the player picked them
    lastWord: null, // the last word that scored, for the chain
    chainLetter: null, // the letter the next word must start with to chain
    chainStreak: 0,
    hintUsed: false,
    message: { text: '', ttl: 0, kind: 'info' },
    shake: 0,
    floats: [], // { text, ttl, max, kind } rising score popups
    bestWord: { word: '', coins: 0 },
    served: 0,
    dayReason: null, // 'time' | 'sparks' | 'served'
    stars: 0,
    elapsed: 0,
  };
  const usedOrders = [];

  function drawLetter() {
    let roll = random() * TOTAL_WEIGHT;
    for (const letter of LETTERS) {
      roll -= LETTER_WEIGHTS[letter];
      if (roll <= 0) return letter;
    }
    return 'E';
  }

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  /** After any refill, make sure the target word can still be spelled from the tray. */
  function ensureTargetSpellable() {
    const need = {};
    for (const letter of state.order.word) need[letter] = (need[letter] || 0) + 1;
    const have = {};
    for (const tile of state.tray) have[tile.letter] = (have[tile.letter] || 0) + 1;
    for (const letter of Object.keys(need)) {
      while ((have[letter] || 0) < need[letter]) {
        let index = -1;
        for (let i = 0; i < state.tray.length; i += 1) {
          const other = state.tray[i].letter;
          if ((have[other] || 0) > (need[other] || 0)) { index = i; break; }
        }
        if (index === -1) break;
        have[state.tray[index].letter] -= 1;
        state.tray[index] = { letter, golden: random() < GOLDEN_CHANCE };
        have[letter] = (have[letter] || 0) + 1;
      }
    }
  }

  /** After any refill, make sure the chain letter is on the tray too, so the next
   *  word can always chain: swap one surplus tile (one the target word does not
   *  need) for the chain letter, the same swap ensureTargetSpellable() uses. */
  function ensureChainSpellable() {
    const letter = state.chainLetter;
    if (letter === null) return;
    const need = {};
    for (const target of state.order.word) need[target] = (need[target] || 0) + 1;
    const have = {};
    for (const tile of state.tray) have[tile.letter] = (have[tile.letter] || 0) + 1;
    if ((have[letter] || 0) >= 1) return;
    for (let i = 0; i < state.tray.length; i += 1) {
      const other = state.tray[i].letter;
      if ((have[other] || 0) > (need[other] || 0)) {
        have[other] -= 1;
        state.tray[i] = { letter, golden: random() < GOLDEN_CHANCE };
        return;
      }
    }
  }

  /** Fill the tray for the current order: its letters are always in there, plus fillers. */
  function buildTray() {
    const slots = shuffle([...Array(TRAY_SIZE).keys()]);
    const tray = [];
    for (let i = 0; i < TRAY_SIZE; i += 1) tray.push({ letter: drawLetter(), golden: random() < GOLDEN_CHANCE });
    const target = state.order.word;
    for (let i = 0; i < target.length; i += 1) tray[slots[i]] = { letter: target[i], golden: random() < GOLDEN_CHANCE };
    state.tray = tray;
    state.picked = [];
    ensureTargetSpellable();
    ensureChainSpellable();
  }

  function pickOrder() {
    const fresh = ORDERS.filter((order) => !usedOrders.includes(order.word));
    const pool = fresh.length > 0 ? fresh : ORDERS;
    const order = pool[Math.floor(random() * pool.length)];
    usedOrders.push(order.word);
    return order;
  }

  function setCustomer(index) {
    state.customerIndex = index;
    state.customer = CUSTOMERS[index % CUSTOMERS.length];
    state.order = pickOrder();
    state.hintUsed = false;
    buildTray();
  }

  function reset() {
    state.phase = 'title';
    state.coins = 0;
    state.sparks = SPARKS;
    state.timeLeft = DAY_SECONDS;
    state.customerIndex = 0;
    state.lastWord = null;
    state.chainLetter = null;
    state.chainStreak = 0;
    state.hintUsed = false;
    state.message = { text: '', ttl: 0, kind: 'info' };
    state.shake = 0;
    state.floats = [];
    state.bestWord = { word: '', coins: 0 };
    state.served = 0;
    state.dayReason = null;
    state.stars = 0;
    state.elapsed = 0;
    usedOrders.length = 0;
    setCustomer(0);
  }

  function startDay() {
    reset();
    state.phase = 'day';
    setMessage(`Serve ${CUSTOMERS_PER_DAY} customers before the clock runs out!`, 'info');
  }

  function setMessage(text, kind) {
    state.message = { text, ttl: 2.4, kind };
  }

  function addFloat(text, kind) {
    // One popup at a time: a new score clears the old one, so two can never stack
    // and overlap on the right edge.
    state.floats = [{ text, ttl: 1.4, max: 1.4, kind }];
  }

  /** The word the player has built so far, from the picked tiles in order. */
  function currentWord() {
    return state.picked.map((index) => state.tray[index].letter).join('');
  }

  function pickTile(index) {
    if (state.phase !== 'day' || index < 0 || index >= state.tray.length) return false;
    const at = state.picked.indexOf(index);
    if (at !== -1) {
      state.picked.splice(at, 1);
      return true;
    }
    if (state.picked.length >= TRAY_SIZE) return false;
    state.picked.push(index);
    return true;
  }

  /** Pick the first unused tray tile holding `letter` (keyboard typing). */
  function typeLetter(letter) {
    if (state.phase !== 'day') return false;
    for (let index = 0; index < state.tray.length; index += 1) {
      if (state.tray[index].letter === letter && !state.picked.includes(index)) {
        state.picked.push(index);
        return true;
      }
    }
    return false;
  }

  function backspace() {
    state.picked.pop();
  }

  function clearWord() {
    state.picked = [];
  }

  /** Replace the picked tiles with fresh letters, keeping the order spellable. */
  function refillPicked() {
    for (const index of state.picked) {
      state.tray[index] = { letter: drawLetter(), golden: random() < GOLDEN_CHANCE };
    }
    state.picked = [];
    ensureTargetSpellable();
    ensureChainSpellable();
  }

  /**
   * Coins for a word. A word that starts with the chain letter chains: the first
   * chain pays ×2, and chaining again — a streak of 2 or more — pays ×3. A word
   * that uses any golden tile doubles the whole word, so golden letters are
   * worth double exactly as the screen says.
   */
  function scoreWord(word, base, golden) {
    const chained = state.chainLetter !== null && word[0] === state.chainLetter;
    let mult = 1;
    if (chained) {
      state.chainStreak += 1;
      mult = state.chainStreak >= 2 ? 3 : CHAIN_MULTIPLIER;
    } else state.chainStreak = 0;
    const coins = base * mult * (golden ? 2 : 1);
    state.lastWord = word;
    state.chainLetter = word[word.length - 1];
    if (coins > state.bestWord.coins) state.bestWord = { word, coins };
    return { coins, chained, mult, golden };
  }

  function endDay(reason) {
    state.phase = 'over';
    state.dayReason = reason;
    state.stars = state.coins >= STAR_COINS[2] ? 3 : state.coins >= STAR_COINS[1] ? 2 : 1;
    state.picked = [];
    state.floats = [];
    state.message = { text: '', ttl: 0, kind: 'info' };
  }

  function submit() {
    if (state.phase !== 'day') return { kind: RESULT_SHORT, coins: 0 };
    const word = currentWord();
    if (word.length < MIN_WORD) {
      setMessage(`Too short — words need at least ${MIN_WORD} letters.`, 'info');
      return { kind: RESULT_SHORT, coins: 0 };
    }
    if (word === state.order.word) {
      const golden = state.picked.some((index) => state.tray[index].golden);
      const scored = scoreWord(word, ORDER_BASE + ORDER_PER_LETTER * word.length, golden);
      // Beat the clock: an order finished with 30+ seconds left pays +5 coins.
      const timeBonus = state.timeLeft >= 30 ? 5 : 0;
      const coins = scored.coins + timeBonus;
      if (coins > state.bestWord.coins) state.bestWord = { word, coins };
      const chained = scored.chained;
      state.coins += coins;
      state.served += 1;
      addFloat(`+${coins} coins!`, 'good');
      const tags = [
        chained ? `CHAIN ×${scored.mult}` : '',
        golden ? 'Golden ×2' : '',
        timeBonus > 0 ? 'Fast +5' : '',
      ].filter(Boolean).join(' · ');
      if (state.served >= CUSTOMERS_PER_DAY) {
        setMessage(tags === '' ? 'Order complete — day done!' : `${tags}! Order complete — day done!`, 'good');
        refillPicked();
        endDay('served');
        return { kind: RESULT_ORDER, coins, chained, mult: scored.mult, golden, timeBonus };
      }
      setMessage(tags === '' ? `${state.customer.name} is delighted!` : `${tags}! ${state.customer.name} is delighted!`, 'good');
      refillPicked();
      setCustomer(state.customerIndex + 1);
      return { kind: RESULT_ORDER, coins, chained, mult: scored.mult, golden, timeBonus };
    }
    if (VALID.has(word)) {
      const golden = state.picked.some((index) => state.tray[index].golden);
      const { coins, chained, mult } = scoreWord(word, SIDE_PER_LETTER * word.length, golden);
      state.coins += coins;
      addFloat(`+${coins} coins`, 'good');
      const tags = [
        chained ? `CHAIN ×${mult}` : '',
        golden ? 'Golden ×2' : '',
      ].filter(Boolean).join(' · ');
      setMessage(tags === '' ? `“${word}” scores ${coins}.` : `${tags}! “${word}” scores ${coins}.`, 'good');
      refillPicked();
      return { kind: RESULT_SIDE, coins, chained, mult, golden };
    }
    state.sparks -= 1;
    state.shake = 0.45;
    state.chainStreak = 0;
    state.lastWord = null;
    state.chainLetter = null;
    state.picked = [];
    if (state.sparks <= 0) {
      setMessage('Not a word — and out of sparks!', 'bad');
      endDay('sparks');
    } else {
      setMessage(`“${word}” is not a word — one spark lost!`, 'bad');
    }
    return { kind: RESULT_INVALID, coins: 0 };
  }

  function forge() {
    if (state.phase !== 'day') return { ok: false, reason: 'not-playing' };
    if (state.coins < FORGE_COST) {
      setMessage(`The forge costs ${FORGE_COST} coins — you have ${state.coins}.`, 'info');
      return { ok: false, reason: 'broke' };
    }
    state.coins -= FORGE_COST;
    state.picked = [];
    buildTray();
    setMessage('The forge melts the tray down and casts fresh letters!', 'info');
    return { ok: true };
  }

  function hint() {
    if (state.phase !== 'day') return { ok: false, reason: 'not-playing' };
    if (state.hintUsed) {
      setMessage('The first letter is already revealed.', 'info');
      return { ok: false, reason: 'used' };
    }
    if (state.coins < HINT_COST) {
      setMessage(`A hint costs ${HINT_COST} coins — you have ${state.coins}.`, 'info');
      return { ok: false, reason: 'broke' };
    }
    state.coins -= HINT_COST;
    state.hintUsed = true;
    setMessage(`The word starts with “${state.order.word[0]}”.`, 'info');
    return { ok: true };
  }

  /** One fixed step: the clock, the shake and the fading messages. */
  function step(dt) {
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.message.ttl > 0) state.message.ttl = Math.max(0, state.message.ttl - dt);
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      state.floats[i].ttl -= dt;
      if (state.floats[i].ttl <= 0) state.floats.splice(i, 1);
    }
    if (state.phase !== 'day') return;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      setMessage('Time is up — the workshop closes!', 'bad');
      endDay('time');
    }
  }

  /** True when the tray (unused tiles) can spell `word` — the screenshot autopilot's check. */
  function trayCanSpell(word) {
    const have = {};
    for (let i = 0; i < state.tray.length; i += 1) {
      if (state.picked.includes(i)) continue;
      have[state.tray[i].letter] = (have[state.tray[i].letter] || 0) + 1;
    }
    for (const letter of word) {
      if (!have[letter]) return false;
      have[letter] -= 1;
    }
    return true;
  }

  reset();
  return { state, reset, startDay, pickTile, typeLetter, backspace, clearWord, submit, forge, hint, step, currentWord, trayCanSpell };
}
