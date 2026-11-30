// The teaching stage: what Explain shows while it teaches the idea behind a mission (IDEA in
// ./teach.js), before it points at anything on screen. It follows what research says keeps people
// watching and learning: a problem first (a hook in big moving words), a guess before any answer,
// voice + moving pictures with only the key word on screen, the real thing (the 3D rover, with
// cinematic camera shots), and the player predicting and checking.
//
// Each beat names a scene (SCENE_NAMES). run() draws it from scratch, so Back and Next can jump
// anywhere, and animates it on the demo's clock, so pause, slow mode and jumps work as in the rest
// of Explain. A "try" beat waits for the player. Missions 1–3 play on the game's own 3D Mars with
// the real rover (rv, given to run()); the stage is see-through and draws words and cards on top.
// Mission 4's Earth and Mars are a small three.js scene (./ideas3d.js), loaded only when needed.
// Words drawn in the scenes are in LABELS below, in both languages.

const NS = 'http://www.w3.org/2000/svg';
const W = 960;
const H = 540;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t) => 1 - Math.pow(1 - t, 3);
const back = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); // a small overshoot
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const C = { ink: '#f4f6fb', dim: '#9aa3ba', card: '#161b2a', line: '#2f3750', orange: '#ff8a4c', cyan: '#7fd8ff', green: '#3ddc97', yellow: '#ffc94d', red: '#ff6b6b' };
const MONO = 'ui-monospace, Consolas, monospace';
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** The scenes a beat can name (tests check every IDEA beat names one of these). */
export const SCENE_NAMES = ['hook', 'guess', 'word', 'act', 'map', 'pick', 'space', 'joystick', 'plan', 'predict', 'alone'];

const LABELS = {
  en: {
    roverLang: 'The rover’s language', exact: ['exact', 'capital F', 'spelling', 'no brackets'],
    earth: 'Earth', mars: 'Mars', minutes: (n) => `${n} min`, stop: 'STOP', plan: 'PLAN', crash: 'Crash!',
    guess: 'Your guess', tryLabel: 'Your turn', tapSquare: 'Tap the square where it will stop', youSaid: 'Your guess',
  },
  te: {
    roverLang: 'Rover language', exact: ['exact', 'capital F', 'spelling tappu', 'brackets levu'],
    earth: 'Earth', mars: 'Mars', minutes: (n) => `${n} nimishaalu`, stop: 'STOP', plan: 'PLAN', crash: 'Guddukundi!',
    guess: 'Nee guess', tryLabel: 'Nee vanthu', tapSquare: 'Adi aage square nokku', youSaid: 'Nee guess',
  },
};

