// The flat journey map: a course drawn as an adventure, for screens that cannot draw the 3D map.
// Chapters are worlds, levels are stops on a road that climbs from level 1 (bottom) to the newest
// chapter (top). Nothing is locked: any stop opens its level card. The map only shows the way:
// what is done (gold, with stars), where the student is (the rover), what is next, what was skipped.
//
//   openTheFlatMap(where, { course, modules, lessons }, { words }) → close
//
// Every movement runs on the shared frame loop and stops by itself; less motion is honoured.
// Words come from the Learn screen's word list (`words`), so it keeps one list.

import { make, showInside, makeDrawingPiece as draw } from '../../../shared/page-pieces.js';
import { switchLook, removeLook, addLook, setSetting, hideIt, putTheCursorIn, whenClicked, whenKeyPressed, whenThisHappens, theClickWasOn } from '../../../shared/browser-words.js';
import { scrollDownTo, howFarScrolled, visibleHeightOf, visibleWidthOf, whenTheSizeChanges, whenTheUserTakesOver, theUserWantsLessMotion } from '../../../shared/screen-words.js';
import { noteInChosenLanguage } from '../../../shared/language.js';
import { readProgress, stateOfLevel, nextLevelToPlay, starsFor, chapterSummary } from '../../learner-progress.js';
import { levelIdsOf } from '../../../notes/read-the-course.js';
import { playOverTime, slowInSlowOut } from '../../../shared/motion/change-over-time.js';
import { placeTheFlatMap, pointPartWayAlong } from '../map-layout.js';
import { drawTheScenery } from './scenery.js';
import { drawTheRover, parkTheRover, drawTheRoad, drawTheBanners, drawAStop } from './drawing.js';
import { fillTheLevelCard } from './level-card.js';
import { whatToShowFirst, rememberWhatWasSeen } from '../first-look.js';
import { theTopBar } from './top-bar.js';
import { theListForScreenReaders } from '../map-panel.js';

const GLIDE_TIME = 900; // milliseconds
const DRIVE_TIME = 1400;
const BOUNCE_TIME = 4000;

/** Where the student is: the last level they played, else the next one, else the last. */
const whereTheStudentIs = (progress, levels) => (progress.last && levels.includes(progress.last) ? progress.last : nextLevelToPlay(progress, levels) || levels.at(-1));

/** The map's pieces: a scrolling drawing (scenery, road, banners, stops), the top bar, the card and the list. */
function buildTheMapPieces(where, words) {
  const pieces = {
    scenery: draw('g', { 'aria-hidden': 'true' }),
    road: draw('g', { class: 'jr-road' }),
    banners: draw('g', { class: 'jr-banners' }),
    stops: draw('g', { class: 'jr-stops' }),
    topBar: make('header', { class: 'jr-hud' }),
    card: make('section', { class: 'jr-card', role: 'dialog', 'aria-modal': 'false', hidden: true }),
    listForScreenReaders: make('nav', { class: 'sr-only', 'aria-label': words('journeyList') }),
  };
  pieces.picture = draw('svg', { class: 'jr-map', role: 'presentation' }, pieces.scenery, pieces.road, pieces.banners, pieces.stops);
  pieces.scroller = make('div', { class: 'jr-scroll', tabindex: '-1' }, pieces.picture);
  showInside(where, make('div', { class: 'jr' }, pieces.scroller, pieces.topBar, pieces.card, pieces.listForScreenReaders));
  return pieces;
}

