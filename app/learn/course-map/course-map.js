// The course map in 3D: the world (./3d-world/world.js) with the screen around it: a label over every
// pad (./map-labels.js), a progress pill, the level panel and a small legend (./map-panel.js). The
// panel always shows one level: the next one to play unless the student picks another pad, so its
// Start button is also "continue".
//
//   openTheMap(where, { course, modules, lessons }, { words }) → close (with close.changeTheWords())
//
// A level with a story (../story-films/film-scripts.js) plays it the first time its pad is clicked: the panels step
// aside and ../story-films/play-a-film.js films the lesson's scene; afterwards the panel offers "Watch the story".
//
// three.js (about 800 KB) downloads at once when the visitor got here by a click; on a cold page
// load it waits until the pointer reaches the map (docs/quality-checklist.md, load.heavy-before-ask).
// Without 3D drawing the flat map (./flat-map/flat-map.js) is used instead.

import { make, showInside, whenTheUserReachesFor } from '../../shared/page-pieces.js';
import { addLook, removeLook, hasLook, setDetail, findOnPage, putTheCursorIn, changeTheAddress, whenKeyPressed, whenThisHappens, theVisitorHasClickedOrTyped } from '../../shared/browser-words.js';
import { sizeOf, visibleWidthOf, whenTheSizeChanges, thisScreenCanDraw3D } from '../../shared/screen-words.js';
import { readRememberedChoices, rememberChoices } from '../../shared/saved-in-this-browser.js';
import { chosenLanguage } from '../../shared/language.js';
import { readProgress, stateOfLevel, nextLevelToPlay } from '../learner-progress.js';
import { levelIdsOf } from '../../notes/read-the-course.js';
import { openTheFlatMap } from './flat-map/flat-map.js';
import { storyForTheLesson } from '../story-films/film-scripts.js';
import { makeTheMapLabels } from './map-labels.js';
import { theLevelPanel, theProgressPill, theLegend, theListForScreenReaders } from './map-panel.js';
import { whatToShowFirst, rememberWhatWasSeen } from './first-look.js';

const WIDE_SCREEN = 900; // pixels: from here the panel stands on the right, below it at the bottom

/** The level the student is at: the next one to play, else the last one played, else the last. */
const whereTheStudentIs = (progress, levels) => nextLevelToPlay(progress, levels) || (progress.last && levels.includes(progress.last) ? progress.last : levels.at(-1));

/** The course arranged for the map: chapters, every level in order, and ways to look each up. */
function arrangeTheCourse(courseData) {
  const chapters = courseData.modules.map((chapter) => ({ id: chapter.module.id, note: chapter.module, levels: chapter.lessons.filter((lesson) => !lesson.placeholder) }));
  const allLevels = chapters.flatMap((chapter) => chapter.levels);
  return {
    chapters,
    allLevels,
    levels: levelIdsOf(courseData),
    noteOf: new Map(allLevels.map((note) => [note.id, note])),
    chapterOf: new Map(chapters.flatMap((chapter, place) => chapter.levels.map((note) => [note.id, place]))),
  };
}

/** The map's pieces: the 3D stage, the layer of labels, the pill, the panel, the legend and the list. */
function buildTheMapPieces(where, words) {
  const pieces = {
    stage: make('div', { class: 'jm-stage', 'aria-hidden': 'true' }),
    labelLayer: make('div', { class: 'jm-tags' }),
    pill: make('div', { class: 'jm-pill', role: 'status' }),
    panel: make('aside', { class: 'jm-panel', 'aria-live': 'polite' }),
    legend: make('ul', { class: 'jm-legend' }),
    listForScreenReaders: make('nav', { class: 'sr-only', 'aria-label': words('journeyList') }),
  };
  pieces.map = make('div', { class: 'jm', role: 'region', 'aria-label': words('mapLabel'), tabindex: '0' }, Object.values(pieces));
  showInside(where, pieces.map);
  return pieces;
}

