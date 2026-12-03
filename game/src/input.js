// Keyboard and pointer input. Every key press joins ONE queue, in the order it
// arrived — letters and one-shot presses together — and the loop takes the queue
// once a frame and applies each event in that order. Keeping one queue matters:
// with letters and presses in separate queues, two keys that land in the same
// frame lose their order, so a Backspace and the letter retyped after it could
// be applied the wrong way round (the letter was dropped: the tile it needed
// was still marked picked), and a Delete could run before letters typed ahead
// of it and fail to clear them. In one queue, each event sees the ones before it.
//
// Note: every letter key types its letter, so the forge and hint have no letter shortcut —
// they are buttons the player clicks. That keeps words with C, F, H or P spellable.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_CLEAR = 8;
export const ACTION_BACKSPACE = 16;

const CONFIRM = new Set(['Space']);
const SUBMIT = new Set(['Enter']);
const PAUSE = new Set(['Escape']);

export function createInput(target) {
  // { kind: 'letter', letter } or { kind: 'action', action }, arrival order.
  let events = [];
  let clicks = [];

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) events.push({ kind: 'action', action: ACTION_CONFIRM });
    } else if (SUBMIT.has(event.code)) {
      if (!event.repeat) events.push({ kind: 'action', action: ACTION_SUBMIT });
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) events.push({ kind: 'action', action: ACTION_PAUSE });
    } else if (event.code === 'Delete') {
      if (!event.repeat) events.push({ kind: 'action', action: ACTION_CLEAR });
    } else if (event.code === 'Backspace') {
      if (!event.repeat) events.push({ kind: 'action', action: ACTION_BACKSPACE });
    } else if (event.code.startsWith('Key')) {
      if (!event.repeat) events.push({ kind: 'letter', letter: event.code.slice(3) });
    } else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: nothing held here needs it.
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    clicks.push({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  });

  return {
    /** The key events since the last call, in arrival order. */
    takeEvents() {
      const taken = events;
      events = [];
      return taken;
    },
    /** Pointer clicks since the last call, in canvas CSS pixels. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
  };
}
