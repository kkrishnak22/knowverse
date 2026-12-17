// Makes every piece of the cuboid lab (the box picture, the bars, the panels' insides, the cards)
// and hands them to lab-layout.js, which puts them in their places, so cuboid-surface.js only
// has to run it.
// What the pieces do when pressed comes from `act`, the lab's own actions.

import { make, makeDrawingPiece } from '../../shared/page-pieces.js';
import { PICTURE_WIDTH, PICTURE_HEIGHT } from './box-drawing.js';
import { makeTheBoxToolbar } from './box-toolbar.js';
import { makeTheStageControls } from './stage-controls.js';
import { makeTheFaceReadout } from './face-readout.js';
import { makeTheHandPointer } from './hand-pointer.js';
import { makeTheHintBox } from './hint-box.js';
import { makeTheTaskNotes } from './task-notes.js';
import { makeTheOptionsPanel } from './options-panel.js';
import { makeTheLabTopBar } from './lab-top-bar.js';
import { makeTheStartCard, makeTheEndCard } from './lab-screens.js';
import { makeTheBoxSizePanel } from './box-size-panel.js';
import { makeThePullOut } from './pull-out-a-part.js';
import { layTheLabOut } from './lab-layout.js';
import { makeTheTakeApart } from './take-apart.js';
import { makeTheDottedWords } from './clickable-words.js';

/** Make the pieces. `act` holds the lab's actions: goToStep, turnTheBoxTo, redraw, sizeChanged, startAgain, hintsNow, tasksNow. */
export function makeThePartsOfTheLab({ t, box, settings, steps, act }) {
  const block = make('div', { class: 'kvc' });
  const picture = makeDrawingPiece('svg', { class: 'kvc-picture', viewBox: `0 0 ${PICTURE_WIDTH} ${PICTURE_HEIGHT}`, role: 'img', tabindex: '0', 'aria-label': t('pictureLabel') });
  const options = makeTheOptionsPanel({ t, settings, startAgain: act.startAgain, flipTheWholeScreen: () => parts.topBar.flipTheWholeScreen() });
  const hand = makeTheHandPointer({ t });
  const stage = makeTheStageControls({ t, picture, box, redraw: act.redraw });
  const pullOut = makeThePullOut({ box, redraw: act.redraw });
  const dottedWords = makeTheDottedWords({ t, box, pullOut: pullOut.pullOut });
  const parts = {
    block,
    settings,
    picture,
    options,
    hand,
    stage,
    dottedWords,
    toolbar: makeTheBoxToolbar({ t, settings, turnTheBoxTo: act.turnTheBoxTo, alsoInTheBar: stage.controls }),
    wordsSide: make('div', { class: 'kvc-words' }),
    stepButtons: steps.map((step) => make('button', { type: 'button', class: 'kvc-step', onclick: () => act.goToStep(step.name) },
      make('span', {}, t(step.title)), make('span', { class: 'kvc-step-bar', 'aria-hidden': 'true' }))),

    readout: makeTheFaceReadout({ t, picture, box, dotted: dottedWords.dottedOverTheBox }),
    sizeCard: makeTheBoxSizePanel({ t, box, sizeChanged: act.sizeChanged }),
    pullOut,
    takeApart: makeTheTakeApart({ t, box, redraw: act.redraw }),
    hint: makeTheHintBox({ t, dotted: dottedWords.dotted, hintsNow: act.hintsNow, whenAsked: () => hand.playAgain() }),
    notes: makeTheTaskNotes({ t, settings, dotted: dottedWords.dotted }),
    topBar: makeTheLabTopBar({ t, block, openOptions: () => options.openIt(!options.isOpen()), openGuide: () => parts.guides.startTheTour() }),
    startCard: makeTheStartCard({ t, tasks: act.tasksNow, goToTask: act.goToStep }),
    endCard: makeTheEndCard({ t, startAgain: act.startAgain }),
  };
  layTheLabOut(t, parts);
  parts.stop = () => [parts.stage, parts.readout, parts.notes, parts.topBar, parts.pullOut, parts.takeApart, parts.cleanView, parts.roomForTheBox, parts.stepGlide].forEach((part) => part.stop());
  return parts;
}
