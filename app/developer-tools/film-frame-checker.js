// The film frame checker (?film-check=<film>): steps through a played film a quarter of a second at a
// time and measures every word that is on screen, the way a careful viewer would look at each frame.
// It lists, with the times they show: words cut off by the picture's edge while the camera holds still, words spilling out of the sign
// or card they sit on, and words covered by another piece. The rules are in film-frame-rules.js.
//
//   ?film-check=what-is-an-instance                          the whole film in English
//   ?film-check=what-is-an-instance&film-check-language=te   the same in Telugish
//   &from=48&to=75&every=0.25                                 only part of it, or another step
//
// The report shows on the page and is kept as theWindow.filmCheck ({ done, stretches }) for Claude to read.

import { make, showInside } from '../shared/page-pieces.js';
import { findAllOnPage, findAround, putOnTopOfThePage, textOf, giveTheBrowserAMoment, theWindow } from '../shared/browser-words.js';
import { whereOnScreen, everythingDrawnAt, isOutOfSight, howSolidItLooks, isADrawingPiece } from '../shared/screen-words.js';
import { getTheFilmReady } from '../lesson-blocks/played-film/film-loading.js';
import { makeTheStage } from '../lesson-blocks/played-film/film-stage.js';
import { bigEnoughToRead, cutByTheEdge, theCameraIsMoving, boxTheWordsSitOn, spillOutOf, pointsAcross, groupIntoStretches, touches } from './film-frame-rules.js';

const SOLID_ENOUGH_TO_SEE = 0.3;
const SOLID_ENOUGH_TO_HIDE_WORDS = 0.5;
const KIND_IN_WORDS = { edge: 'cut off by the edge', spill: 'spills out of its box', covered: 'covered by another piece' };

const plainBox = ({ left, top, right, bottom }) => ({ left, top, right, bottom });

/** True when the topmost drawn thing at most of the points across the words is something else. */
function wordsAreCovered(words, box, stage) {
  const coveredPoints = pointsAcross(box).filter(({ x, y }) => {
    const top = everythingDrawnAt(x, y).find((thing) => isADrawingPiece(thing) && findAround(thing, '.film-stage') === stage);
    return top && findAround(top, 'text') !== words && howSolidItLooks(top) >= SOLID_ENOUGH_TO_HIDE_WORDS;
  });
  return coveredPoints.length >= 2;
}

/** Every mistake in the frame on screen now, as findings at time T. Edges only count while the camera holds still. */
function mistakesInThisFrame(stage, T, cameraIsMoving) {
  const picture = plainBox(whereOnScreen(stage));
  const findings = [];
  for (const words of findAllOnPage('svg text', stage)) {
    const box = plainBox(whereOnScreen(words));
    if (!touches(box, picture) || !bigEnoughToRead(box) || !textOf(words).trim()) continue;
    if (isOutOfSight(words) || howSolidItLooks(words) < SOLID_ENOUGH_TO_SEE) continue;
    const found = (kind) => findings.push({ at: T, kind, words: textOf(words).trim().slice(0, 48), piece: findAround(words, 'g[id]')?.id || '' });
    if (!cameraIsMoving && cutByTheEdge(box, picture)) found('edge');
    const group = findAround(words, 'g');
    const boxes = group ? findAllOnPage(':scope > rect', group).map((rect) => plainBox(whereOnScreen(rect))) : [];
    if (spillOutOf(box, boxTheWordsSitOn(box, boxes))) found('spill');
    if (wordsAreCovered(words, box, stage)) found('covered');
  }
  return findings;
}

function theReportPanel() {
  const progress = make('p', {}, 'Getting the film ready…');
  const list = make('ol', { style: 'margin:8px 0 0;padding-left:20px;max-height:60vh;overflow:auto' });
  const panel = make('aside', { 'data-devtools': '', style: 'position:fixed;left:0;right:0;bottom:0;z-index:99;background:#111827;color:#e5e7eb;font:13px/1.5 system-ui;padding:12px 16px' },
    make('b', {}, 'Film frame check'), progress, list);
  return { panel, progress, list };
}

function showTheStretches(list, stretches) {
  showInside(list, ...stretches.map((stretch) => make('li', {},
    `${stretch.from.toFixed(2)}–${stretch.to.toFixed(2)} s · "${stretch.words}" ${KIND_IN_WORDS[stretch.kind]}${stretch.piece ? ` (${stretch.piece})` : ''}`)));
}

/** Opens the film on the page and checks it frame by frame. */
export async function installFilmChecker(options) {
  const film = options.get('film-check');
  const language = options.get('film-check-language') === 'te' ? 'te' : 'en';
  const report = theReportPanel();
  putOnTopOfThePage(report.panel);
  const ready = await getTheFilmReady(film, language, { withVoices: false });
  const stage = makeTheStage(ready.film, ready.timeline);
  const room = make('div', { 'data-devtools': '', style: 'position:fixed;left:0;top:0;width:960px;height:540px;z-index:98;background:#000' }, stage.room);
  putOnTopOfThePage(room);
  const every = Number(options.get('every')) || 0.25;
  const from = Number(options.get('from')) || 0.01;
  const to = Math.min(Number(options.get('to')) || ready.timeline.total, ready.timeline.total);
  const findings = [];
  theWindow.filmCheck = { done: false, stretches: [] };
  for (let T = from, frame = 0; T <= to; T += every, frame += 1) {
    stage.paintTheMoment(T);
    const cameraIsMoving = theCameraIsMoving(stage.filmStateAt(T - every, 'cam'), stage.filmStateAt(T + every, 'cam'));
    findings.push(...mistakesInThisFrame(stage.stage, T, cameraIsMoving));
    if (frame % 20 === 0) {
      showInside(report.progress, `Checking ${film} (${language === 'te' ? 'Telugish' : 'English'}): ${T.toFixed(1)} of ${to.toFixed(1)} s`);
      await giveTheBrowserAMoment();
    }
  }
  const stretches = groupIntoStretches(findings, every);
  showInside(report.progress, `${film} (${language === 'te' ? 'Telugish' : 'English'}), ${from.toFixed(1)}–${to.toFixed(1)} s: ${stretches.length} mistake${stretches.length === 1 ? '' : 's'} found`);
  showTheStretches(report.list, stretches);
  theWindow.filmCheck = { done: true, stretches };
}
