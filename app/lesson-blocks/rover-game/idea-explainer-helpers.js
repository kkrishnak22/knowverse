// The drawing helpers of Explain's teaching stage (idea-explainer.js): big headlines and key words,
// the "your turn" options, cards, the map, code panels, the camera, mission 4's inset and signal.
// Made once per stage by makeTheStageHelpers(st), where `st` holds the stage's pieces and state.

import { BIG, C, H, MONO, S, T, W, at, back, card, clamp01, ease, lerp, op, out, rover, waitForATap } from './idea-explainer-drawing.js';

export function makeTheStageHelpers(st) {
  const { svg, tryBox, el, L, pick, sound } = st;

  // ---------------------------------------------------------------- motion helpers
  const fadeIn = (tw, node, ms = 450) => tw(ms, (k) => op(node, ease(k)));
  const slide = (tw, node, from, to, ms = 600, curve = ease) => tw(ms, (k) => at(node, lerp(from[0], to[0], curve(k)), lerp(from[1], to[1], curve(k))));
  const highlight = (c, on, color = C.orange) => {
    c.box.setAttribute('stroke', on ? color : C.line);
    c.box.setAttribute('stroke-width', on ? 3 : 2);
  };

  /** The hook: two short lines slam in, the second with a punch, and stay while the voice asks the
   *  question. Over the live 3D scene they sit in the upper middle. */
  async function headline(tw, lines) {
    const [a, b] = lines;
    const l1 = T(W / 2, 150, a, { 'text-anchor': 'middle', 'font-size': 50, 'font-weight': 800, ...BIG, opacity: 0 });
    const l2 = T(W / 2, 214, b, { 'text-anchor': 'middle', 'font-size': 40, 'font-weight': 800, fill: C.yellow, ...BIG, opacity: 0 });
    const bar = S('rect', { x: W / 2, y: 236, width: 0, height: 5, rx: 2.5, fill: C.yellow });
    svg.append(l1, l2, bar);
    sound('tick');
    await tw(520, (k) => (op(l1, out(k)), at(l1, 0, 26 * (1 - out(k)))));
    sound('unlock');
    await tw(560, (k) => {
      op(l2, out(k));
      const s = back(k);
      l2.setAttribute('transform', `translate(${W / 2} 214) scale(${s.toFixed(3)}) translate(${-W / 2} -214)`);
      const w = 260 * out(k);
      bar.setAttribute('x', (W / 2 - w / 2).toFixed(1));
      bar.setAttribute('width', w.toFixed(1));
    });
    return [l1, l2, bar];
  }

  /**
   * The one word to remember, as the voice says it: letters rise one by one, big and centred,
   * then the word settles into the top-left corner as a label for the rest of the beat.
   */
  async function keyWord(tw, word) {
    const g = S('g', {});
    const size = word.length > 10 ? 64 : 84;
    const probe = T(0, 0, word, { 'font-size': size, 'font-weight': 900, 'letter-spacing': 2 });
    svg.append(probe);
    let total = 400;
    try {
      total = probe.getComputedTextLength();
    } catch {
      /* not laid out yet: an estimate is fine */
    }
    const letters = [...word].map((ch, i) => {
      let x = 0;
      try {
        x = probe.getSubStringLength(0, i);
      } catch {
        x = (total / word.length) * i;
      }
      const t = T(W / 2 - total / 2 + x, H / 2, ch, { 'font-size': size, 'font-weight': 900, ...BIG, opacity: 0 });
      g.append(t);
      return t;
    });
    probe.remove();
    const glow = S('rect', { x: W / 2, y: H / 2 + 22, width: 0, height: 6, rx: 3, fill: C.cyan });
    g.append(glow);
    svg.append(g);
    sound('unlock');
    await tw(380 + letters.length * 45, (k) => {
      letters.forEach((t, i) => {
        const p = clamp01((k * (380 + letters.length * 45) - i * 45) / 380);
        op(t, out(p));
        t.setAttribute('dy', (34 * (1 - back(p))).toFixed(1));
      });
      const w = total * out(k);
      glow.setAttribute('x', (W / 2 - w / 2).toFixed(1));
      glow.setAttribute('width', w.toFixed(1));
    });
    await tw(1100);
    // Settle into the corner, small: the idea stays named while the scene goes on.
    const to = { x: 24 + (total * 0.32) / 2 - W / 2, y: 40 - H / 2, s: 0.32 };
    await tw(520, (k) => {
      const e = ease(k);
      const s = lerp(1, to.s, e);
      g.setAttribute('transform', `translate(${(W / 2) + to.x * e} ${(H / 2) + to.y * e}) scale(${s.toFixed(3)}) translate(${-W / 2} ${-H / 2})`);
    });
    return g;
  }

  /** The "your turn" box: a short label and a row of options (the voice says what to do). */
  function tryRow(options, { code = false, label = L().tryLabel } = {}) {
    tryBox.replaceChildren();
    const head = document.createElement('div');
    head.className = 'kvx-idea-try-head';
    head.textContent = label;
    const row = document.createElement('div');
    row.className = 'kvx-idea-options';
    const buttons = options.map((o) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `kvx-idea-option${code ? ' code' : ''}`;
      b.textContent = pick(o);
      b.dataset.id = o.id;
      row.append(b);
      return b;
    });
    const note = document.createElement('p');
    note.className = 'kvx-idea-note';
    note.setAttribute('role', 'status');
    tryBox.append(head, row, note);
    tryBox.classList.add('show');
    return { buttons, note };
  }
  const say = (note, text, kind) => {
    note.textContent = text;
    note.className = `kvx-idea-note ${kind}`;
  };
  /** Wait for the right option: a wrong tap gets a hint; the right one closes the row, then afterRight() plays. */
  function waitForTheRightOption(until, beat, { buttons, note }, wrongLook, afterRight) {
    return waitForATap(tryBox, until, beat.try.options, (b, opt, done) => {
      if (!opt.ok) {
        b.classList.add(wrongLook);
        say(note, pick(beat.try.wrong), 'wrong');
        sound('error');
        return;
      }
      for (const x of buttons) x.disabled = true;
      b.classList.add('right');
      say(note, pick(beat.try.right), 'right');
      afterRight().then(done, () => {});
    });
  }

  // ---------------------------------------------------------------- the real rover (missions 1–3)

  /** A row of instruction cards across the top, like a program read left to right. */
  function strip(labels, { w = 180, y = 8 } = {}) {
    const gap = 14;
    const total = labels.length * w + (labels.length - 1) * gap;
    const x0 = (W - total) / 2;
    return labels.map((label, i) => {
      const c = card(label, i + 1, { w, mono: true });
      c.home = [x0 + i * (w + gap), y];
      at(c, ...c.home);
      svg.append(c);
      return c;
    });
  }

  /** Cards drop in from above, one after another, with a click each. */
  async function dropIn(tw, cards) {
    for (const c of cards) op(c, 0);
    for (const c of cards) {
      op(c, 1);
      sound('add');
      await slide(tw, c, [c.home[0], -80], c.home, 420, back);
    }
  }

  /** Where a map square is, in the drawing's coordinates (to put a label on the rover). */
  function onMap(tile) {
    const p = st.rv?.client(tile);
    const ctm = svg.getScreenCTM();
    if (!p || !ctm) return { x: W / 2, y: H / 2 };
    const pt = svg.createSVGPoint();
    pt.x = p.x;
    pt.y = p.y;
    const q = pt.matrixTransform(ctm.inverse());
    return { x: q.x, y: q.y };
  }

  /** A ring that pulses around the rover: "this one". */
  async function pulse(tw, tile, ms = 2200) {
    const p = onMap(tile);
    const r = S('circle', { cx: p.x, cy: p.y - 10, r: 40, fill: 'none', stroke: C.cyan, 'stroke-width': 3, opacity: 0 });
    svg.append(r);
    await tw(ms, (k) => {
      const ph = (k * 2) % 1;
      r.setAttribute('r', (34 + ph * 30).toFixed(1));
      op(r, Math.sin(Math.min(1, k * 1.2) * Math.PI) * (1 - ph * 0.6));
    });
    r.remove();
  }

  /** A "?" bubble over a square: the rover does not understand. */
  async function puzzled(tw, tile) {
    const p = onMap(tile);
    const q = S('g', { opacity: 0 }, S('circle', { cx: 0, cy: 0, r: 30, fill: 'rgba(20,24,38,0.92)', stroke: C.yellow, 'stroke-width': 3 }), T(0, 12, '?', { 'text-anchor': 'middle', 'font-size': 34, fill: C.yellow }));
    svg.append(q);
    sound('error');
    await tw(600, (k) => (op(q, k), at(q, p.x, p.y - 80, ` scale(${back(k).toFixed(3)})`)));
    return q;
  }

  function codePanel(x, y, title, lines, w = 380) {
    const g = S('g', {},
      S('rect', { x: 0, y: 0, width: w, height: 60 + lines.length * 46, rx: 16, fill: 'rgba(15,19,32,0.94)', stroke: C.line, 'stroke-width': 2 }),
      T(22, 36, title, { fill: C.dim, 'font-size': 16, 'letter-spacing': 1 }));
    const rows = lines.map((line, i) => {
      const t = T(22, 82 + i * 46, '', { 'font-family': MONO, 'font-size': 24, fill: '#ffd2b8' });
      t.full = line;
      g.append(t);
      return t;
    });
    at(g, x, y);
    svg.append(g);
    return { g, rows };
  }

  const typeRows = async (tw, rows, perChar = 60) => {
    for (const row of rows) {
      await tw(row.full.length * perChar, (k) => {
        const n = Math.round(k * row.full.length);
        if (n > row.textContent.length) sound('tick');
        row.textContent = row.full.slice(0, n);
      });
      await tw(120);
    }
  };

  /** The spelling rows of "exact": one right, three that would stop the rover. */
  async function exactRows(tw) {
    el.classList.add('dim');
    const rows = [['forward(3)', true], ['Forward(3)', false], ['forwrd(3)', false], ['forward 3', false]];
    const notes = L().exact;
    for (const [i, [code, good]] of rows.entries()) {
      const g = S('g', { opacity: 0 },
        S('rect', { x: 0, y: 0, width: 600, height: 64, rx: 14, fill: good ? 'rgba(61,220,151,0.12)' : 'rgba(255,107,107,0.12)', stroke: good ? C.green : C.red, 'stroke-width': 2 }),
        S('path', { d: good ? 'M26 32 L36 42 L54 20' : 'M28 21 L50 43 M50 21 L28 43', stroke: good ? C.green : C.red, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }),
        T(80, 42, code, { 'font-family': MONO, 'font-size': 26, fill: '#ffd2b8' }),
        T(580, 41, notes[i], { 'text-anchor': 'end', fill: good ? C.green : C.red, 'font-size': 19 }));
      const y = 120 + i * 80;
      svg.append(g);
      sound(good ? 'add' : 'error');
      await tw(420, (k) => (op(g, k), at(g, 180 + 30 * (1 - ease(k)), y)));
      await tw(260);
    }
  }

  /** Camera for this beat: close on the rover, follow it, or the whole map. */
  function shot(kind) {
    if (!st.rv || !kind) return;
    st.rv.shot(kind);
  }

  /** The little inset of mission 4: a rover rolling towards a rock (or around it to a flag). */
  function inset() {
    const g = S('g', {});
    g.append(S('rect', { x: 0, y: 0, width: 420, height: 170, rx: 18, fill: 'rgba(15,19,32,0.92)', stroke: C.line, 'stroke-width': 2 }),
      S('rect', { x: 14, y: 110, width: 392, height: 46, rx: 10, fill: '#3a1d12' }));
    const rock = S('path', { d: 'M0 0 q8 -34 34 -30 q26 4 26 30 z', fill: '#6b4a3a', stroke: '#3d281e', 'stroke-width': 2 });
    at(rock, 280, 128);
    const flag = S('g', { opacity: 0 }, S('line', { x1: 0, y1: 0, x2: 0, y2: -54, stroke: '#cfd6e6', 'stroke-width': 3 }), S('path', { d: 'M0 -54 L30 -45 L0 -36 Z', fill: C.green }));
    at(flag, 390, 128);
    const r = rover(0.42);
    at(r, 60, 120);
    const label = T(210, 40, '', { 'text-anchor': 'middle', 'font-size': 20 });
    g.append(rock, flag, r, label);
    at(g, 270, 356); // bottom centre: clear of both planets and their labels
    svg.append(g);
    return { g, rock, flag, r, label };
  }

  /** A signal travelling from Earth to Mars over `ms`, with a clock that counts to 20 minutes. */
  async function signal(tw, s, ms, { tag = '', from = 0, to = 1, onFrame } = {}) {
    s.setTag(tag);
    await tw(ms, (k) => {
      const p = lerp(from, to, k);
      s.setSignal(p);
      s.setClock(L().minutes(Math.round(p * 20)));
      onFrame?.(k, p);
      s.render();
    });
  }

  return { fadeIn, slide, highlight, headline, keyWord, tryRow, say, waitForTheRightOption, strip, dropIn, onMap, pulse, puzzled, codePanel, typeRows, exactRows, shot, inset, signal };
}
