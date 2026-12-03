// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. A warm workshop: wooden walls, a counter, parchment panels, letter tiles.
// The geometry here is the hit-test truth too: hitTest() answers clicks with the same
// rectangles the drawing uses.
import { FIELD, FONT, PALETTE } from './config.js';
import { CUSTOMERS_PER_DAY, DAY_SECONDS, FORGE_COST, HINT_COST, SPARKS, STAR_COINS, TRAY_SIZE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

// ---- layout (logical pixels, shared by drawing and hit-testing) ----
const TRAY = { size: 86, gap: 12, y: 418 };
TRAY.x = (FIELD.width - (TRAY_SIZE * TRAY.size + (TRAY_SIZE - 1) * TRAY.gap)) / 2;
const WORD_Y = 330;
const BUTTONS = [
  { name: 'submit', label: 'Submit  (Enter)', x: 250, y: 542, w: 190, h: 56 },
  { name: 'clear', label: 'Clear', x: 460, y: 542, w: 150, h: 56 },
  { name: 'forge', label: `Forge  (${FORGE_COST} coins)`, x: 630, y: 542, w: 200, h: 56 },
  { name: 'hint', label: `Hint  (${HINT_COST} coins)`, x: 850, y: 542, w: 180, h: 56 },
];

/** Which tile or button, if any, a logical point (x, y) falls on. */
export function hitTest(x, y) {
  for (let i = 0; i < TRAY_SIZE; i += 1) {
    const tx = TRAY.x + i * (TRAY.size + TRAY.gap);
    if (x >= tx && x < tx + TRAY.size && y >= TRAY.y && y < TRAY.y + TRAY.size) return { kind: 'tile', index: i };
  }
  for (const button of BUTTONS) {
    if (x >= button.x && x < button.x + button.w && y >= button.y && y < button.y + button.h) {
      return { kind: 'button', name: button.name };
    }
  }
  return null;
}

function roundRect(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function starPath(context, cx, cy, r) {
  context.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + radius * Math.cos(angle);
    const py = cy + radius * Math.sin(angle);
    if (i === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
}

function wrapText(context, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (context.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  /** Logical point for a click in canvas CSS pixels. */
  function toLogical(cssX, cssY) {
    const ratio = window.devicePixelRatio || 1;
    return { x: (cssX * ratio - view.x) / view.scale, y: (cssY * ratio - view.y) / view.scale };
  }

  function drawBackdrop() {
    context.fillStyle = PALETTE.wall;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Wooden planks.
    context.fillStyle = PALETTE.wallDark;
    for (let y = 64; y < FIELD.height; y += 96) context.fillRect(0, y, FIELD.width, 4);
    // The counter along the bottom, behind the buttons.
    context.fillStyle = PALETTE.counter;
    context.fillRect(0, 530, FIELD.width, FIELD.height - 530);
    context.fillStyle = PALETTE.counterTop;
    context.fillRect(0, 530, FIELD.width, 10);
    // A shelf with jars on the wall, for warmth.
    context.fillStyle = PALETTE.wallDark;
    context.fillRect(60, 96, 220, 10);
    for (let i = 0; i < 3; i += 1) {
      context.fillStyle = ['#7a5c38', '#5a9e4b', '#c78d1a'][i];
      roundRect(context, 78 + i * 68, 56, 44, 40, 8);
      context.fill();
    }
  }

  function drawCoinIcon(x, y, r) {
    context.fillStyle = PALETTE.gold;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.goldDark;
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = PALETTE.goldDark;
    context.font = `700 ${r}px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('¢', x, y + r * 0.35);
  }

  function drawFlame(x, y, size, lit) {
    context.beginPath();
    context.moveTo(x, y - size);
    context.bezierCurveTo(x + size * 0.9, y - size * 0.2, x + size * 0.7, y + size * 0.8, x, y + size * 0.8);
    context.bezierCurveTo(x - size * 0.7, y + size * 0.8, x - size * 0.9, y - size * 0.2, x, y - size);
    context.closePath();
    context.fillStyle = lit ? '#e07840' : '#5a4632';
    context.fill();
    if (lit) {
      context.fillStyle = '#f2b234';
      context.beginPath();
      context.arc(x, y + size * 0.3, size * 0.35, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHud(state) {
    context.textBaseline = 'alphabetic';
    drawCoinIcon(36, 30, 13);
    text(`Coins ${state.coins}`, 56, 38, 26, PALETTE.cream, 'left', true);
    // Timer bar, centre.
    const barW = 300;
    const barX = FIELD.width / 2 - barW / 2;
    const frac = Math.max(0, state.timeLeft / DAY_SECONDS);
    context.fillStyle = '#5a4632';
    roundRect(context, barX, 18, barW, 20, 10);
    context.fill();
    context.fillStyle = frac > 0.5 ? PALETTE.green : frac > 0.25 ? PALETTE.gold : PALETTE.red;
    if (frac > 0) {
      roundRect(context, barX, 18, barW * frac, 20, 10);
      context.fill();
    }
    const seconds = Math.ceil(state.timeLeft);
    text(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`, FIELD.width / 2, 58, 20, PALETTE.cream, 'center');
    // Sparks and customer count, right.
    for (let i = 0; i < SPARKS; i += 1) drawFlame(FIELD.width - 268 + i * 30, 30, 11, i < state.sparks);
    text(`Customer ${Math.min(state.customerIndex + 1, CUSTOMERS_PER_DAY)}/${CUSTOMERS_PER_DAY}`, FIELD.width - 24, 38, 24, PALETTE.cream, 'right', true);
  }

  function drawCustomer(state) {
    const cx = 150;
    const cy = 185;
    const customer = state.customer;
    // Body / apron.
    context.fillStyle = customer.color;
    roundRect(context, cx - 52, cy + 18, 104, 78, 18);
    context.fill();
    context.fillStyle = PALETTE.cream;
    roundRect(context, cx - 34, cy + 34, 68, 62, 10);
    context.fill();
    // Head.
    context.fillStyle = '#f2c89b';
    context.beginPath();
    context.arc(cx, cy, 44, 0, Math.PI * 2);
    context.fill();
    // Hat, by trade.
    context.fillStyle = customer.color;
    if (customer.hat === 'baker') {
      roundRect(context, cx - 34, cy - 78, 68, 40, 12);
      context.fill();
      context.beginPath();
      context.arc(cx, cy - 78, 30, Math.PI, 0);
      context.fill();
    } else if (customer.hat === 'sailor') {
      context.beginPath();
      context.ellipse(cx, cy - 40, 46, 14, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.cream;
      context.fillRect(cx - 46, cy - 48, 92, 8);
    } else if (customer.hat === 'gardener') {
      context.fillStyle = '#d9b96a';
      context.beginPath();
      context.ellipse(cx, cy - 38, 58, 14, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.arc(cx, cy - 42, 30, Math.PI, 0);
      context.fill();
    } else if (customer.hat === 'smith') {
      context.fillStyle = '#3d2a1a';
      context.fillRect(cx - 44, cy - 46, 88, 14);
    } else {
      context.fillStyle = '#6b4423';
      context.beginPath();
      context.ellipse(cx, cy - 36, 60, 12, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.arc(cx, cy - 40, 32, Math.PI, 0);
      context.fill();
    }
    // Face.
    context.fillStyle = '#2e1f10';
    context.beginPath();
    context.arc(cx - 16, cy - 6, 4, 0, Math.PI * 2);
    context.arc(cx + 16, cy - 6, 4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#2e1f10';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(cx, cy + 8, 16, 0.15 * Math.PI, 0.85 * Math.PI);
    context.stroke();
    text(customer.name, cx, cy + 122, 20, PALETTE.cream, 'center', true);
  }

  function drawBubble(state) {
    const x = 300;
    const y = 78;
    const w = FIELD.width - x - 48;
    const h = 196;
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, w, h, 18);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    // Tail pointing at the customer.
    context.fillStyle = PALETTE.panel;
    context.beginPath();
    context.moveTo(x + 8, y + 120);
    context.lineTo(x - 34, y + 150);
    context.lineTo(x + 8, y + 168);
    context.closePath();
    context.fill();
    // Clue.
    text('“' + state.order.clue + '”', x + 28, y + 44, 26, PALETTE.text, 'left', true);
    // Target length, as blanks, with the first letter when the hint was bought.
    const word = state.order.word;
    let blanks = '';
    for (let i = 0; i < word.length; i += 1) blanks += (state.hintUsed && i === 0 ? word[0] : '_') + '  ';
    text(`Target:  ${blanks}  (${word.length} letters)`, x + 28, y + 92, 26, PALETTE.muted, 'left');
    // The chain: the twist, always visible while playing.
    const nextMult = state.chainStreak >= 1 ? 3 : 2;
    if (state.chainLetter !== null) {
      context.fillStyle = '#fff3c4';
      roundRect(context, x + 28, y + 112, w - 56, 62, 10);
      context.fill();
      text(`CHAIN ×${nextMult} — start your next word with “${state.chainLetter}” for ${nextMult}× coins!`, x + 44, y + 138, 22, PALETTE.chain, 'left', true);
      text(state.chainStreak >= 1
        ? `Chain streak: ${state.chainStreak} — chain again and it pays ×3!`
        : `Chain streak: ${state.chainStreak}`, x + 44, y + 164, 18, PALETTE.muted, 'left');
    } else {
      text('Chain tip: start a word with the last letter of your last word for ×2 coins — chain again for ×3.', x + 28, y + 140, 20, PALETTE.muted, 'left');
      text('A word with a golden letter pays double. Other valid words pay coins too.', x + 28, y + 168, 20, PALETTE.muted, 'left');
    }
  }

  function drawCurrentWord(state) {
    const word = state.picked.map((index) => state.tray[index].letter).join('');
    const shakeX = state.shake > 0 ? Math.sin(state.elapsed * 42) * 7 * state.shake : 0;
    const size = 54;
    const gap = 10;
    const total = Math.max(word.length, 1) * (size + gap) - gap;
    let x = FIELD.width / 2 - total / 2 + shakeX;
    const y = WORD_Y;
    for (let i = 0; i < Math.max(word.length, 1); i += 1) {
      const letter = word[i] || '';
      const golden = letter !== '' && state.tray[state.picked[i]].golden;
      context.fillStyle = letter === '' ? 'rgba(247,234,208,0.25)' : golden ? PALETTE.tileGold : PALETTE.tile;
      roundRect(context, x, y, size, size, 10);
      context.fill();
      context.strokeStyle = golden ? PALETTE.goldDark : PALETTE.panelEdge;
      context.lineWidth = 2;
      context.stroke();
      if (letter !== '') text(letter, x + size / 2, y + 40, 36, PALETTE.text, 'center', true);
      x += size + gap;
    }
  }

  function drawTray(state) {
    for (let i = 0; i < TRAY_SIZE; i += 1) {
      const tile = state.tray[i];
      const x = TRAY.x + i * (TRAY.size + TRAY.gap);
      const y = TRAY.y;
      const picked = state.picked.includes(i);
      context.fillStyle = tile.golden ? PALETTE.tileGold : PALETTE.tile;
      roundRect(context, x, y - (picked ? 12 : 0), TRAY.size, TRAY.size, 12);
      context.fill();
      context.strokeStyle = tile.golden ? PALETTE.goldDark : PALETTE.panelEdge;
      context.lineWidth = tile.golden ? 4 : 2;
      context.stroke();
      if (tile.golden) {
        context.fillStyle = PALETTE.goldDark;
        starPath(context, x + TRAY.size - 16, y - (picked ? 12 : 0) + 16, 12);
        context.fill();
        text('×2', x + TRAY.size - 6, y - (picked ? 12 : 0) + 42, 14, PALETTE.goldDark, 'right', true);
      }
      text(tile.letter, x + TRAY.size / 2, y - (picked ? 12 : 0) + 60, 44, picked ? PALETTE.muted : PALETTE.text, 'center', true);
      if (picked) {
        context.fillStyle = 'rgba(90,158,75,0.35)';
        roundRect(context, x, y - 12, TRAY.size, TRAY.size, 12);
        context.fill();
      }
    }
  }

  function drawButtons(state) {
    for (const button of BUTTONS) {
      const affordable = button.name === 'forge' ? state.coins >= FORGE_COST
        : button.name === 'hint' ? state.coins >= HINT_COST && !state.hintUsed : true;
      const disabled = button.name === 'hint' && state.hintUsed;
      context.fillStyle = affordable && !disabled ? PALETTE.panel : '#8a7355';
      roundRect(context, button.x, button.y, button.w, button.h, 12);
      context.fill();
      context.strokeStyle = PALETTE.panelEdge;
      context.lineWidth = 2;
      context.stroke();
      const label = button.name === 'hint' && state.hintUsed ? 'Hint used' : button.label;
      text(label, button.x + button.w / 2, button.y + 36, 22, affordable && !disabled ? PALETTE.text : PALETTE.cream, 'center', true);
    }
  }

  function drawMessage(state) {
    if (state.message.ttl <= 0 || state.message.text === '') return;
    const color = state.message.kind === 'bad' ? '#ff9a8a' : state.message.kind === 'good' ? '#bfe3a8' : PALETTE.cream;
    text(state.message.text, FIELD.width / 2, 648, 24, color, 'center', state.message.kind !== 'info');
  }

  function drawFloats(state) {
    for (let i = 0; i < state.floats.length; i += 1) {
      const float = state.floats[i];
      const rise = (1 - float.ttl / float.max) * 30;
      const alpha = Math.min(1, (float.ttl / float.max) * 2);
      context.save();
      context.globalAlpha = alpha;
      text(float.text, FIELD.width - 110, 372 - rise - i * 40, 30, PALETTE.gold, 'right', true);
      context.restore();
    }
  }

  function drawControlsLine() {
    text('Type letters or click tiles  ·  Enter submit  ·  Backspace undo  ·  Delete clear  ·  Esc pause  ·  Forge & Hint: click the buttons', FIELD.width / 2, 692, 19, PALETTE.cream, 'center', true);
  }

  function drawPlayfield(state) {
    drawBackdrop();
    drawHud(state);
    drawCustomer(state);
    drawBubble(state);
    drawCurrentWord(state);
    drawTray(state);
    drawButtons(state);
    drawFloats(state);
    drawMessage(state);
    drawControlsLine();
  }

  // `stars` (0-3) draws the day's stars inside the panel, under its title, so
  // they never cover the playfield behind the panel.
  function drawPanel(title, lines, prompt, accent, stars) {
    const starsRow = stars === undefined || stars === null ? 0 : 52;
    const width = 980;
    const height = 150 + starsRow + lines.length * 34 + 84;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(43,29,18,0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, width, height, 20);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 4;
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center', true);
    if (starsRow > 0) {
      for (let i = 0; i < 3; i += 1) {
        const cx = FIELD.width / 2 + (i - 1) * 72;
        context.fillStyle = i < stars ? PALETTE.gold : '#d8c49a';
        starPath(context, cx, y + 118, 22);
        context.fill();
        context.strokeStyle = PALETTE.goldDark;
        context.lineWidth = 2;
        context.stroke();
      }
    }
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      text(line.text, FIELD.width / 2, y + 132 + starsRow + i * 34, line.size || 22, line.color || PALETTE.muted, 'center', line.bold);
    }
    text(prompt, FIELD.width / 2, y + height - 36, 24, accent || PALETTE.accent, 'center', true);
  }

  const TITLE_LINES = [
    { text: 'Customers bring riddles — spell the word each one needs.', size: 23, color: PALETTE.text },
    { text: 'Click the letter tiles or type the letters, then press Enter to submit.', size: 22 },
    { text: 'THE TWIST: letters are shared — any valid word pays coins, and chaining pays double:', size: 22, color: PALETTE.chain, bold: true },
    { text: 'start a word with the last letter of your last word for ×2 coins — chain again for ×3!', size: 22, color: PALETTE.chain },
    { text: 'A word with a golden letter pays double  ·  Forge (10 coins) recasts the whole tray', size: 22 },
    { text: 'Hint (5 coins) reveals the first letter  ·  A wrong word costs a spark — 3 per day.', size: 22 },
    { text: 'One day: 5 customers, 90 seconds. Stars: finish the day for ★ · 130 ★★ · 190 ★★★', size: 22 },
    { text: 'Beat the clock: finish an order with 30 seconds or more left for +5 coins.', size: 22 },
    { text: 'Backspace undo  ·  Delete clear  ·  Esc pause', size: 22, color: PALETTE.text, bold: true },
  ];

  /** Paint one frame: the workshop, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawPlayfield(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('The Wordsmith’s Workshop', TITLE_LINES, 'Press Space or click to open the workshop', PALETTE.accent);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', [{ text: 'The customers will wait for you.', size: 24, color: PALETTE.text }], 'Press Esc or click to carry on');
      return;
    }
    if (screen === SCREEN_OVER) {
      const reason = state.dayReason === 'time' ? 'Time is up — the workshop closes!'
        : state.dayReason === 'sparks' ? 'Out of sparks — the day ends early.'
        : 'All five customers served — what a day!';
      const lines = [
        { text: reason, size: 24, color: PALETTE.text },
        { text: '', size: 22 },
        { text: `Coins earned: ${state.coins}     Customers served: ${state.served} / ${CUSTOMERS_PER_DAY}`, size: 24, color: PALETTE.text },
        { text: state.bestWord.word === '' ? 'No word scored today.' : `Best word: ${state.bestWord.word}  (+${state.bestWord.coins} coins)`, size: 22 },
        { text: `Best day ever: ${best} coins`, size: 22 },
      ];
      drawPanel('Day Over', lines, 'Press Space or click to play again', undefined, state.stars);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
