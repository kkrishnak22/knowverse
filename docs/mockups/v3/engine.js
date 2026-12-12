// The v3 mockup's player: one clock for the whole film, cues that fire on spoken words, a camera that
// flies over one world, and word-by-word captions. Everything is worked out from the clock alone, so
// the film can be paused, scrubbed or jumped anywhere and always looks right.
// Design mockup only (plain script, no site helpers).
window.makeTheFilm = function makeTheFilm({ beats, scenes, wordsOfEachBeat, cueWordsOfEachBeat = wordsOfEachBeat, screen }) {
  const GAP_BETWEEN_BEATS = 0.5;
  const EASE = {
    linear: p => p,
    in: p => p * p * p,
    out: p => 1 - Math.pow(1 - p, 3),
    expo: p => (p === 1 ? 1 : 1 - Math.pow(2, -10 * p)),
    inout: p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    whip: p => (p === 0 ? 0 : p === 1 ? 1 : p < .5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2),
    pop: p => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
    drop: p => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + .75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + .9375; return n * (p -= 2.625 / d) * p + .984375; },
  };
  const between0and1 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const plain = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');

  // ---- words: join punctuation to its word, then spoken spellings back to written ones ----
  function joinedWords(raw) {
    const out = [];
    for (const t of raw) {
      const last = out[out.length - 1];
      if (last && !last.space) { last.text += t.w; last.e = Math.max(last.e, t.e); last.space = t.space; continue; }
      out.push({ text: t.w, s: t.s, e: t.e, space: t.space });
    }
    return out;
  }
  function writtenWords(words, merges = []) {
    let out = words.map(w => ({ ...w }));
    for (const [spoken, written] of merges) {
      const want = spoken.split(' ').map(plain);
      for (let i = 0; i + want.length <= out.length; i++) {
        if (!want.every((w, k) => plain(out[i + k].text) === w)) continue;
        const last = out[i + want.length - 1], tail = last.text.match(/[^\w]*$/)[0];
        out.splice(i, want.length, { text: written + tail, s: out[i].s, e: last.e, space: last.space });
      }
    }
    return out;
  }
  const guessedWords = say => say.split(' ').map((w, i) => ({ w, s: .25 + i * .36, e: .25 + i * .36 + .3, space: true }));

  // ---- cue times: a number of seconds, or a spoken word ("upgrade", "web address", "fixes#2+0.3", "end-1") ----
  function timeOf(spec, words, seconds) {
    if (typeof spec === 'number') return spec;
    const [, phrase, nth = 1, shifts = ''] = /^(.*?)(?:#(\d+))?((?:[+-]\d*\.?\d+)*)$/.exec(spec);
    const shift = (shifts.match(/[+-]\d*\.?\d+/g) || []).reduce((sum, s) => sum + +s, 0);
    if (phrase === 'end') return seconds + shift;
    if (phrase === 'start') return shift;
    const want = phrase.split(' ').map(plain);
    let found = 0;
    for (let i = 0; i < words.length; i++) {
      if (want.every((w, k) => words[i + k] && plain(words[i + k].text) === w) && ++found === +nth) return words[i].s + shift;
    }
    console.warn('cue word not found:', spec);
    return shift;
  }

  // ---- another language: the scenes fire on English words, so each cue time is moved to the matching
  // word of the voice being played (beat.same pairs), and times between those words are stretched to fit ----
  function stretchFor(beat, englishWords, englishSeconds) {
    if (!beat.same) return t => t;
    const points = [[0, 0]];
    for (const [english, matching] of beat.same) {
      const from = timeOf(english, englishWords, englishSeconds), to = timeOf(matching, beat.cueWords, beat.voiceSeconds), last = points[points.length - 1];
      if (from > last[0] && to > last[1]) points.push([from, to]);
    }
    const last = points[points.length - 1];
    points.push([Math.max(englishSeconds, last[0] + .01), Math.max(beat.voiceSeconds, last[1] + .01)]);
    return t => {
      for (let i = 1; i < points.length; i++) {
        const [a0, b0] = points[i - 1], [a1, b1] = points[i];
        if (t <= a1) return b0 + (t - a0) * (b1 - b0) / (a1 - a0);
      }
      return t - points[points.length - 1][0] + points[points.length - 1][1];
    };
  }

  // ---- the timeline: every beat's cues, placed on one clock ----
  let total = 0;
  const cues = [];
  beats.forEach((beat, b) => {
    const record = wordsOfEachBeat[b];
    beat.cueWords = joinedWords(record ? record.words : guessedWords(beat.say));
    beat.captionWords = writtenWords(beat.cueWords, beat.show);
    beat.voiceSeconds = record ? record.seconds : beat.cueWords[beat.cueWords.length - 1].e + .4;
    beat.start = total;
    beat.length = beat.voiceSeconds + (scenes[b].extra || 0.9);
    const english = cueWordsOfEachBeat[b], englishWords = english ? joinedWords(english.words) : beat.cueWords;
    const englishSeconds = english ? english.seconds : beat.voiceSeconds, stretch = stretchFor(beat, englishWords, englishSeconds);
    for (const [when, target, props, dur = .6, ease = 'out'] of scenes[b].cues) {
      cues.push({ start: total + stretch(timeOf(when, englishWords, englishSeconds)), dur, ease, target, props, beat: b });
    }
    total += beat.length + GAP_BETWEEN_BEATS;
  });
  total -= GAP_BETWEEN_BEATS;
  cues.sort((a, b) => a.start - b.start);
  const beatAt = T => { let b = 0; beats.forEach((beat, i) => { if (T >= beat.start - GAP_BETWEEN_BEATS / 2) b = i; }); return b; };

  // ---- pieces: where each one rests, and where the cues have moved it by time T ----
  const nodes = new Map(), rests = new Map(), painted = new Map();
  const nodeOf = id => { if (!nodes.has(id)) { const n = document.getElementById(id); if (!n) console.warn('no piece called', id); nodes.set(id, n); } return nodes.get(id); };
  rests.set('cam', { x: 480, y: 270, z: 1, shake: 0 });
  function restOf(id) {
    if (rests.has(id)) return rests.get(id);
    const n = nodeOf(id), d = n ? n.dataset : {};
    const rest = { x: +(d.x || 0), y: +(d.y || 0), s: d.s !== undefined ? +d.s : 1, r: +(d.r || 0), o: d.o !== undefined ? +d.o : 1 };
    if (n && !n.children.length) rest.text = n.textContent;
    if (n && n.getAttribute && n.getAttribute('fill')) rest.fill = n.getAttribute('fill');
    if (n && n.getAttribute && n.getAttribute('stroke-dashoffset') !== null) rest.dash = 1 - +n.getAttribute('stroke-dashoffset');
    rests.set(id, rest);
    return rest;
  }
  // every piece that a cue touches or that has a resting place (data-x …) is painted; those that move get a transform
  const placed = [...document.querySelectorAll('[data-x],[data-y],[data-s],[data-r],[data-o]')].map(n => n.id).filter(Boolean);
  const moves = new Set(cues.filter(c => 'x' in c.props || 'y' in c.props || 's' in c.props || 'r' in c.props).map(c => c.target)
    .concat([...document.querySelectorAll('[data-x],[data-y],[data-s],[data-r]')].map(n => n.id)));
  const targets = [...new Set(cues.map(c => c.target).concat(placed))].filter(id => id && id !== 'cam');

  function stateAt(T, onlyThis) {
    const state = new Map();
    for (const cue of cues) {
      if (cue.start > T) break;
      if (onlyThis && cue.target !== onlyThis) continue;
      let s = state.get(cue.target);
      if (!s) { s = { ...restOf(cue.target) }; state.set(cue.target, s); }
      const p = cue.dur > 0 ? between0and1((T - cue.start) / cue.dur) : 1, e = EASE[cue.ease](p);
      for (const key in cue.props) {
        const to = cue.props[key];
        if (key === 'text') s.text = to;
        else if (key === 'type') s.text = to.slice(0, Math.round(to.length * p));
        else if (key === 'untype') s.text = to.slice(0, Math.round(to.length * (1 - p)));   // delete it again, last letter first
        else if (key === 'count') s.text = to[2].replace('#', Math.round(to[0] + (to[1] - to[0]) * e));
        else if (key === 'fill') s.fill = mixColours(s.fill || to, to, e);
        else s[key] = (s[key] ?? 0) + (to - (s[key] ?? 0)) * e;
      }
    }
    return state;
  }
  function mixColours(a, b, t) {
    const parse = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const [x, y] = [parse(a), parse(b)];
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  const round = v => Math.round(v * 100) / 100;
  function paint(id, s) {
    const n = nodeOf(id);
    if (!n) return;
    const isPage = !(n instanceof SVGElement);
    const look = [moves.has(id) ? `${round(s.x)} ${round(s.y)} ${round(s.r)} ${round(s.s)}` : '', round(s.o), s.text, s.fill, s.dash].join('|');
    if (painted.get(id) === look) return;
    painted.set(id, look);
    if (moves.has(id)) {
      if (isPage) n.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.r}deg) scale(${s.s})`;
      else n.setAttribute('transform', `translate(${round(s.x)} ${round(s.y)}) rotate(${round(s.r)}) scale(${round(s.s)})`);
    }
    n.style.opacity = s.o;
    n.style.visibility = s.o < .01 ? 'hidden' : '';
    if (s.text !== undefined) n.textContent = s.text;
    if (s.fill) n.setAttribute('fill', s.fill);
    if (s.dash !== undefined) n.style.strokeDashoffset = 1 - s.dash;
  }

  // ---- the camera: where it looks, how close, a shake, and blur when it moves fast ----
  function pointTheCamera(T, state) {
    const cam = state.get('cam') || restOf('cam'), before = stateAt(T - .03, 'cam').get('cam') || restOf('cam');
    const wobble = cam.shake ? cam.shake * Math.sin(T * 61) : 0, wobble2 = cam.shake ? cam.shake * Math.cos(T * 47) : 0;
    screen.world.setAttribute('transform', `translate(${round(480 - cam.x * cam.z + wobble)} ${round(270 - cam.y * cam.z + wobble2)}) scale(${round(cam.z * 1000) / 1000})`);
    const speedX = Math.abs(cam.x - before.x) * cam.z / .03, speedY = Math.abs(cam.y - before.y) * cam.z / .03;   // how fast the middle of the screen slides
    const zooming = Math.max(0, Math.abs(Math.log(cam.z / before.z)) / .03 - 1.5) * 2.5;   // only fast zooms blur
    const blurX = Math.min(18, Math.max(0, speedX - 500) / 220 + zooming), blurY = Math.min(12, Math.max(0, speedY - 500) / 220 + zooming);
    screen.blur.setAttribute('stdDeviation', `${round(blurX)} ${round(blurY)}`);
    screen.world.setAttribute('filter', blurX + blurY > .4 ? 'url(#motion-blur)' : '');
    screen.far.setAttribute('transform', `translate(${round(-((cam.x * .06) % 960) - 480)} ${round(-cam.y * .02)})`);
  }

  // ---- captions: a few words at a time, the spoken one big and bright ----
  const chunksOf = beats.map(beat => {
    const chunks = [];
    let current = [];
    beat.captionWords.forEach((w, i, all) => {
      current.push(w);
      const next = all[i + 1], letters = current.reduce((n, x) => n + x.text.length + 1, 0);
      if (!next || current.length >= 4 || /[.,:;?!]$/.test(w.text) || letters > 24 || next.s - w.e > .45) { chunks.push(current); current = []; }
    });
    return chunks;
  });
  const isKey = (beat, w) => (beat.keys || []).some(k => plain(k) === plain(w.text));
  let shownChunk = null;
  function showCaptions(b, t) {
    const chunks = chunksOf[b];
    let chunk = null;
    for (const c of chunks) if (c[0].s - .05 <= t) chunk = c;
    if (chunk === chunks[chunks.length - 1] && t > chunk[chunk.length - 1].e + .9) chunk = null;
    if (chunk !== shownChunk) {
      shownChunk = chunk;
      screen.captions.replaceChildren(...(chunk || []).map(w => { const span = document.createElement('span'); span.textContent = w.text; span.className = isKey(beats[b], w) ? 'key' : ''; return span; }));
      screen.captions.classList.remove('enter'); void screen.captions.offsetWidth; if (chunk) screen.captions.classList.add('enter');
    }
    if (!chunk) return;
    [...screen.captions.children].forEach((span, i) => {
      const w = chunk[i], next = chunk[i + 1];
      span.classList.toggle('said', t >= w.s - .03);
      span.classList.toggle('now', t >= w.s - .03 && t < (next ? next.s - .03 : w.e + .35));
    });
  }

  function show(T) {
    const state = stateAt(T);
    for (const id of targets) paint(id, state.get(id) || restOf(id));
    pointTheCamera(T, state);
    const b = beatAt(T);
    showCaptions(b, T - beats[b].start);
    return { beat: b, t: T - beats[b].start };
  }
  return { show, total, beats, beatAt, chunksOf };
};
