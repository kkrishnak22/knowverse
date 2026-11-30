// The journey map: a course drawn as an adventure. Chapters are worlds, levels are stops on a road
// that climbs from the first level (bottom) to the newest chapter (top). Nothing is locked: any
// stop opens its level card. The map only shows the way: what is done (gold, with stars), where
// the learner is (the rover), what is next in order, and what was skipped.
//
//   mountJourney(el, { course, modules, lessons }, { t, title }) → cleanup
//
// Motion uses the shared frame loop and goes idle when nothing moves; reduced motion is honoured.
// Words come from the caller's translator (`t`), so the Learn screen keeps one string table.

import { h, fill, icon } from '../../core/ui.js';
import { inLang, getUi, setUi } from '../../core/store.js';
import { loadProgress, levelState, nextInOrder, skippedBefore, starsFor, chapterState } from '../../core/progress.js';
import { levelIds } from '../../core/course.js';
import { frameLoop, ACTIVE, IDLE } from '../../engine/loop.js';
import { layoutJourney, roadSegment, pointOnSegment, STOP_R, minutesFor } from './layout.js';
import { drawScenery, worldOf } from './art.js';

const NS = 'http://www.w3.org/2000/svg';
const S = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  el.append(...kids.flat().filter((k) => k != null && k !== false));
  return el;
};
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reduced = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const STAR = 'M0 -9 L2.6 -2.8 L9.3 -2.8 L3.9 1.2 L5.9 7.6 L0 3.8 L-5.9 7.6 L-3.9 1.2 L-9.3 -2.8 L-2.6 -2.8 Z';

/** A tiny rover, seen from the side: the learner's token on the map. */
function roverToken() {
  const wheel = (x) => S('circle', { cx: x, cy: 10, r: 5, fill: '#20242f', stroke: '#aab2c5', 'stroke-width': 1.5 });
  return S('g', { class: 'jr-rover', 'aria-hidden': 'true' },
    S('ellipse', { cx: 0, cy: 16, rx: 22, ry: 4, fill: '#000', opacity: 0.35 }),
    S('rect', { x: -4, y: -26, width: 3, height: 16, fill: '#aab2c5' }),
    S('rect', { x: -10, y: -34, width: 16, height: 9, rx: 3, fill: '#e8ecf5' }),
    S('circle', { cx: 2, cy: -29.5, r: 2.6, fill: '#7fd8ff' }),
    S('rect', { x: -22, y: -10, width: 44, height: 16, rx: 5, fill: '#e8ecf5', stroke: '#9aa3ba' }),
    wheel(-14), wheel(0), wheel(14));
}

