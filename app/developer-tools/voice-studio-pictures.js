// The pictures in the voice studio (voice-studio.js): the waveform of the last clip, and the bar
// chart of how long each clip took to record.

import { make, showInside } from '../shared/page-pieces.js';
import { hideIt, setLookSetting, whenThisHappens } from '../shared/browser-words.js';
import { clock, info, EXPLAIN } from './voice-studio-words.js';

/** Peak heights of an audio file for a waveform, decoded once per file. */
const peaksCache = new Map();
export function peaksOf(url, bars) {
  if (!peaksCache.has(url)) {
    peaksCache.set(url, fetch(url, { cache: 'no-store' })
      .then((r) => r.arrayBuffer())
      .then((buf) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(buf))
      .then((audio) => {
        const data = audio.getChannelData(0);
        const step = Math.max(1, Math.floor(data.length / bars));
        const peaks = Array.from({ length: bars }, (_, i) => {
          let m = 0;
          for (let j = i * step; j < (i + 1) * step && j < data.length; j++) m = Math.max(m, Math.abs(data[j]));
          return m;
        });
        const top = Math.max(...peaks) || 1;
        return peaks.map((p) => p / top);
      })
      .catch(() => null));
  }
  return peaksCache.get(url);
}

export function drawWave(canvas, peaks, played) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const ht = canvas.clientHeight;
  if (!w || !ht) return;
  canvas.width = w * dpr;
  canvas.height = ht * dpr;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);
  const bw = w / peaks.length;
  peaks.forEach((p, i) => {
    const bh = Math.max(2, p * (ht - 4));
    g.fillStyle = i / peaks.length < played ? '#3987e5' : 'rgba(255,255,255,0.32)';
    g.beginPath();
    g.roundRect(i * bw + 1, (ht - bh) / 2, Math.max(1, bw - 2), bh, 1.5);
    g.fill();
  });
}

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...kids.flat().filter(Boolean));
  return el;
};

/** A "nice" axis top and step for a maximum value (1, 2 or 5 × a power of ten). */
function niceAxis(max) {
  const raw = Math.max(1, max) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw);
  return { step, top: Math.ceil(max / step) * step || step };
}

/** A bar whose top corners are rounded and whose base sits square on the baseline. */
function roundedTop(x, yTop, w, hgt, r) {
  if (hgt <= 0) return '';
  r = Math.min(r, hgt);
  return `M${x},${yTop + hgt}V${yTop + r}Q${x},${yTop} ${x + r},${yTop}H${x + w - r}Q${x + w},${yTop} ${x + w},${yTop + r}V${yTop + hgt}Z`;
}

/** The chart card: one bar per clip of this run, its height the time it took. */
export function chartCard({ run, lookup, isLive }) {
  const finished = run?.finished || [];
  const queue = run?.queue || [];
  const wrapEl = make('div', { class: 'vs-chart' });
  const card = make('div', { class: 'vs-card vs-hide-compact' }, make('h2', {}, 'Recording time per clip', info(EXPLAIN.chart), make('span', { class: 'hint' }, 'this run · hover a bar for details')), wrapEl);
  if (!queue.length) {
    wrapEl.append(make('p', { class: 'vs-empty' }, 'The chart fills in as clips finish.'));
    return card;
  }
  const W = 560;
  const H = 220;
  const pad = { l: 40, r: 8, t: 10, b: 28 };
  const byFile = new Map(finished.map((f) => [f.file, f]));
  const { step, top } = niceAxis(Math.max(...finished.map((f) => f.took), 10));
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const bw = iw / queue.length;
  const y = (v) => pad.t + ih - (v / top) * ih;
  const tip = make('div', { class: 'vs-tip', hidden: true });
  const grid = [];
  for (let v = 0; v <= top + 1e-9; v += step) {
    grid.push(svg('line', { x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#383835' : '#2c2c2a', 'stroke-width': 1 }));
    grid.push(svg('text', { x: pad.l - 6, y: y(v) + 4, 'text-anchor': 'end' }, clock(v * 1000)));
  }
  const bars = queue.map((file, i) => {
    const f = byFile.get(file);
    const x = pad.l + i * bw + 1;
    const w = Math.max(2, bw - 2); // 2px surface gap between bars
    const label = lookup(file)?.clip.id || file.split('/').at(-1).replace('.mp3', '');
    const recordingNow = run?.current?.file === file && isLive();
    const show = (e) => {
      const box = wrapEl.getBoundingClientRect();
      hideIt(tip, false);
      showInside(tip, make('b', {}, lookup(file)?.clip.label || label),
        f ? `Took ${clock(f.took * 1000)} for ${f.seconds} s of speech (${(f.took / f.seconds).toFixed(1)}×)` : recordingNow ? 'Recording now' : 'Waiting in the queue');
      setLookSetting(tip, 'left', `${e.clientX - box.left}px`);
      setLookSetting(tip, 'top', `${e.clientY - box.top}px`);
    };
    const hit = svg('rect', { x: pad.l + i * bw, y: pad.t, width: bw, height: ih, fill: 'transparent' });
    const g = svg('g', { style: 'cursor: default' },
      f ? svg('path', { d: roundedTop(x, y(f.took), w, pad.t + ih - y(f.took), Math.min(4, w / 2)), fill: '#3987e5' })
        : svg('rect', { x, y: pad.t + ih - 3, width: w, height: 3, rx: 1.5, fill: recordingNow ? '#3987e5' : '#2c2c2a' }),
      queue.length <= 24 && svg('text', { x: x + w / 2, y: H - 10, 'text-anchor': 'middle' }, label),
      hit);
    whenThisHappens('pointermove', show, { on: g });
    whenThisHappens('pointerleave', () => hideIt(tip), { on: g });
    return g;
  });
  wrapEl.append(svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': 'Recording time per clip in this run' }, grid, bars), tip);
  return card;
}