export function openTheFlatMap(where, courseData, { words }) {
  const levels = levelIdsOf(courseData);
  const chapters = courseData.modules.map((chapter) => ({ id: chapter.module.id, note: chapter.module, levels: chapter.lessons.filter((lesson) => !lesson.placeholder) }));
  const allLevels = chapters.flatMap((chapter) => chapter.levels);
  const drawingName = `jr${Math.random().toString(36).slice(2, 7)}`; // keeps this map's colour fills apart from any other

  const { scroller, picture, scenery, road, banners, stops, topBar, card, listForScreenReaders } = buildTheMapPieces(where, words);

  let map = null;
  let stopPieces = new Map();
  let rover = null;
  let width = 0;
  let openLevel = null; // the level whose card is open
  let stopTheGlide = () => {};
  let stopTheRover = () => {};
  const stopOf = (level) => map.stops.find((stop) => stop.id === level);

  function drawEverything() {
    width = visibleWidthOf(scroller) || visibleWidthOf(where) || 800;
    map = placeTheFlatMap(chapters, width);
    setSetting(picture, 'viewBox', `0 0 ${map.width} ${map.height}`);
    setSetting(picture, 'width', map.width);
    setSetting(picture, 'height', map.height);
    showInside(scenery);
    drawTheScenery(scenery, map, drawingName, words('soonIsland'));
    drawWhatProgressChanges();
  }

  function drawWhatProgressChanges() {
    const progress = readProgress();
    showInside(road, drawTheRoad(map, progress, levels));
    showInside(banners, drawTheBanners(map, chapters, progress, words));
    drawTheStops(progress);
    showInside(topBar, theTopBar(courseData.course, allLevels, progress, levels, words, (next) => {
      glideTo(next);
      openTheCard(next);
    }));
    showInside(listForScreenReaders, theListForScreenReaders(allLevels, progress, levels, words));
  }

  function drawTheStops(progress) {
    stopPieces = new Map();
    showInside(stops, map.stops.map((stop) => {
      const piece = drawAStop(map, stop, allLevels[stop.index], stateOfLevel(progress, levels, stop.id), starsFor(progress.levels[stop.id]), words);
      whenClicked(piece, () => openTheCard(stop.id));
      whenKeyPressed((key) => keyOnAStop(key, stop), { on: piece });
      stopPieces.set(stop.id, piece);
      return piece;
    }));
    rover = drawTheRover();
    const here = stopOf(whereTheStudentIs(progress, levels));
    if (!here) return;
    parkTheRover(rover, map.width, here.x, here.y);
    stops.append(rover);
  }

  /** Enter or Space opens a stop's card; up and down move to the next or previous stop. */
  function keyOnAStop(key, stop) {
    if (key.name === 'Enter' || key.name === ' ') {
      key.stopTheUsualAction();
      openTheCard(stop.id);
    }
    if (key.name !== 'ArrowUp' && key.name !== 'ArrowDown') return;
    key.stopTheUsualAction();
    const nextStop = map.stops[stop.index + (key.name === 'ArrowUp' ? 1 : -1)];
    if (!nextStop) return;
    putTheCursorIn(stopPieces.get(nextStop.id));
    glideTo(nextStop.id);
  }

  function openTheCard(level) {
    const stop = stopOf(level);
    openLevel = level;
    for (const [id, piece] of stopPieces) switchLook(piece, 'open', id === level);
    const about = { stop, note: allLevels[stop.index], chapterNote: chapters[stop.chapter].note, progress: readProgress(), levels, allLevels };
    fillTheLevelCard(card, about, { words, whenClosed: closeTheCard });
  }

  function closeTheCard() {
    openLevel = null;
    hideIt(card);
    for (const piece of stopPieces.values()) removeLook(piece, 'open');
  }

  /** Glide the map's scroll so a stop sits a little above the middle. */
  function glideTo(level, duration = GLIDE_TIME) {
    const stop = stopOf(level);
    if (!stop) return;
    const goal = Math.max(0, Math.min(map.height - visibleHeightOf(scroller), stop.y - visibleHeightOf(scroller) * 0.55));
    stopTheGlide();
    if (theUserWantsLessMotion() || duration <= 0) return void scrollDownTo(scroller, goal);
    const start = howFarScrolled(scroller).top;
    stopTheGlide = playOverTime(duration, (share) => scrollDownTo(scroller, start + (goal - start) * slowInSlowOut(share)));
  }

  /** The rover bobs gently for a few seconds after something happens, then rests. */
  function bounceTheRover() {
    if (theUserWantsLessMotion() || !rover) return;
    const here = stopOf(whereTheStudentIs(readProgress(), levels));
    if (!here) return;
    stopTheRover();
    stopTheRover = playOverTime(BOUNCE_TIME, (share, timeSoFar) =>
      parkTheRover(rover, map.width, here.x, here.y, { lift: Math.abs(Math.sin(timeSoFar / 260)) * 6 * (1 - share) }));
  }

  /** The rover drives along the road from one stop to another, over every stop between. Finishes when it arrives. */
  function driveTheRover(fromLevel, toLevel) {
    const from = stopOf(fromLevel);
    const to = stopOf(toLevel);
    if (!from || !to || theUserWantsLessMotion()) return Promise.resolve();
    glideTo(toLevel, DRIVE_TIME);
    stopTheRover();
    return new Promise((arrived) => {
      stopTheRover = playOverTime(DRIVE_TIME, (share, timeSoFar) => {
        const stopsToGo = to.index - from.index;
        const along = slowInSlowOut(share) * stopsToGo;
        const leg = Math.min(stopsToGo - 1, Math.floor(along));
        const point = pointPartWayAlong(map.stops[from.index + leg], map.stops[from.index + leg + 1], along - leg);
        parkTheRover(rover, map.width, point.x, point.y, { lift: Math.abs(Math.sin(timeSoFar / 90)) * 2, sideOf: to.x });
      }, { whenDone: arrived });
    });
  }

  /** On the first visit: a slow fly-over from the top of the map (what is coming) down to level 1. */
  function tourFromTheTop() {
    const first = stopOf(levels[0]);
    if (!first) return;
    const goal = Math.max(0, first.y - visibleHeightOf(scroller) * 0.6);
    scrollDownTo(scroller, 0);
    stopTheGlide = playOverTime(Math.min(5200, 1800 + map.height * 0.9), (share) => scrollDownTo(scroller, goal * slowInSlowOut(share)), { whenDone: bounceTheRover });
  }

  /** Back from a finished level: the rover drives on, and a chapter that just got finished lights up once. */
  function driveOnFrom(finished, target, doneBefore) {
    glideTo(finished, 0);
    driveTheRover(finished, target).then(() => {
      bounceTheRover();
      const chapter = stopOf(finished)?.chapter;
      if (chapter == null) return;
      const chapterLevels = chapters[chapter].levels.map((level) => level.id);
      const wasFinishedBefore = chapterLevels.every((level) => doneBefore.includes(level));
      if (!wasFinishedBefore && chapterSummary(readProgress(), chapterLevels).complete) addLook(banners.children[chapter], 'celebrate');
    });
  }

  function theFirstLook() {
    const progress = readProgress();
    const here = whereTheStudentIs(progress, levels) || levels[0];
    const first = whatToShowFirst(progress, here);
    if (first.kind === 'tour') tourFromTheTop();
    else if (first.kind === 'driveOn') driveOnFrom(first.finished, here, first.doneBefore);
    else {
      glideTo(here, 0);
      bounceTheRover();
    }
    rememberWhatWasSeen(progress, levels, here);
  }

  function whenTheSizeChanged() {
    if (Math.abs((visibleWidthOf(scroller) || 0) - width) < 2) return;
    const stillOpen = openLevel;
    drawEverything();
    if (stillOpen) openTheCard(stillOpen);
  }

  const stopWatching = [
    whenTheSizeChanges(scroller, whenTheSizeChanged),
    whenKeyPressed((key) => key.name === 'Escape' && openLevel && closeTheCard()),
    whenThisHappens('kv-progress-changed', drawWhatProgressChanges),
    whenTheUserTakesOver(scroller, () => stopTheGlide()),
    whenClicked(scroller, (click) => openLevel && !theClickWasOn(click, '.jr-stop') && closeTheCard()),
  ];
  drawEverything();
  theFirstLook();

  return () => {
    stopTheGlide();
    stopTheRover();
    stopWatching.forEach((stop) => stop());
  };
}