export function openTheMap(where, courseData, { words }) {
  if (!thisScreenCanDraw3D()) return openTheFlatMap(where, courseData, { words });
  const course = arrangeTheCourse(courseData);
  const { levels } = course;

  const { map, stage, labelLayer, pill, panel, legend, listForScreenReaders } = buildTheMapPieces(where, words);

  let world = null;
  let chosen = whereTheStudentIs(readProgress(), levels);
  let pointedAt = null;
  let closed = false;
  let film = null; // the story playing now (../story-films/play-a-film.js), if any
  let roomOnTheRight = 0; // what the panel covers, so the world centres pads in what is left
  let closeTheFlatMap = null;
  let stopWaitingForTheUser = () => {};
  const labels = makeTheMapLabels(labelLayer, { ...course, words, whenChosen: (level) => choose(level, { byPointer: true }) });

  function drawTheWords() {
    const progress = readProgress();
    labels.redraw(progress, { chosen, pointedAt });
    showInside(pill, theProgressPill(progress, levels, course.chapterOf.get(whereTheStudentIs(progress, levels)) ?? 0, words));
    showInside(legend, theLegend(progress, levels, words));
    showInside(listForScreenReaders, theListForScreenReaders(course.allLevels, progress, levels, words));
    drawThePanel(progress);
  }

  function drawThePanel(progress = readProgress()) {
    if (!course.noteOf.has(chosen)) return;
    setDetail(panel, 'state', stateOfLevel(progress, levels, chosen));
    showInside(panel, theLevelPanel(chosen, progress, course, words, { step, watchTheStory }));
  }

  function drawEverything() {
    drawTheWords();
    world?.colourThePads(statesOfAllLevels());
  }

  const statesOfAllLevels = () => {
    const progress = readProgress();
    return Object.fromEntries(levels.map((level) => [level, stateOfLevel(progress, levels, level)]));
  };

  /** Choose a level. A pad clicked for the first time plays its story, if it has one. */
  function choose(level, { glide = true, byPointer = false } = {}) {
    if (film) return;
    const story = byPointer && world && storyForTheLesson(level);
    if (story && !readRememberedChoices().storySeen?.[story.id]) return void watchTheStory(level);
    chosen = level;
    world?.choose(level, { glide });
    labels.redraw(readProgress(), { chosen, pointedAt });
    drawThePanel();
  }

  function step(by) {
    const next = levels[levels.indexOf(chosen) + by];
    if (next) choose(next);
  }

  /** Play a level's story: the camera flies into its scene and the panels step aside until it ends. */
  async function watchTheStory(level) {
    const story = storyForTheLesson(level);
    if (!story || film) return;
    if (!world) await startTheWorld(); // the button can be pressed before the world has downloaded
    if (closed || film || !world) return;
    chosen = level;
    drawTheWords();
    const { playTheStory } = await import('../story-films/play-a-film.js');
    if (closed || film || !world) return;
    film = playTheStory(map, world, level, { words, lang: chosenLanguage(), onEnd: whenTheStoryEnds });
    if (!film) return;
    addLook(map, 'filming');
    rememberChoices({ storySeen: { ...(readRememberedChoices().storySeen || {}), [story.id]: true } });
    // Behind the film, the map waits at this level, so the last shot lands on it.
    const pad = world.layout.pads.find((onePad) => onePad.id === level);
    world.choose(level, { glide: false });
    world.glideTo(pad.x, pad.z, { duration: 0, zoom: 64 });
  }

  function whenTheStoryEnds() {
    film = null;
    removeLook(map, 'filming');
    drawEverything();
    putTheCursorIn(findOnPage('.jm-watch', panel));
  }

  /** Each time the world draws: fade in after the first frame, and move the labels with it. */
  function whenTheWorldDraws(view) {
    if (!hasLook(map, 'ready')) {
      removeLook(map, 'loading');
      addLook(map, 'ready');
    }
    labels.follow(view, world.layout, roomOnTheRight);
  }

  function makeRoomForThePanel() {
    if (!world) return;
    const isWide = visibleWidthOf(map) >= WIDE_SCREEN;
    roomOnTheRight = isWide ? sizeOf(panel).width + 32 : 0;
    world.makeRoomForThePanels(isWide ? { right: roomOnTheRight, bottom: 0 } : { right: 0, bottom: sizeOf(panel).height + 16 });
  }

  function keyOnTheMap(key) {
    if (film) return; // the story has its own keys
    if (key.name === 'ArrowRight' || key.name === 'ArrowDown') {
      key.stopTheUsualAction();
      step(1);
    } else if (key.name === 'ArrowLeft' || key.name === 'ArrowUp') {
      key.stopTheUsualAction();
      step(-1);
    } else if (key.name === 'Enter' && chosen && !key.cameFrom('a, button')) changeTheAddress(`#/learn/${chosen}`);
  }

  /** What the world shows first: a glide along the road, the rover driving on, or the student's level. */
  function theFirstLook() {
    const progress = readProgress();
    const here = whereTheStudentIs(progress, levels);
    const first = whatToShowFirst(progress, here);
    const padOf = (level) => world.layout.pads.find((pad) => pad.id === level);
    if (first.kind === 'tour') {
      const farEnd = world.layout.pads.at(-1);
      world.glideTo(farEnd.x, farEnd.z, { duration: 0, zoom: 95 });
      world.parkTheRover(here);
      world.choose(here, { glide: false });
      world.glideTo(world.layout.pads[0].x, world.layout.pads[0].z, { duration: 3200, zoom: 64 });
    } else if (first.kind === 'driveOn') {
      world.parkTheRover(first.finished);
      world.choose(first.finished, { glide: false });
      world.glideTo(padOf(first.finished).x, padOf(first.finished).z, { duration: 0 });
      world.driveTheRover(first.finished, here).then(() => !closed && choose(here));
    } else {
      world.parkTheRover(here);
      world.choose(chosen, { glide: false });
      world.glideTo(padOf(chosen).x, padOf(chosen).z, { duration: 0 });
    }
    rememberWhatWasSeen(progress, levels, here);
  }

  let starting = null;
  /** Download and build the world, once, however many things ask. */
  const startTheWorld = () => (starting ||= buildIt());

  async function buildIt() {
    stopWaitingForTheUser();
    addLook(map, 'loading');
    try {
      const { buildTheWorld } = await import('./3d-world/world.js');
      if (closed) return;
      world = await buildTheWorld(stage, {
        chapters: course.chapters,
        whenChosen: (level) => choose(level, { byPointer: true }),
        whenPointedAt: (level) => {
          pointedAt = level;
          labels.redraw(readProgress(), { chosen, pointedAt });
        },
        whenDrawn: whenTheWorldDraws,
      });
      if (closed) return void (world.throwAway(), (world = null));
    } catch (problem) {
      console.warn('The 3D map could not start; showing the flat map.', problem);
      if (!closed) closeTheFlatMap = openTheFlatMap(where, courseData, { words });
      return;
    }
    world.colourThePads(statesOfAllLevels());
    makeRoomForThePanel();
    theFirstLook();
  }

  drawTheWords();
  if (theVisitorHasClickedOrTyped()) startTheWorld();
  else stopWaitingForTheUser = whenTheUserReachesFor(map, startTheWorld);
  const stopWatching = [
    whenTheSizeChanges(panel, makeRoomForThePanel),
    whenTheSizeChanges(map, makeRoomForThePanel),
    whenKeyPressed(keyOnTheMap, { on: map }),
    whenThisHappens('kv-progress-changed', drawEverything),
  ];

  const close = () => {
    closed = true;
    film?.stop();
    stopWaitingForTheUser();
    stopWatching.forEach((stop) => stop());
    world?.throwAway();
    closeTheFlatMap?.();
  };
  /** The language changed: new words, same world (the 3D scene needs no rebuilding). */
  close.changeTheWords = () => {
    if (closeTheFlatMap) return false;
    drawTheWords();
    return true;
  };
  return close;
}
