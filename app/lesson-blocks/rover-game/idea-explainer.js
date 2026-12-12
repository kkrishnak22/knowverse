// The teaching stage: what Explain shows while it teaches the idea behind a mission (IDEA in
// ./explain-walkthrough.js), before it points at anything on screen. It follows what research says keeps people
// watching and learning: a problem first (a hook in big moving words), a guess before any answer,
// voice + moving pictures with only the key word on screen, the real thing (the 3D rover, with
// cinematic camera shots), and the player predicting and checking.
//
// Each beat names a scene (SCENE_NAMES). run() draws it from scratch, so Back and Next can jump
// anywhere, and animates it on the demo's clock, so pause, slow mode and jumps work as in the rest
// of Explain. A "try" beat waits for the player. Missions 1–3 play on the game's own 3D Mars with
// the real rover (rv, given to run()); the stage is see-through and draws words and cards on top.
// Mission 4's Earth and Mars are a small three.js scene (./earth-and-mars-3d.js), loaded only when needed.
// Words drawn in the scenes are in LABELS below, in both languages.
//
// The stage's parts: idea-explainer-scenes.js (the scenes), idea-explainer-helpers.js (headlines,
// options, cards, map, code panels), idea-explainer-drawing.js (shapes and colours),
// idea-explainer-words.js (the words drawn in the scenes).

import { H, S, W, at, rover } from './idea-explainer-drawing.js';
import { LABELS } from './idea-explainer-words.js';
import { makeTheStageHelpers } from './idea-explainer-helpers.js';
import { makeTheScenes } from './idea-explainer-scenes.js';

/** The scenes a beat can name (tests check every IDEA beat names one of these). */
export const SCENE_NAMES = ['hook', 'guess', 'word', 'act', 'map', 'pick', 'space', 'joystick', 'plan', 'predict', 'alone'];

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
  const st = { svg, tryBox, el, layer3d, cc, L, pick, sound, showSpace, spaceNow, rv: null };
  const helpers = makeTheStageHelpers(st);
  const scenes = makeTheScenes(st, helpers);
  // The names of the scenes are what tests check IDEA against; keep them in step with SCENE_NAMES.
  if (Object.keys(scenes).join() !== SCENE_NAMES.join()) console.error(`idea-explainer.js: scenes [${Object.keys(scenes)}] differ from SCENE_NAMES [${SCENE_NAMES}]`);

  // ---------------------------------------------------------------- mission 4 helpers (3D)
  async function ensureSpace() {
    if (space) return space;
    spaceLoading ??= import('./earth-and-mars-3d.js').then((m) => m.createSpace(layer3d)).then((s) => (space = s));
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
      st.rv = live ? game : null; // the real rover's controls, for missions 1–3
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
        await Promise.all([scene(tw, wait, beat), key ? tw(keyAt).then(() => helpers.keyWord(tw, key)) : null]);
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
