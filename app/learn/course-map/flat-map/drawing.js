// The pieces of the flat journey map (app/learn/course-map/flat-map/flat-map.js), drawn as SVG: the road between
// the stops, each chapter's banner, each level's stop with its stars, and the little rover that
// marks where the student is. Each function only draws; the map decides when.

import { makeDrawingPiece as draw } from '../../../shared/page-pieces.js';
import { setSetting } from '../../../shared/browser-words.js';
import { noteInChosenLanguage } from '../../../shared/language.js';
import { stateOfLevel, chapterSummary } from '../../learner-progress.js';
import { roadBetween, STOP_RADIUS } from '../map-layout.js';
import { lookOfWorld } from './scenery.js';

const STAR = 'M0 -9 L2.6 -2.8 L9.3 -2.8 L3.9 1.2 L5.9 7.6 L0 3.8 L-5.9 7.6 L-3.9 1.2 L-9.3 -2.8 L-2.6 -2.8 Z';
const WIDTH_OF_A_LETTER = 7.5; // pixels, about, in a stop's name

/** A tiny rover, seen from the side: the student's marker on the map. */
export function drawTheRover() {
  const wheel = (x) => draw('circle', { cx: x, cy: 10, r: 5, fill: '#20242f', stroke: '#aab2c5', 'stroke-width': 1.5 });
  return draw('g', { class: 'jr-rover', 'aria-hidden': 'true' },
    draw('ellipse', { cx: 0, cy: 16, rx: 22, ry: 4, fill: '#000', opacity: 0.35 }),
    draw('rect', { x: -4, y: -26, width: 3, height: 16, fill: '#aab2c5' }),
    draw('rect', { x: -10, y: -34, width: 16, height: 9, rx: 3, fill: '#e8ecf5' }),
    draw('circle', { cx: 2, cy: -29.5, r: 2.6, fill: '#7fd8ff' }),
    draw('rect', { x: -22, y: -10, width: 44, height: 16, rx: 5, fill: '#e8ecf5', stroke: '#9aa3ba' }),
    wheel(-14), wheel(0), wheel(14));
}

/**
 * Park the rover beside a stop at (x, y), on the side with more room, clear of the stars above
 * it. `lift` raises it (for a little bounce); `sideOf` picks the side by another x.
 */
export function parkTheRover(rover, mapWidth, x, y, { lift = 0, sideOf = x } = {}) {
  const side = sideOf > mapWidth / 2 ? -1 : 1;
  setSetting(rover, 'transform', `translate(${(x + side * (STOP_RADIUS + 34)).toFixed(1)} ${(y + 6 - lift).toFixed(1)})`);
}

/** The road from stop to stop. Walked (both ends done) is solid, passed over is dotted amber, ahead is faint. */
export function drawTheRoad(map, progress, levels) {
  return map.stops.slice(0, -1).flatMap((stop, place) => {
    const next = map.stops[place + 1];
    const from = stateOfLevel(progress, levels, stop.id);
    const to = stateOfLevel(progress, levels, next.id);
    const kind = from === 'done' && to === 'done' ? 'walked' : from === 'skipped' || to === 'skipped' ? 'skipped' : 'ahead';
    const path = roadBetween(stop, next);
    return [
      draw('path', { d: path, class: 'jr-road-bed' }),
      draw('path', { d: path, class: `jr-road-line ${kind}`, style: `--road:${lookOfWorld(stop.chapter).road}` }),
    ];
  });
}

/** Each chapter's banner: its number, title, and how many levels and stars are done. */
export function drawTheBanners(map, chapters, progress, words) {
  return map.regions.map((region, place) => {
    const sofar = chapterSummary(progress, chapters[place].levels.map((level) => level.id));
    const title = noteInChosenLanguage(chapters[place].note).title.replace(/^Chapter \d+ · /, '');
    const width = Math.min(map.width - 32, 420);
    const banner = draw('g', { class: `jr-banner${sofar.complete ? ' complete' : ''}`, transform: `translate(${region.banner.x - width / 2} ${region.banner.y - 46})`, style: `--accent:${lookOfWorld(place).accent}` },
      draw('rect', { width, height: 92, rx: 18, class: 'jr-banner-bg' }),
      draw('text', { x: width / 2, y: 28, class: 'jr-banner-kicker', 'text-anchor': 'middle' }, words('chapterN', place + 1)),
      draw('text', { x: width / 2, y: 56, class: 'jr-banner-title', 'text-anchor': 'middle' }, title),
      draw('text', { x: width / 2, y: 78, class: 'jr-banner-meta', 'text-anchor': 'middle' }, words('chapterProgress', sofar.done, sofar.total, sofar.stars, sofar.maxStars)));
    if (sofar.complete) banner.append(draw('path', { d: STAR, transform: `translate(${width - 26} 26) scale(1.4)`, class: 'jr-medal' }));
    return banner;
  });
}

/** How far a stop's name moves sideways so it stays on screen near an edge. */
function nameShift(mapWidth, x, name) {
  const half = (name.length * WIDTH_OF_A_LETTER) / 2 + 12;
  return Math.round(Math.min(mapWidth - half, Math.max(half, x)) - x);
}

/** One level's stop: a numbered disc, a pulse if it is next, a flag if skipped, stars if done, and its name. */
export function drawAStop(map, stop, note, state, stars, words) {
  const name = noteInChosenLanguage(note).title.replace(/^Mission \d+ · /, '');
  return draw('g', {
    class: `jr-stop ${state}`, transform: `translate(${stop.x} ${stop.y})`, tabindex: '0', role: 'button',
    style: `--accent:${lookOfWorld(stop.chapter).accent}`,
    'aria-label': words('stopLabel', stop.index + 1, noteInChosenLanguage(note).title, words(`state_${state}`), stars),
  },
    state === 'next' && draw('circle', { r: STOP_RADIUS + 10, class: 'jr-stop-pulse' }),
    draw('circle', { r: STOP_RADIUS + 6, class: 'jr-stop-ring' }),
    draw('circle', { r: STOP_RADIUS, class: 'jr-stop-disc' }),
    draw('text', { y: 8, class: 'jr-stop-num', 'text-anchor': 'middle' }, String(stop.index + 1)),
    state === 'skipped' && draw('g', { transform: `translate(${STOP_RADIUS - 4} ${-STOP_RADIUS + 4})`, class: 'jr-stop-flag' }, draw('circle', { r: 10 }), draw('text', { y: 5, 'text-anchor': 'middle' }, '!')),
    state === 'done' && draw('g', { class: 'jr-stars', transform: `translate(0 ${-STOP_RADIUS - 14})` },
      [-22, 0, 22].map((x, place) => draw('path', { d: STAR, transform: `translate(${x} ${place === 1 ? -4 : 0})`, class: place < stars ? 'on' : 'off' }))),
    draw('text', { x: nameShift(map.width, stop.x, name), y: STOP_RADIUS + 26, class: 'jr-stop-label', 'text-anchor': 'middle' }, name));
}
