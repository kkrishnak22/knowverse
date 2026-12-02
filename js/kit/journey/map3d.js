// The course map in 3D: the world (./world3d.js) with the screen around it: a label over every
// pad, a progress pill, the level panel (right on wide screens, a sheet at the bottom on phones)
// and a small legend. The panel always shows one level: the next one to play unless the learner
// picks another pad, so its Start button is also "continue".
//
//   mountMap3d(el, { course, modules, lessons }, { t }) → cleanup (with cleanup.relabel())
//
// three.js (~800 KB) loads when the visitor arrived here by a click; on a cold page load it waits
// until the pointer reaches the map (QUALITY.md, load.heavy-before-ask). Without WebGL the flat
// map (./journey.js) is used instead.

import { h, fill, icon, whenWanted } from '../../core/ui.js';
import { inLang, getUi, setUi } from '../../core/store.js';
import { loadProgress, levelState, nextInOrder, skippedBefore, starsFor, chapterState } from '../../core/progress.js';
import { levelIds } from '../../core/course.js';
import { minutesFor } from './layout.js';
import { mountJourney } from './journey.js';

// Has the visitor clicked or pressed a key on this page yet? (Then opening the map was a request.)
let asked = false;
for (const type of ['pointerdown', 'keydown']) globalThis.addEventListener?.(type, () => (asked = true), { once: true, capture: true });

const reduced = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const pad2 = (n) => String(n).padStart(2, '0');
const levelTitle = (note) => inLang(note).title.replace(/^Mission \d+ · /, '');
const chapterTitle = (note) => inLang(note).title.replace(/^Chapter \d+ · /, '');

/** A short look at the level's code: the first lines of its first code block (none if it has none). */
function codePeek(note) {
  const m = String(inLang(note).body || '').match(/```(?:python|kv-lab|kv-predict|kv-editor)[^\n]*\n([\s\S]*?)```/);
  if (!m) return '';
  return m[1].split('\n').filter((l) => l.trim() && !l.startsWith('#!')).slice(0, 3).join('\n');
}