export function mountJourney(el, data, { t }) {
  const { course, modules } = data;
  const ids = levelIds(data);
  const uid = `jr${Math.random().toString(36).slice(2, 7)}`;
  const chapters = modules.map((m) => ({ id: m.module.id, note: m.module, levels: m.lessons.filter((l) => !l.placeholder) }));
  const allLevels = chapters.flatMap((c) => c.levels);

  const scroller = h('div', { class: 'jr-scroll', tabindex: '-1' });
  const svg = S('svg', { class: 'jr-map', role: 'presentation' });
  const sceneG = S('g', { 'aria-hidden': 'true' });
  const roadG = S('g', { class: 'jr-road' });
  const stopsG = S('g', { class: 'jr-stops' });
  const bannersG = S('g', { class: 'jr-banners' });
  svg.append(sceneG, roadG, bannersG, stopsG);
  scroller.append(svg);

  const hud = h('header', { class: 'jr-hud' });
  const card = h('section', { class: 'jr-card', role: 'dialog', 'aria-modal': 'false', hidden: true });
  const list = h('nav', { class: 'sr-only', 'aria-label': t('journeyList') });
  const root = h('div', { class: 'jr' }, scroller, hud, card, list);
  fill(el, root);

  let map = null;
  let stopEls = new Map();
  let rover = null;
  let width = 0;
  let open = null; // the level id whose card is open
  let fly = null; // the running camera move
  let bob = null; // the rover's little idle bob

  // ---------- drawing ----------
  function draw() {
    width = scroller.clientWidth || el.clientWidth || 800;
    map = layoutJourney(chapters, width);
    svg.setAttribute('viewBox', `0 0 ${map.width} ${map.height}`);
    svg.setAttribute('width', map.width);
    svg.setAttribute('height', map.height);
    sceneG.replaceChildren();
    drawScenery(sceneG, map, uid, t('soonIsland'));
    drawRoad();
    drawBanners();
    drawStops();
    drawHud();
    drawList();
  }

  const progress = () => loadProgress();
  const stopOf = (id) => map.stops.find((s) => s.id === id);

  function drawRoad() {
    const p = progress();
    roadG.replaceChildren();
    map.stops.forEach((s, i) => {
      const next = map.stops[i + 1];
      if (!next) return;
      const world = worldOf(s.chapter);
      const a = levelState(p, ids, s.id);
      const b = levelState(p, ids, next.id);
      const d = roadSegment(s, next);
      roadG.append(S('path', { d, class: 'jr-road-bed' }));
      // Walked (both ends done): solid and lit. Passed over: dotted amber. Ahead: faint dashes.
      const kind = a === 'done' && b === 'done' ? 'walked' : a === 'skipped' || b === 'skipped' ? 'skipped' : 'ahead';
      roadG.append(S('path', { d, class: `jr-road-line ${kind}`, style: `--road:${world.road}` }));
    });
  }

  function drawBanners() {
    const p = progress();
    bannersG.replaceChildren();
    map.regions.forEach((r, i) => {
      const c = chapters[i];
      const note = inLang(c.note);
      const st = chapterState(p, c.levels.map((l) => l.id));
      const world = worldOf(i);
      const title = note.title.replace(/^Chapter \d+ · /, '');
      const w = Math.min(map.width - 32, 420);
      const g = S('g', { class: `jr-banner${st.complete ? ' complete' : ''}`, transform: `translate(${r.banner.x - w / 2} ${r.banner.y - 46})`, style: `--accent:${world.accent}` },
        S('rect', { width: w, height: 92, rx: 18, class: 'jr-banner-bg' }),
        S('text', { x: w / 2, y: 28, class: 'jr-banner-kicker', 'text-anchor': 'middle' }, t('chapterN', i + 1)),
        S('text', { x: w / 2, y: 56, class: 'jr-banner-title', 'text-anchor': 'middle' }, title),
        S('text', { x: w / 2, y: 78, class: 'jr-banner-meta', 'text-anchor': 'middle' }, t('chapterProgress', st.done, st.total, st.stars, st.maxStars)));
      if (st.complete) g.append(S('path', { d: STAR, transform: `translate(${w - 26} 26) scale(1.4)`, class: 'jr-medal' }));
      bannersG.append(g);
    });
  }

  function drawStops() {
    const p = progress();
    const here = p.last && ids.includes(p.last) ? p.last : nextInOrder(p, ids) || ids.at(-1);
    stopsG.replaceChildren();
    stopEls = new Map();
    for (const s of map.stops) {
      const note = allLevels[s.index];
      const state = levelState(p, ids, s.id);
      const stars = starsFor(p.levels[s.id]);
      const world = worldOf(s.chapter);
      const label = inLang(note).title.replace(/^Mission \d+ · /, '');
      const g = S('g', {
        class: `jr-stop ${state}`, transform: `translate(${s.x} ${s.y})`, tabindex: '0', role: 'button',
        style: `--accent:${world.accent}`,
        'aria-label': t('stopLabel', s.index + 1, inLang(note).title, t(`state_${state}`), stars),
      },
        state === 'next' && S('circle', { r: STOP_R + 10, class: 'jr-stop-pulse' }),
        S('circle', { r: STOP_R + 6, class: 'jr-stop-ring' }),
        S('circle', { r: STOP_R, class: 'jr-stop-disc' }),
        S('text', { y: 8, class: 'jr-stop-num', 'text-anchor': 'middle' }, String(s.index + 1)),
        state === 'skipped' && S('g', { transform: `translate(${STOP_R - 4} ${-STOP_R + 4})`, class: 'jr-stop-flag' }, S('circle', { r: 10 }), S('text', { y: 5, 'text-anchor': 'middle' }, '!')),
        state === 'done' && S('g', { class: 'jr-stars', transform: `translate(0 ${-STOP_R - 14})` },
          [-22, 0, 22].map((x, k) => S('path', { d: STAR, transform: `translate(${x} ${k === 1 ? -4 : 0})`, class: k < stars ? 'on' : 'off' }))),
        // The label stays on screen: near an edge it shifts inwards (about 7.5 px per letter).
        S('text', { x: labelShift(s.x, label), y: STOP_R + 26, class: 'jr-stop-label', 'text-anchor': 'middle' }, label));
      g.addEventListener('click', () => openCard(s.id));
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') (e.preventDefault(), openCard(s.id));
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          const to = map.stops[s.index + (e.key === 'ArrowUp' ? 1 : -1)];
          if (to) (stopEls.get(to.id).focus({ preventScroll: true }), flyTo(to.id));
        }
      });
      stopsG.append(g);
      stopEls.set(s.id, g);
    }
    rover = roverToken();
    const at = stopOf(here);
    if (at) {
      placeRover(at.x, at.y);
      stopsG.append(rover);
    }
  }
  const labelShift = (x, label) => {
    const half = (label.length * 7.5) / 2 + 12;
    return Math.round(Math.min(map.width - half, Math.max(half, x)) - x);
  };
  // The rover parks beside its stop (on the side with more room), clear of the stars above it.
  const placeRover = (x, y, lift = 0, sideOf = x) => {
    const side = sideOf > map.width / 2 ? -1 : 1;
    rover?.setAttribute('transform', `translate(${(x + side * (STOP_R + 34)).toFixed(1)} ${(y + 6 - lift).toFixed(1)})`);
  };

  function drawHud() {
    const p = progress();
    const totals = chapterState(p, ids);
    const next = nextInOrder(p, ids);
    const nextNote = next && allLevels.find((l) => l.id === next);
    fill(hud,
      h('div', { class: 'jr-hud-title' },
        h('span', { class: 'jr-hud-kicker' }, t('journey')),
        h('strong', {}, inLang(course).title)),
      h('div', { class: 'jr-hud-stats', title: t('starsTitle') },
        h('span', { class: 'jr-hud-stars' }, icon('star'), `${totals.stars}/${totals.maxStars}`),
        h('span', { class: 'jr-hud-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': totals.total, 'aria-valuenow': totals.done, 'aria-label': t('levelsDone', totals.done, totals.total) },
          h('i', { style: { width: `${(totals.done / Math.max(1, totals.total)) * 100}%` } })),
        h('span', { class: 'jr-hud-count' }, t('levelsDone', totals.done, totals.total))),
      h('button', { class: 'btn primary jr-continue', type: 'button', onclick: () => next && (flyTo(next), openCard(next)) },
        icon('play'), next ? t(totals.done ? 'continueTo' : 'startAt', inLang(nextNote).title) : t('allDone')));
  }

  function drawList() {
    const p = progress();
    fill(list, h('ol', {}, allLevels.map((l, i) => h('li', {}, h('a', { href: `#/learn/${l.id}` }, t('stopLabel', i + 1, inLang(l).title, t(`state_${levelState(p, ids, l.id)}`), starsFor(p.levels[l.id])))))));
  }

  // ---------- the level card ----------
  function openCard(id) {
    const p = progress();
    const s = stopOf(id);
    const note = allLevels[s.index];
    const view = inLang(note);
    const stars = starsFor(p.levels[id]);
    const state = levelState(p, ids, id);
    const skipped = skippedBefore(p, ids, id).filter((x) => levelState(p, ids, x) === 'skipped'); // real gaps only
    const first = skipped[0] && allLevels.find((l) => l.id === skipped[0]);
    open = id;
    for (const [k, g] of stopEls) g.classList.toggle('open', k === id);
    card.style.setProperty('--accent', worldOf(s.chapter).accent);
    fill(card,
      h('button', { class: 'icon-btn jr-card-close', type: 'button', 'aria-label': t('close'), onclick: closeCard }, icon('x')),
      h('span', { class: 'jr-card-kicker' }, t('levelN', s.index + 1), ' · ', inLang(chapters[s.chapter].note).title.replace(/^Chapter (\d+) · .*/, (m, n) => t('chapterN', n))),
      h('h2', { class: 'jr-card-title' }, view.title),
      view.description && h('p', { class: 'jr-card-text' }, view.description),
      h('div', { class: 'jr-card-meta' },
        h('span', { class: 'jr-card-stars', 'aria-label': t('starsOf', stars) }, [0, 1, 2].map((k) => icon('star', k < stars ? 'on' : 'off'))),
        h('span', {}, icon('clock'), t('minutes', minutesFor(note))),
        note.level === 'rover' && h('span', {}, icon('target'), t('onMars'))),
      skipped.length > 0 && state !== 'done' && h('div', { class: 'jr-card-skip' },
        h('p', {}, t(skipped.length === 1 ? 'skippedOne' : 'skippedMany', skipped.length)),
        h('a', { class: 'btn small', href: `#/learn/${first.id}` }, t('playFirst', inLang(first).title))),
      h('div', { class: 'jr-card-actions' },
        h('a', { class: 'btn primary jr-play', href: `#/learn/${id}` }, icon('play'), state === 'done' ? t('playAgain') : t('play'))));
    card.hidden = false;
    card.querySelector('.jr-play')?.focus({ preventScroll: true });
  }
  function closeCard() {
    open = null;
    card.hidden = true;
    for (const g of stopEls.values()) g.classList.remove('open');
  }

  // ---------- camera: glide the scroll to a stop ----------
  function flyTo(id, ms = 900) {
    const s = stopOf(id);
    if (!s) return;
    const to = Math.max(0, Math.min(map.height - scroller.clientHeight, s.y - scroller.clientHeight * 0.55));
    fly?.remove();
    if (reduced() || ms <= 0) return void (scroller.scrollTop = to);
    const from = scroller.scrollTop;
    let elapsed = 0;
    fly = frameLoop.add((dt) => {
      elapsed += dt;
      const k = Math.min(1, elapsed / ms);
      scroller.scrollTop = from + (to - from) * ease(k);
      if (k < 1) return ACTIVE;
      fly = null;
      return IDLE;
    });
  }
  const stopFly = () => {
    fly?.remove();
    fly = null;
  };

  /** The rover bobs gently for a few seconds after something happens, then rests (the map goes idle). */
  function wiggle(ms = 4000) {
    if (reduced() || !rover) return;
    bob?.remove();
    const p = progress();
    const here = stopOf(p.last && ids.includes(p.last) ? p.last : nextInOrder(p, ids) || ids.at(-1));
    if (!here) return;
    let elapsed = 0;
    bob = frameLoop.add((dt) => {
      elapsed += dt;
      const k = Math.min(1, elapsed / ms);
      placeRover(here.x, here.y, Math.abs(Math.sin(elapsed / 260)) * 6 * (1 - k));
      if (k < 1) return ACTIVE;
      bob = null;
      return IDLE;
    });
  }

  /**
   * The rover drives along the road from one stop to another (after a level is finished).
   * Resolves when it arrives.
   */
  function drive(fromId, toId, ms = 1400) {
    const a = stopOf(fromId);
    const b = stopOf(toId);
    if (!a || !b || reduced()) return Promise.resolve();
    flyTo(toId, ms);
    return new Promise((resolve) => {
      let elapsed = 0;
      bob?.remove();
      bob = frameLoop.add((dt) => {
        elapsed += dt;
        const k = Math.min(1, elapsed / ms);
        // Several segments may lie between them: drive along each in turn.
        const span = b.index - a.index;
        const pos = ease(k) * span;
        const i = Math.min(span - 1, Math.floor(pos));
        const p = pointOnSegment(map.stops[a.index + i], map.stops[a.index + i + 1], pos - i);
        placeRover(p.x, p.y, Math.abs(Math.sin(elapsed / 90)) * 2, b.x); // parks on the side it will stop on
        if (k < 1) return ACTIVE;
        bob = null;
        resolve();
        return IDLE;
      });
    });
  }

  // ---------- events ----------
  const onResize = () => {
    if (Math.abs((scroller.clientWidth || 0) - width) < 2) return;
    const keep = open;
    draw();
    if (keep) openCard(keep);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(scroller);
  const onKey = (e) => e.key === 'Escape' && open && closeCard();
  const onProgress = () => (drawRoad(), drawBanners(), drawStops(), drawHud(), drawList());
  document.addEventListener('keydown', onKey);
  document.addEventListener('kv-progress-changed', onProgress);
  scroller.addEventListener('wheel', stopFly, { passive: true });
  scroller.addEventListener('touchstart', stopFly, { passive: true });
  scroller.addEventListener('click', (e) => {
    if (open && !e.target.closest('.jr-stop')) closeCard();
  });

  // ---------- first frame ----------
  draw();
  const p = progress();
  const ui = getUi();
  const target = p.last && ids.includes(p.last) ? p.last : nextInOrder(p, ids) || ids[0];
  const seen = ui.journeySeen || {};
  const justDone = seen.last && seen.last !== target && p.levels[seen.last]?.done && !seen.done?.includes(seen.last);
  if (!ui.journeyIntro && !reduced()) {
    // First visit: start at the top (what is coming) and travel down to level 1.
    scroller.scrollTop = 0;
    requestIdleTour();
    setUi({ journeyIntro: true });
  } else if (justDone) {
    // Back from a finished level: the rover drives on to the next stop.
    flyTo(seen.last, 0);
    drive(seen.last, target).then(() => {
      wiggle();
      // That level finished its chapter: the chapter's banner lights up, once.
      const ci = stopOf(seen.last)?.chapter;
      const levels = ci == null ? [] : chapters[ci].levels.map((l) => l.id);
      const wasComplete = levels.every((id) => seen.done?.includes(id));
      if (ci != null && !wasComplete && chapterState(loadProgress(), levels).complete) bannersG.children[ci]?.classList.add('celebrate');
    });
  } else {
    flyTo(target, 0);
    wiggle();
  }
  setUi({ journeySeen: { last: target, done: ids.filter((id) => p.levels[id]?.done) } });

  function requestIdleTour() {
    // A slow fly-over from the top of the map to the first level; any scroll or tap takes over.
    const first = stopOf(ids[0]);
    if (!first) return;
    const to = Math.max(0, first.y - scroller.clientHeight * 0.6);
    let elapsed = 0;
    const ms = Math.min(5200, 1800 + map.height * 0.9);
    fly = frameLoop.add((dt) => {
      elapsed += dt;
      const k = Math.min(1, elapsed / ms);
      scroller.scrollTop = to * ease(k);
      if (k < 1) return ACTIVE;
      fly = null;
      wiggle();
      return IDLE;
    });
  }

  return () => {
    stopFly();
    bob?.remove();
    ro.disconnect();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('kv-progress-changed', onProgress);
  };
}
