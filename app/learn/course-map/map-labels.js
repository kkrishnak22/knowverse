// The labels over the 3D map (app/learn/course-map/course-map.js): a tag over every level's pad and a name
// for every chapter. They are page pieces laid over the 3D drawing and follow it each time the
// world draws a frame, so they need no loop of their own. A chapter's name slides along the edge
// of the screen rather than being cut off, and steps aside rather than cover a pad's tag.

import { make } from '../../shared/page-pieces.js';
import { setText, setTheLooks, switchLook, setSetting } from '../../shared/browser-words.js';
import { sizeOf, moveSmoothlyTo, visibleWidthOf } from '../../shared/screen-words.js';
import { noteInChosenLanguage } from '../../shared/language.js';
import { stateOfLevel, starsFor, chapterSummary } from '../learner-progress.js';

const twoDigits = (number) => String(number).padStart(2, '0');
export const levelTitle = (note) => noteInChosenLanguage(note).title.replace(/^Mission \d+ · /, '');
export const chapterTitle = (note) => noteInChosenLanguage(note).title.replace(/^Chapter \d+ · /, '');
const overlap = (one, two) => one.left < two.right && one.right > two.left && one.top < two.bottom && one.bottom > two.top;

/**
 * Make the labels inside `where`. `whenChosen(level)` runs when a pad's tag is clicked.
 * Gives back { redraw(progress, { chosen, pointedAt }), follow(view, layout, roomOnTheRight) }, where
 * `view` is what the world gives each frame: whereIsTheLevel(level) and whereOnScreen(x, y, z) → { x, y, on }.
 */
export function makeTheMapLabels(where, { chapters, allLevels, levels, words, whenChosen }) {
  const tags = new Map(allLevels.map((note, place) => {
    const title = make('span', { class: 'jm-tag-title' });
    const tag = make('button', { class: 'jm-tag', type: 'button', tabindex: '-1', onclick: () => whenChosen(note.id) },
      make('i', { class: 'jm-dot' }), make('b', {}, twoDigits(place + 1)), title);
    where.append(tag);
    return [note.id, { tag, title, note, place }];
  }));
  const chapterNames = chapters.map(() => {
    const small = make('small', {});
    const strong = make('strong', {});
    const label = make('div', { class: 'jm-zone' }, small, strong);
    where.append(label);
    return { label, small, strong };
  });

  function redraw(progress, { chosen, pointedAt }) {
    for (const [level, { tag, title, note, place }] of tags) {
      const state = stateOfLevel(progress, levels, level);
      setTheLooks(tag, `jm-tag ${state}${level === chosen ? ' selected' : ''}${level === pointedAt ? ' hover' : ''}`);
      setText(title, `. ${levelTitle(note)}`);
      setSetting(tag, 'aria-label', words('stopLabel', place + 1, noteInChosenLanguage(note).title, words(`state_${state}`), starsFor(progress.levels[level])));
    }
    chapters.forEach((chapter, place) => {
      const sofar = chapterSummary(progress, chapter.levels.map((level) => level.id));
      setText(chapterNames[place].small, `${words('chapterN', place + 1)} · ${sofar.done}/${sofar.total}`);
      setText(chapterNames[place].strong, chapterTitle(chapter.note));
      switchLook(chapterNames[place].label, 'complete', sofar.complete);
    });
  }

  /** Move every pad's tag over its pad. Gives back the screen boxes of the tags that can be seen. */
  function followThePads(view) {
    const shownTags = [];
    for (const [level, { tag }] of tags) {
      const spot = view.whereIsTheLevel(level);
      moveSmoothlyTo(tag, spot.x, spot.y);
      switchLook(tag, 'off', !spot.on);
      if (!spot.on || !/\b(done|next|selected|hover)\b/.test(tag.className)) continue;
      const width = sizeOf(tag).width || 120;
      shownTags.push({ left: spot.x - width / 2 - 6, right: spot.x + width / 2 + 6, top: spot.y - 50, bottom: spot.y - 6 });
    }
    return shownTags;
  }

  /** Move each chapter's name near where its city starts, along the screen's edge when needed. */
  function followTheChapters(view, layout, roomOnTheRight, shownTags) {
    layout.zones.forEach((zone, place) => {
      const { label } = chapterNames[place];
      const firstPad = layout.pads.find((pad) => pad.chapter === place);
      const spot = view.whereOnScreen(zone.x0 + 1.5, 0.2, (firstPad?.z ?? 0) + 7.5); // the near side of the road, clear of chapter 1's scenes
      const { width = 200, height = 50 } = sizeOf(label);
      const leftmost = 16 + width * 0.1;
      const rightmost = visibleWidthOf(where) - roomOnTheRight - 16 - width * 0.9;
      const x = Math.min(Math.max(spot.x, leftmost), rightmost);
      const y = Math.max(spot.y, 70 + height); // never under the progress pill
      moveSmoothlyTo(label, x, y);
      const box = { left: x - width * 0.1, right: x + width * 0.9, top: y - height, bottom: y };
      const farAway = spot.x > rightmost + width || spot.x < leftmost - width * 1.5; // a chapter far away does not slide in
      switchLook(label, 'off', !spot.on || farAway || shownTags.some((tag) => overlap(tag, box)));
    });
  }

  return {
    redraw,
    follow: (view, layout, roomOnTheRight) => followTheChapters(view, layout, roomOnTheRight, followThePads(view)),
  };
}