export function canDraw3d() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function mountMap3d(el, data, { t }) {
  if (!canDraw3d()) return mountJourney(el, data, { t });

  const { modules } = data;
  const ids = levelIds(data);
  const chapters = modules.map((m) => ({ id: m.module.id, note: m.module, levels: m.lessons.filter((l) => !l.placeholder) }));
  const all = chapters.flatMap((c) => c.levels);
  const noteOf = new Map(all.map((l) => [l.id, l]));
  const chapterOf = new Map(chapters.flatMap((c, ci) => c.levels.map((l) => [l.id, ci])));

  const stage = h('div', { class: 'jm-stage', 'aria-hidden': 'true' });
  const tags = h('div', { class: 'jm-tags' });
  const pill = h('div', { class: 'jm-pill', role: 'status' });
  const panel = h('aside', { class: 'jm-panel', 'aria-live': 'polite' });
  const legend = h('ul', { class: 'jm-legend' });
  const list = h('nav', { class: 'sr-only', 'aria-label': t('journeyList') });
  const root = h('div', { class: 'jm', role: 'region', 'aria-label': t('mapLabel'), tabindex: '0' }, stage, tags, pill, panel, legend, list);
  fill(el, root);

  let world = null;
  let selected = null;
  let hover = null;
  let disposed = false;
  let stopWanting = null;
  const tagEls = new Map();
  const zoneEls = [];

  const progress = () => loadProgress();
  const stateOf = (p, id) => levelState(p, ids, id);
  const here = (p) => nextInOrder(p, ids) || (p.last && ids.includes(p.last) ? p.last : ids.at(-1));

  // ---------- the screen around the world ----------
  function drawPill() {
    const p = progress();
    const st = chapterState(p, ids);
    const next = here(p);
    fill(pill,
      h('span', { class: 'jm-seg', 'aria-hidden': 'true' }, ids.map((id) => h('i', { class: stateOf(p, id) }))),
      h('span', { class: 'jm-pill-text' }, t('progressPill', st.done, st.total, (chapterOf.get(next) ?? 0) + 1)));
  }

  function drawLegend() {
    const p = progress();
    const any = ids.some((id) => stateOf(p, id) === 'skipped');
    fill(legend, [['done', 'legendDone'], ['next', 'legendNext'], ['ahead', 'legendAhead'], any && ['skipped', 'legendSkipped']]
      .filter(Boolean).map(([k, label]) => h('li', {}, h('i', { class: k }), t(label))));
  }

  function drawTags() {
    const p = progress();
    if (!tagEls.size) {
      all.forEach((note, i) => {
        const tag = h('button', { class: 'jm-tag', type: 'button', tabindex: '-1', onclick: () => pick(note.id) },
          h('i', { class: 'jm-dot' }), h('b', {}, pad2(i + 1)), h('span', { class: 'jm-tag-title' }));
        tags.append(tag);
        tagEls.set(note.id, tag);
      });
      chapters.forEach(() => {
        const z = h('div', { class: 'jm-zone' }, h('small', {}), h('strong', {}));
        tags.append(z);
        zoneEls.push(z);
      });
    }
    all.forEach((note) => {
      const tag = tagEls.get(note.id);
      const st = stateOf(p, note.id);
      tag.className = `jm-tag ${st}${note.id === selected ? ' selected' : ''}${note.id === hover ? ' hover' : ''}`;
      tag.querySelector('.jm-tag-title').textContent = `. ${levelTitle(note)}`;
      tag.setAttribute('aria-label', t('stopLabel', all.indexOf(note) + 1, inLang(note).title, t(`state_${st}`), starsFor(p.levels[note.id])));
    });
    chapters.forEach((c, ci) => {
      const st = chapterState(p, c.levels.map((l) => l.id));
      const z = zoneEls[ci];
      z.querySelector('small').textContent = `${t('chapterN', ci + 1)} · ${st.done}/${st.total}`;
      z.querySelector('strong').textContent = chapterTitle(c.note);
      z.classList.toggle('complete', st.complete);
    });
  }

  function drawPanel() {
    const p = progress();
    const id = selected;
    const note = noteOf.get(id);
    if (!note) return;
    const i = ids.indexOf(id);
    const view = inLang(note);
    const st = stateOf(p, id);
    const stars = starsFor(p.levels[id]);
    // Only real gaps (levels passed over), not every level that is simply still ahead.
    const skipped = skippedBefore(p, ids, id).filter((x) => stateOf(p, x) === 'skipped');
    const first = skipped[0] && noteOf.get(skipped[0]);
    const code = codePeek(note);
    const ci = chapterOf.get(id);
    panel.dataset.state = st;
    fill(panel,
      h('div', { class: 'jm-panel-head' },
        h('span', { class: 'jm-kicker' }, `${t('chapterN', ci + 1)} · ${chapterTitle(chapters[ci].note).toUpperCase()}`),
        h('span', { class: 'jm-step' },
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('prevLevel'), disabled: i <= 0, onclick: () => step(-1) }, icon('chevronLeft')),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('nextLevelShort'), disabled: i >= ids.length - 1, onclick: () => step(1) }, icon('chevron')))),
      h('h2', { class: 'jm-title' }, h('span', {}, `${pad2(i + 1)}.`), ' ', levelTitle(note)),
      view.description && h('p', { class: 'jm-text' }, view.description),
      code && h('pre', { class: 'jm-code' }, h('code', {}, code)),
      h('div', { class: 'jm-meta' },
        h('span', { class: 'jm-stars', 'aria-label': t('starsOf', stars) }, [0, 1, 2].map((k) => icon('star', k < stars ? 'on' : 'off'))),
        h('span', {}, icon('clock'), t('minutes', minutesFor(note)))),
      skipped.length > 0 && st !== 'done' && h('p', { class: 'jm-skip' },
        t(skipped.length === 1 ? 'skippedOne' : 'skippedMany', skipped.length), ' · ',
        h('a', { href: `#/learn/${first.id}` }, t('playFirst', levelTitle(first)))),
      h('a', { class: 'btn primary jm-start', href: `#/learn/${id}` }, st === 'done' ? t('playAgain') : t('startLesson'), icon('arrowRight')));
  }

  function drawList() {
    const p = progress();
    fill(list, h('ol', {}, all.map((l, i) => h('li', {}, h('a', { href: `#/learn/${l.id}` }, t('stopLabel', i + 1, inLang(l).title, t(`state_${stateOf(p, l.id)}`), starsFor(p.levels[l.id])))))));
  }

  function drawAll() {
    drawPill();
    drawLegend();
    drawTags();
    drawPanel();
    drawList();
    if (world) {
      const p = progress();
      world.setStates(Object.fromEntries(ids.map((id) => [id, stateOf(p, id)])));
    }
  }

  // ---------- choosing a level ----------
  function pick(id, { fly = true } = {}) {
    selected = id;
    world?.select(id, { fly });
    drawTags();
    drawPanel();
  }
  const step = (d) => {
    const to = ids[ids.indexOf(selected) + d];
    if (to) pick(to);
  };

  // Labels follow their pads every time the world draws (no extra loop).
  function place({ project, projectPoint }) {
    if (!root.classList.contains('ready')) root.classList.replace('loading', 'ready'); // the first frame is drawn: fade in
    const shownTags = []; // screen boxes of the pad labels that are visible (for chapter tags to avoid)
    for (const [id, tag] of tagEls) {
      const s = project(id);
      tag.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
      tag.classList.toggle('off', !s.on);
      const visible = s.on && /\b(done|next|selected|hover)\b/.test(tag.className);
      if (visible) {
        const tw = tag.offsetWidth || 120;
        shownTags.push({ l: s.x - tw / 2 - 6, r: s.x + tw / 2 + 6, t: s.y - 50, b: s.y - 6 });
      }
    }
    world.layout.zones.forEach((zone, ci) => {
      const firstPad = world.layout.pads.find((pd) => pd.chapter === ci);
      const s = projectPoint(zone.x0 + 1.5, 0.2, (firstPad?.z ?? 0) + 7.5); // near side of the road, clear of chapter 1's lesson scenes
      // Near the edge of the screen the label slides along it rather than being cut off.
      const w = zoneEls[ci].offsetWidth || 200;
      const lo = 16 + w * 0.1;
      const hi = root.clientWidth - insetRight - 16 - w * 0.9;
      const x = Math.min(Math.max(s.x, lo), hi);
      const y = Math.max(s.y, 70 + zoneEls[ci].offsetHeight); // never under the progress pill
      zoneEls[ci].style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      // Only a chapter that starts near the view keeps its label (one far away does not slide in),
      // and it steps aside (hides) rather than sit on top of a pad's label.
      const h = zoneEls[ci].offsetHeight || 50;
      const box = { l: x - w * 0.1, r: x + w * 0.9, t: y - h, b: y };
      const clash = shownTags.some((t) => t.l < box.r && t.r > box.l && t.t < box.b && t.b > box.t);
      zoneEls[ci].classList.toggle('off', !s.on || s.x > hi + w || s.x < lo - w * 1.5 || clash);
    });
  }

  // Room the panel covers, so the world centres pads in what is left.
  let insetRight = 0;
  const insetFor = () => {
    if (!world) return;
    const wide = root.clientWidth >= 900;
    insetRight = wide ? panel.offsetWidth + 32 : 0;
    world.setInset(wide ? { right: insetRight, bottom: 0 } : { right: 0, bottom: panel.offsetHeight + 16 });
  };
  const ro = new ResizeObserver(insetFor);
  ro.observe(panel);
  ro.observe(root);

  // ---------- keyboard ----------
  root.addEventListener('keydown', (e) => {
    if (e.target.closest('a, button') && e.key === 'Enter') return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') (e.preventDefault(), step(1));
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') (e.preventDefault(), step(-1));
    else if (e.key === 'Enter' && selected) location.hash = `#/learn/${selected}`;
  });

  // ---------- start ----------
  const p0 = progress();
  selected = here(p0);
  drawAll();

  async function start() {
    stopWanting?.();
    stopWanting = null;
    root.classList.add('loading');
    let createWorld;
    try {
      ({ createWorld } = await import('./world3d.js'));
      if (disposed) return;
      world = await createWorld(stage, {
        chapters,
        onPick: (id) => pick(id),
        onHover: (id) => ((hover = id), drawTags()),
        onRender: place,
      });
      if (disposed) return void (world.dispose(), (world = null));
    } catch (err) {
      console.warn('The 3D map could not start; showing the flat map.', err);
      if (!disposed) swapToFlat();
      return;
    }
    const p = progress();
    world.setStates(Object.fromEntries(ids.map((id) => [id, stateOf(p, id)])));
    insetFor();
    const ui = getUi();
    const target = here(p);
    const seen = ui.journeySeen || {};
    const justDone = seen.last && seen.last !== target && p.levels[seen.last]?.done && !seen.done?.includes(seen.last);
    if (!ui.journeyIntro && !reduced()) {
      // First visit: the view starts over the far end of the road and glides back to level 1.
      const far = world.layout.pads.at(-1);
      world.flyTo(far.x, far.z, { ms: 0, zoom: 95 });
      world.park(target);
      world.select(target, { fly: false });
      world.flyTo(world.layout.pads[0].x, world.layout.pads[0].z, { ms: 3200, zoom: 64 });
      setUi({ journeyIntro: true });
    } else if (justDone) {
      // Back from a finished level: the rover drives on to the next pad.
      world.park(seen.last);
      world.select(seen.last, { fly: false });
      const from = world.layout.pads.find((pd) => pd.id === seen.last);
      world.flyTo(from.x, from.z, { ms: 0 });
      world.drive(seen.last, target).then(() => !disposed && pick(target));
    } else {
      world.park(target);
      world.select(selected, { fly: false });
      const at = world.layout.pads.find((pd) => pd.id === selected);
      world.flyTo(at.x, at.z, { ms: 0 });
    }
    setUi({ journeySeen: { last: target, done: ids.filter((id) => p.levels[id]?.done) } });
  }

  let flatCleanup = null;
  function swapToFlat() {
    world?.dispose();
    world = null;
    flatCleanup = mountJourney(el, data, { t });
  }

  if (asked) start();
  else stopWanting = whenWanted(root, start);

  const onProgress = () => drawAll();
  document.addEventListener('kv-progress-changed', onProgress);

  const cleanup = () => {
    disposed = true;
    stopWanting?.();
    ro.disconnect();
    document.removeEventListener('kv-progress-changed', onProgress);
    world?.dispose();
    flatCleanup?.();
  };
  /** The language changed: new words, same world (no need to rebuild the 3D scene). */
  cleanup.relabel = () => {
    if (flatCleanup) return false;
    drawAll();
    return true;
  };
  return cleanup;
}