/** An SVG element with attributes and children. */
function S(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  el.append(...kids.flat().filter((k) => k != null && k !== false));
  return el;
}
const T = (x, y, text, attrs = {}) => S('text', { x, y, fill: C.ink, 'font-size': 22, 'font-family': SANS, 'font-weight': 600, ...attrs }, String(text));
// Big words over a live 3D scene: a dark outline keeps them readable on any background.
const BIG = { stroke: 'rgba(6,8,14,0.85)', 'stroke-width': 7, 'paint-order': 'stroke', 'stroke-linejoin': 'round' };
const at = (el, x, y, extra = '') => el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${extra}`);
const op = (el, v) => el.setAttribute('opacity', clamp01(v).toFixed(3));

/** An instruction card: a numbered rounded box with a label. */
function card(label, n, { w = 270, mono = false, color = C.line } = {}) {
  const box = S('rect', { x: 0, y: 0, width: w, height: 60, rx: 14, fill: C.card, stroke: color, 'stroke-width': 2 });
  const num = n == null ? null : S('g', {}, S('circle', { cx: 30, cy: 30, r: 15, fill: 'rgba(255,138,76,0.16)', stroke: C.orange, 'stroke-width': 1.5 }), T(30, 37, n, { 'text-anchor': 'middle', 'font-size': 16, fill: '#ffd2b8' }));
  const text = T(n == null ? 20 : 56, 38, label, { 'font-size': mono ? 22 : 20, 'font-family': mono ? MONO : SANS });
  const g = S('g', {}, box, num, text);
  g.box = box;
  g.text = text;
  return g;
}

/** A small flat rover, only for mission 4's inset (the other missions use the real 3D rover). */
function rover(scale = 1) {
  const wheel = (x) => S('circle', { cx: x, cy: 34, r: 13, fill: '#20242f', stroke: '#596179', 'stroke-width': 3 });
  return S('g', {},
    S('g', { transform: `scale(${scale})` },
      S('rect', { x: -10, y: -64, width: 8, height: 40, rx: 3, fill: '#9aa3ba' }),
      S('rect', { x: -26, y: -84, width: 40, height: 24, rx: 7, fill: '#d6dbe8' }),
      S('circle', { cx: 2, cy: -72, r: 7, fill: C.cyan }),
      S('rect', { x: -62, y: -26, width: 124, height: 46, rx: 12, fill: '#e8ecf5', stroke: '#9aa3ba', 'stroke-width': 2 }),
      S('rect', { x: -48, y: -16, width: 60, height: 14, rx: 4, fill: '#3b4462' }),
      wheel(-44), wheel(0), wheel(44)));
}

export function createIdeaStage(host) {
  const el = document.createElement('div');
  el.className = 'kvx-idea';
  el.dataset.overlay = '';
  const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet', role: 'img', class: 'kvx-idea-svg' });
  const layer3d = document.createElement('div');
  layer3d.className = 'kvx-idea-3d';
  const tryBox = document.createElement('div');
  tryBox.className = 'kvx-idea-try';
  const cc = document.createElement('p'); // subtitles (CC): off unless the player turns them on
  cc.className = 'kvx-idea-cc';
  cc.setAttribute('aria-live', 'off');
  el.append(layer3d, svg, tryBox, cc);
  host.append(el);
  let space = null; // the three.js Earth and Mars (mission 4), made on first use
  let spaceLoading = null;
  let lang = 'en';
  let rv = null; // the real rover's controls, for missions 1–3
  let sfx = null;
  // Each run gets a token. A run that was left (Back, Next, Skip) while it waited for something
  // outside the demo's clock (loading the 3D scene) must not draw over the beat that replaced it.
  let runToken = 0;
  const STALE = { stale: true };
  const L = () => LABELS[lang] || LABELS.en;
  const pick = (o) => (o && (o[lang] ?? o.en)) || '';
  const sound = (name) => sfx?.[name]?.();

  function clear() {
    svg.replaceChildren();
    tryBox.replaceChildren();
    tryBox.classList.remove('show');
    layer3d.classList.remove('show');
    svg.classList.remove('over3d');
    el.classList.remove('dim', 'picking');
  }

  // ---------------------------------------------------------------- motion helpers
  const fadeIn = (tw, node, ms = 450) => tw(ms, (k) => op(node, ease(k)));
  const slide = (tw, node, from, to, ms = 600, curve = ease) => tw(ms, (k) => at(node, lerp(from[0], to[0], curve(k)), lerp(from[1], to[1], curve(k))));
  const highlight = (c, on, color = C.orange) => {
    c.box.setAttribute('stroke', on ? color : C.line);
    c.box.setAttribute('stroke-width', on ? 3 : 2);
  };

  /**
   * The hook: two short lines slam in, the second with a punch, then stay while the voice asks the
   * question. Over the live 3D scene they sit in the upper middle.
   */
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
    const p = rv?.client(tile);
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
    if (!rv || !kind) return;
    rv.shot(kind);
  }

  // ---------------------------------------------------------------- scenes
  const scenes = {
    async hook(tw, until, beat) {
      if (!rv) return;
      rv.reset();
      shot('close');
      const lines = pick(beat.headline);
      const jobs = [headline(tw, lines)];
      // The headline already quotes the message, so the rover only answers with a "?".
      if (beat.bubble) jobs.push(tw(1400).then(() => puzzled(tw, rv.start())));
      else jobs.push(tw(900).then(() => pulse(tw, rv.start())));
      await Promise.all(jobs);
    },

    async guess(tw, until, beat) {
      if (rv) {
        rv.reset();
        shot('close');
      } else await showSpace(tw);
      const { buttons, note } = tryRow(beat.try.options, { label: L().guess });
      await until((done) => {
        const onClick = (e) => {
          const b = e.target.closest('.kvx-idea-option');
          if (!b || b.disabled) return;
          const opt = beat.try.options.find((o) => o.id === b.dataset.id);
          for (const x of buttons) x.disabled = true;
          b.classList.add(opt.ok ? 'right' : 'picked');
          say(note, pick(opt.why), opt.ok ? 'right' : 'info');
          sound(opt.ok ? 'pick' : 'add');
          tw(1700).then(done, () => {});
        };
        tryBox.addEventListener('click', onClick);
        return () => tryBox.removeEventListener('click', onClick);
      });
    },

    async word(tw, until, beat) {
      if (!rv) return;
      rv.reset();
      shot(beat.shot);
      if (beat.panel === 'exact') await tw(2400).then(() => exactRows(tw));
      else await pulse(tw, rv.start(), 2600);
    },

    async act(tw, until, beat) {
      if (!rv) return;
      rv.reset();
      shot('close');
      let lightUp;
      if (beat.lines) {
        const panel = codePanel(24, 24, L().roverLang.toUpperCase(), beat.lines);
        op(panel.g, 0);
        await fadeIn(tw, panel.g, 400);
        await typeRows(tw, panel.rows);
        lightUp = (i) => panel.rows.forEach((r, j) => r.setAttribute('fill', j === beat.lineOf[i] ? C.orange : '#ffd2b8'));
      } else {
        const cards = strip(beat.cards.map((c) => `${c}()`));
        await dropIn(tw, cards);
        lightUp = (i) => cards.forEach((c, j) => highlight(c, j === i));
      }
      await tw(250);
      shot('follow');
      const sim = await rv.run(beat.cmds, tw, lightUp);
      lightUp(-1);
      if (beat.mark) rv.mark([sim.end.x, sim.end.y]);
      if (sim.crashed) {
        const crash = T(W / 2, 140, L().crash, { 'text-anchor': 'middle', fill: C.red, 'font-size': 46, 'font-weight': 800, ...BIG, opacity: 0 });
        svg.append(crash);
        await tw(380, (k) => (op(crash, k), crash.setAttribute('transform', `translate(${W / 2} 140) scale(${back(k).toFixed(3)}) translate(${-W / 2} -140)`)));
      }
      await tw(500);
    },

    /** Predict on the map: tap the square where the rover will stop, then watch it go there. */
    async map(tw, until, beat) {
      if (!rv) return;
      const { setup, cmds, answer, right, wrong } = beat.try;
      const ready = async () => {
        rv.reset();
        if (setup.length) await rv.run(setup, tw, null, { fast: true });
        shot('wide');
      };
      await ready();
      const { note } = tryRow([], { label: L().tryLabel });
      const ask = () => say(note, L().tapSquare, 'ask');
      ask();
      el.classList.add('picking');
      let busy = false;
      await until((done) => {
        const onDown = async (e) => {
          if (busy || e.target.closest('.kvx-idea-try')) return;
          const tile = rv.tileAt(e.clientX, e.clientY);
          if (!tile) return;
          busy = true;
          el.classList.remove('picking');
          sound('pick');
          rv.mark([tile.x, tile.y]);
          say(note, '', '');
          try {
            await tw(350);
            shot('follow');
            const sim = await rv.run([...setup, ...cmds], tw, null, { from: setup.length });
            const ok = sim.end.x === answer[0] && sim.end.y === answer[1] && tile.x === answer[0] && tile.y === answer[1];
            say(note, pick(ok ? right : wrong), ok ? 'right' : 'wrong');
            sound(ok ? 'win' : 'error');
            if (ok) {
              await tw(1700);
              done();
              return;
            }
            await tw(1500);
            await ready();
            ask();
            el.classList.add('picking');
          } catch {
            /* left the beat mid-move: the next beat resets the rover */
          } finally {
            busy = false;
          }
        };
        el.addEventListener('pointerdown', onDown);
        return () => el.removeEventListener('pointerdown', onDown);
      });
    },

    /** Spot it: tap the one line the rover cannot understand. */
    async pick(tw, until, beat) {
      if (!rv) return;
      rv.reset();
      shot('close');
      const { buttons, note } = tryRow(beat.try.options, { code: Boolean(beat.try.code) });
      await until((done) => {
        const onClick = (e) => {
          const b = e.target.closest('.kvx-idea-option');
          if (!b || b.disabled) return;
          const opt = beat.try.options.find((o) => o.id === b.dataset.id);
          if (!opt.ok) {
            b.classList.add('fine');
            say(note, pick(beat.try.wrong), 'wrong');
            sound('error');
            return;
          }
          for (const x of buttons) x.disabled = true;
          b.classList.add('right');
          say(note, pick(beat.try.right), 'right');
          sound('win');
          puzzled(tw, rv.start()).then(() => tw(1600)).then(done, () => {});
        };
        tryBox.addEventListener('click', onClick);
        return () => tryBox.removeEventListener('click', onClick);
      });
    },

    // ---- mission 4: Earth and Mars in 3D
    async space(tw, until, beat) {
      const s = await showSpace(tw);
      s.setSignal(null);
      const hl = beat.headline ? headline(tw, pick(beat.headline)) : null;
      await tw(900, (k) => (s.spin(k), s.render()));
      await Promise.all([signal(tw, s, 5200), hl]);
      await tw(600);
    },
    async joystick(tw) {
      const s = await showSpace(tw);
      svg.classList.add('over3d');
      const ins = inset();
      let crashed = false;
      await signal(tw, s, 4200, {
        tag: L().stop,
        to: 0.45,
        onFrame: (k) => {
          const x = lerp(60, 238, Math.min(1, k * 1.15));
          at(ins.r, x, 120, k > 0.86 ? ` rotate(${Math.sin(k * 60) * 6})` : '');
          if (k > 0.86 && !crashed) {
            crashed = true;
            ins.label.textContent = L().crash;
            ins.label.setAttribute('fill', C.red);
            sound('crash');
          }
        },
      });
      await tw(900);
    },
    async plan(tw) {
      const s = await showSpace(tw);
      svg.classList.add('over3d');
      const ins = inset();
      op(ins.flag, 1);
      await signal(tw, s, 3600, { tag: L().plan });
      sound('move');
      // The plan has arrived: the rover drives around the rock and on to the flag, on its own.
      await tw(2600, (k) => {
        const x = lerp(60, 380, ease(k));
        const y = 120 - Math.sin(Math.min(1, Math.max(0, (x - 190) / 160)) * Math.PI) * 58;
        at(ins.r, x, y);
      });
      sound('win');
    },
    async predict(tw, until, beat) {
      const s = await showSpace(tw);
      svg.classList.add('over3d');
      s.setSignal(null);
      s.render();
      const ins = inset();
      at(ins.r, 200, 120);
      const { buttons, note } = tryRow(beat.try.options);
      await until((done) => {
        const onClick = (e) => {
          const b = e.target.closest('.kvx-idea-option');
          if (!b || b.disabled) return;
          const opt = beat.try.options.find((o) => o.id === b.dataset.id);
          if (!opt.ok) {
            b.classList.add('wrong');
            say(note, pick(beat.try.wrong), 'wrong');
            sound('error');
            return;
          }
          for (const x of buttons) x.disabled = true;
          b.classList.add('right');
          say(note, pick(beat.try.right), 'right');
          signal(tw, s, 1800, { tag: L().stop, to: 0.2, onFrame: (k) => at(ins.r, lerp(200, 238, Math.min(1, k * 3)), 120) })
            .then(() => ((ins.label.textContent = L().crash), ins.label.setAttribute('fill', C.red), sound('crash'), tw(1600)))
            .then(done, () => {});
        };
        tryBox.addEventListener('click', onClick);
        return () => tryBox.removeEventListener('click', onClick);
      });
    },
    async alone(tw) {
      const s = await showSpace(tw);
      svg.classList.add('over3d');
      s.setSignal(1);
      s.setClock(L().minutes(20));
      s.setTag(L().plan);
      s.render();
      const ins = inset();
      op(ins.flag, 1);
      at(ins.r, 380, 120);
      const ok = S('g', { opacity: 0 }, S('circle', { cx: 0, cy: 0, r: 22, fill: 'rgba(61,220,151,0.2)', stroke: C.green, 'stroke-width': 3 }), S('path', { d: 'M-9 0 L-2 8 L10 -8', stroke: C.green, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }));
      at(ok, 380, 40);
      ins.g.append(ok);
      await fadeIn(tw, ok, 500);
      await tw(1600, (k) => (s.spin(k), s.render()));
    },
  };
  // The names above are what tests check IDEA against; keep them in step with SCENE_NAMES.
  if (Object.keys(scenes).join() !== SCENE_NAMES.join()) console.error(`ideas.js: scenes [${Object.keys(scenes)}] differ from SCENE_NAMES [${SCENE_NAMES}]`);

  // ---------------------------------------------------------------- mission 4 helpers (3D)
  async function ensureSpace() {
    if (space) return space;
    spaceLoading ??= import('./ideas3d.js').then((m) => m.createSpace(layer3d)).then((s) => (space = s));
    return spaceLoading;
  }
  /** The 3D scene for the beat being run now; a beat that was left meanwhile stops here. */
  async function spaceNow() {
    const token = runToken;
    const s = await ensureSpace();
    if (token !== runToken) throw STALE;
    return s;
  }
  async function showSpace() {
    const s = await spaceNow();
    layer3d.classList.add('show');
    s.labels(L().earth, L().mars);
    s.setSignal(null); // each beat starts clean; the ones with a signal send their own
    s.render();
    return s;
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

  return {
    el,
    /**
     * Draw and animate one beat. Resolves when its animation (or the player's try) is done.
     * `ms` is how long the line is spoken, to time the key word to the moment the voice says it.
     */
    async run(mission, beat, { tween, until, lang: l, rover: game, sound: sounds, ms = 6000, caption = '', subtitles = false }) {
      const token = ++runToken;
      lang = l;
      sfx = sounds;
      clear();
      // Missions 1–3 use the real rover: the stage is see-through and words sit over the scene.
      const live = mission < 3 && Boolean(game);
      rv = live ? game : null;
      el.classList.toggle('live', live);
      el.classList.toggle('space', mission === 3);
      svg.setAttribute('preserveAspectRatio', live ? 'xMidYMin meet' : 'xMidYMid meet');
      el.lang = l === 'te' ? 'te-Latn' : 'en';
      cc.textContent = caption;
      el.classList.toggle('cc', subtitles);
      const scene = scenes[beat.scene];
      if (!scene || (mission < 3 && !game)) return; // no 3D world (it failed to load): the voice and rail still teach
      // Once this run has been replaced, its waits stop instead of drawing over the new beat.
      const current = () => token === runToken;
      const tw = (t, onFrame) => (current() ? tween(t, onFrame) : Promise.reject(STALE));
      const wait = (listen) => (current() ? until(listen) : Promise.reject(STALE));
      // The key word lands when the voice reaches it (its place in the sentence, as a share of the line).
      const key = pick(beat.key);
      const keyAt = key ? Math.max(300, Math.min(ms - 2400, ms * Math.max(0, caption.toLowerCase().indexOf(key.toLowerCase())) / Math.max(1, caption.length))) : 0;
      try {
        await Promise.all([scene(tw, wait, beat), key ? tw(keyAt).then(() => keyWord(tw, key)) : null]);
      } catch (err) {
        if (err !== STALE) throw err;
      }
    },
    /** Get the 3D scene ready ahead of time (mission 4), so its first beat starts at once. */
    warm(mission) {
      if (mission === 3) ensureSpace().catch(() => {});
    },
    /** Show or hide the subtitles line while a beat plays. */
    subtitles(on) {
      el.classList.toggle('cc', on);
    },
    show(on) {
      el.classList.toggle('show', on);
      if (!on) {
        runToken++; // anything still running stops drawing
        clear();
      }
    },
    destroy() {
      space?.dispose();
      space = null;
      el.remove();
    },
  };
}
