// A tiny "director" for animated how-to-play demos: a ghost cursor that moves, clicks and drags
// copies of real controls over the game, while the game itself does the real work.
//
// The explanation rides next to the cursor (say()), with a spotlight ring on the active control,
// a reading-time progress bar, and Pause / Next / Speed controls so humans can read at their own
// pace. Motion uses transform/opacity only.
//
// All timing (pause, slow and step modes, Skip, Next, Previous) is the shared timeline in
// app/shared/motion/timeline.js; this file only draws. play(beats) runs a demo to the end and rejects with
// Interrupted('cancel') when the player skips it, or with a real error if a beat breaks.

import { frameLoop } from '../../shared/motion/frame-loop.js';
import { createTimeline, Interrupted } from '../../shared/motion/timeline.js';

export { Interrupted };

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const POINTER = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 2.5l13.5 11.2-6.3.6 3.6 6.9-2.6 1.3-3.6-6.9-4.6 4.4z" fill="#ffffff" stroke="#10131c" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const GAP = 20; // distance between the cursor tip and its caption
const EDGE = 8; // keep the caption this far inside the game
const SPOT_PAD = 6; // breathing room around the spotlighted element

/** @param {HTMLElement} root A positioned element the cursor moves over. */
export function createDirector(root) {
  const dim = document.createElement('div');
  dim.className = 'kvx-dim';
  const spotlightEl = document.createElement('div');
  spotlightEl.className = 'kvx-spotlight';
  const cursor = document.createElement('div');
  cursor.className = 'kvx-cursor';
  cursor.innerHTML = `${POINTER}<i></i>`;
  const tip = document.createElement('div');
  tip.className = 'kvx-tip';
  tip.setAttribute('role', 'status');

  const tipHead = document.createElement('div');
  tipHead.className = 'kvx-tip-head';
  const tipStep = document.createElement('span');
  tipStep.className = 'kvx-tip-step';
  const tipKey = document.createElement('kbd');
  tipKey.className = 'kvx-tip-key';
  tipHead.append(tipStep, tipKey);

  const tipBody = document.createElement('div');
  tipBody.className = 'kvx-tip-body';
  const tipHint = document.createElement('div');
  tipHint.className = 'kvx-tip-hint';
  const tipTrack = document.createElement('div');
  tipTrack.className = 'kvx-tip-track';
  const tipBar = document.createElement('i');
  tipBar.className = 'kvx-tip-bar';
  tipTrack.append(tipBar);
  tip.append(tipHead, tipBody, tipHint, tipTrack);

  // Overlays sit on top of the game (the audit skips elements marked data-overlay).
  dim.dataset.overlay = spotlightEl.dataset.overlay = cursor.dataset.overlay = tip.dataset.overlay = '';
  root.append(dim, spotlightEl, cursor, tip);

  let pos = { x: 0, y: 0 };
  let ghost = null;
  let box = { w: 0, h: 0 }; // the root's size
  let tipSize = { w: 0, h: 0 };
  let side = { left: false, up: false }; // which side of the cursor the caption sits on
  let hints = { paused: 'Paused · Space to resume · → Next', step: 'Step mode · Space or → Next', hover: 'Paused while you read · move away to continue' };
  let onState = null;

  const tl = createTimeline(frameLoop, {
    onState: (s) => {
      tip.classList.toggle('paused', s.paused);
      tip.classList.toggle('step-wait', s.mode === 'step' && !s.paused);
      tipHint.textContent = s.held ? hints.hover : s.paused ? hints.paused : s.mode === 'step' ? hints.step : '';
      onState?.(s);
    },
  });

  // Resting the mouse on a caption pauses the demo, like a carousel or a toast: reading wins over
  // the script. Moving away continues. Touch has no hover, so taps never leave it stuck paused.
  tip.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && tip.classList.contains('show') && tl.hold('hover'));
  tip.addEventListener('pointerleave', () => tl.release('hover'));

  const place = (el, p) => (el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`);
  const setBar = (ratio) => (tipBar.style.transform = `scaleX(${clamp(ratio, 0, 1).toFixed(3)})`);
  const dropGhost = () => {
    ghost?.remove();
    ghost = null;
  };

  /** Choose the caption's side once per move (from where the cursor is heading), so it never flips mid-glide. */
  function chooseSide(p) {
    side = { left: p.x + GAP + tipSize.w > box.w - EDGE, up: p.y + GAP + tipSize.h > box.h - EDGE };
  }

  /** Put the cursor, any dragged copy and the caption where they belong for the current position. */
  function follow() {
    place(cursor, pos);
    if (ghost) place(ghost, { x: pos.x - ghost.offsetWidth / 2, y: pos.y - ghost.offsetHeight / 2 });
    if (!tip.classList.contains('show')) return;
    const x = side.left ? pos.x - GAP - tipSize.w : pos.x + GAP;
    const y = side.up ? pos.y - GAP - tipSize.h : pos.y + GAP;
    place(tip, { x: clamp(x, EDGE, box.w - tipSize.w - EDGE), y: clamp(y, EDGE, box.h - tipSize.h - EDGE) });
  }

  /** A target element's box in the root's coordinates (scrolled into view first), or null for a point. */
  function boxOf(target) {
    if (!(target instanceof Element)) return null;
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = target.getBoundingClientRect();
    const o = root.getBoundingClientRect();
    return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
  }

  /** Highlight a target with a soft spotlight ring: a rounded box for an element, a circle for a point on the map. */
  function spotlight(b) {
    if (!b) return spotlightEl.classList.remove('show');
    spotlightEl.classList.toggle('round', Boolean(b.round));
    const x = clamp(b.x - SPOT_PAD, 2, Math.max(2, root.clientWidth - 20));
    const y = clamp(b.y - SPOT_PAD, 2, Math.max(2, root.clientHeight - 20));
    spotlightEl.style.width = `${Math.max(24, b.w + SPOT_PAD * 2).toFixed(1)}px`;
    spotlightEl.style.height = `${Math.max(24, b.h + SPOT_PAD * 2).toFixed(1)}px`;
    place(spotlightEl, { x, y });
    spotlightEl.classList.add('show');
  }

  /** Hide every overlay and park it at the origin (hidden elements near an edge would still widen the layout). */
  function tidy() {
    dropGhost();
    dim.classList.remove('show');
    spotlightEl.classList.remove('show');
    cursor.classList.remove('show', 'press');
    tip.classList.remove('show', 'fresh', 'paused', 'step-wait');
    tl.release('hover');
    setBar(0);
    pos = { x: 0, y: 0 };
    place(cursor, pos);
    place(tip, pos);
    place(spotlightEl, pos);
  }

  return {
    /** Begin a new demo; any earlier one is cancelled. */
    start(opts = {}) {
      if (opts.hints) hints = { ...hints, ...opts.hints };
      if (opts.onState) onState = opts.onState;
      box = { w: root.clientWidth, h: root.clientHeight };
      pos = { x: box.w * 0.5, y: box.h * 0.55 };
      setBar(0);
      follow();
      dim.classList.add('show');
      cursor.classList.add('show');
      tl.start();
    },

    get running() {
      return tl.running;
    },
    get paused() {
      return tl.paused;
    },
    get mode() {
      return tl.mode;
    },
    setMode: (m) => tl.setMode(m),
    setHints(next) {
      hints = { ...hints, ...next };
      tl.setMode(tl.mode); // redraw the hint
    },
    pause: () => tl.pause(),
    resume: () => tl.resume(),
    togglePause: () => tl.togglePause(),
    /** Cut the current beat short and go to the next one. */
    next() {
      dropGhost();
      tl.next();
    },
    /** Cut the current beat short and go back to the previous one. */
    prev() {
      dropGhost();
      tl.prev();
    },

    /** Run the beats (see play() in app/shared/motion/timeline.js). */
    play: (beats, opts) => tl.play(beats, opts),

    /** Animate something else for `ms` on the demo's clock: onFrame(k) gets 0 → 1 (pauses and jumps with the demo). */
    tween: (ms, onFrame) => tl.wait(ms, onFrame),
    /** Wait for the viewer (a "try it" moment): see until() in app/shared/motion/timeline.js. */
    until: (listen) => tl.until(listen),

    /**
     * Hide the pointer, caption and spotlight while something else teaches (Explain's teaching
     * stage), or bring them back. The timeline keeps running either way.
     */
    pointer(on) {
      for (const el of [dim, cursor]) el.classList.toggle('show', on);
      if (!on) {
        tip.classList.remove('show', 'fresh');
        spotlightEl.classList.remove('show');
        tl.release('hover');
      }
    },

    /** A pause, with the caption's reading bar running down. `holdInStep` waits for Next in step mode. */
    sleep(ms, { holdInStep = false } = {}) {
      return tl.wait(ms, (k, { held }) => setBar(held && holdInStep ? 1 : 1 - k), { hold: holdInStep }).finally(() => setBar(0));
    },

    /** Show an explanation right next to the cursor. It follows the cursor until the next one. */
    say(text, { badge = 'DEMO', key = '' } = {}) {
      if (!tl.running) throw new Interrupted('cancel');
      tipStep.textContent = badge;
      tipKey.textContent = key;
      tipKey.hidden = !key;
      tipBody.textContent = text;
      tip.classList.remove('show', 'fresh');
      box = { w: root.clientWidth, h: root.clientHeight };
      tipSize = { w: tip.offsetWidth, h: tip.offsetHeight };
      chooseSide(pos);
      tip.classList.add('show');
      void tip.offsetWidth;
      tip.classList.add('fresh');
      follow();
    },

    /** Glide the cursor to an element or point (in the root's coordinates). */
    moveTo(target, ms = 900) {
      const b = boxOf(target);
      spotlight(b || (target && { x: target.x - 34, y: target.y - 34, w: 68, h: 68, round: true })); // a point: ring it
      const from = { ...pos };
      const to = b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : target;
      chooseSide(to);
      return tl.wait(ms, (k) => {
        const e = ease(k);
        pos = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
        follow();
      });
    },

    /** A click: the cursor dips and a ring ripples out. */
    async press() {
      cursor.classList.remove('press');
      void cursor.offsetWidth;
      cursor.classList.add('press');
      await tl.wait(260);
    },

    /** Move to a control and click it. The caller performs the real action afterwards. */
    async click(target, ms = 900) {
      await this.moveTo(target, ms);
      await this.press();
    },

    /** Drag a copy of `chip` to `target`; the caller performs the real drop afterwards. */
    async drag(chip, target, ms = 1100) {
      await this.click(chip, 800);
      ghost = chip.cloneNode(true);
      ghost.classList.add('kvx-ghost');
      ghost.dataset.overlay = '';
      ghost.removeAttribute('title');
      root.append(ghost);
      follow();
      try {
        await this.moveTo(target, ms);
      } finally {
        dropGhost();
      }
    },

    /** Stop the demo and tidy up. Safe to call more than once. */
    cancel() {
      tl.cancel();
      tidy();
    },
  };
}
