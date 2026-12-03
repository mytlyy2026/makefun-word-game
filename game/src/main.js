// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between four screens: how-to-play, play, paused and day over.
//
// ?seed=N fixes the day's customers and letters. ?shot=start|play|chain|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, RESULT_INVALID, RESULT_ORDER, RESULT_SIDE } from './world.js';
import {
  ACTION_BACKSPACE, ACTION_CLEAR, ACTION_CONFIRM, ACTION_PAUSE, ACTION_SUBMIT, createInput,
} from './input.js';
import { createRenderer, hitTest, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each word.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.startDay();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Day started. ${world.state.customer.name} wants a ${world.state.order.word.length}-letter word: ${world.state.order.clue}`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    announce(`Day over. ${world.state.coins} coins, ${world.state.stars} star${world.state.stars === 1 ? '' : 's'}. Best ${best}.`);
  }

  function submitWord() {
    const result = world.submit();
    if (result.kind === RESULT_ORDER) {
      announce(`Order complete! ${result.coins} coins.`);
    } else if (result.kind === RESULT_SIDE) {
      announce(`"${world.state.lastWord}" scores ${result.coins} coins.`);
    } else if (result.kind === RESULT_INVALID) {
      announce(`Not a word. ${world.state.sparks} sparks left.`);
    }
    if (world.state.phase === 'over') endGame();
  }

  // One ordered pass over the frame's key events: each event is applied in the
  // order it arrived, so a Backspace frees its tile before a retyped letter looks
  // for one, a Delete clears letters typed ahead of it, and an Enter submits the
  // word the letters ahead of it just built. Letters that arrive while the game
  // is not being played (title, paused, day over) are dropped, not queued: keys
  // mashed before the day starts must not land in the first word.
  function handleEvents() {
    for (const event of input.takeEvents()) {
      if (event.kind === 'letter') {
        if (screen === SCREEN_PLAY) {
          if (!world.typeLetter(event.letter)) {
            // The tray has no such letter left: say so and nudge the word area,
            // instead of silently swallowing the key.
            world.state.shake = 0.18;
            announce(`No “${event.letter}” left on the tray.`);
          }
        }
        continue;
      }
      const action = event.action;
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        if (action === ACTION_CONFIRM || action === ACTION_SUBMIT) startGame();
        continue;
      }
      if (screen === SCREEN_PAUSED) {
        if (action === ACTION_CONFIRM || action === ACTION_SUBMIT || action === ACTION_PAUSE) {
          screen = SCREEN_PLAY;
          announce('Playing.');
        }
        continue;
      }
      // SCREEN_PLAY
      if (action === ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (action === ACTION_SUBMIT) submitWord();
      else if (action === ACTION_CLEAR) world.clearWord();
      else if (action === ACTION_BACKSPACE) world.backspace();
      if (world.state.phase === 'over') endGame();
    }
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        continue;
      }
      if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
        continue;
      }
      const point = renderer.toLogical(click.x, click.y);
      const hit = hitTest(point.x, point.y);
      if (hit === null) continue;
      if (hit.kind === 'tile') world.pickTile(hit.index);
      else if (hit.name === 'submit') submitWord();
      else if (hit.name === 'clear') world.clearWord();
      else if (hit.name === 'forge') { world.forge(); announce(world.state.message.text); }
      else if (hit.name === 'hint') { world.hint(); announce(world.state.message.text); }
      if (world.state.phase === 'over') endGame();
    }
  }

  function step() {
    world.step(STEP);
    if (world.state.phase === 'over' && screen === SCREEN_PLAY) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Keys in arrival order, then clicks: a click on Submit submits the word the
    // frame's letters just built.
    handleEvents();
    handleClicks();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('The Wordsmith’s Workshop. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
