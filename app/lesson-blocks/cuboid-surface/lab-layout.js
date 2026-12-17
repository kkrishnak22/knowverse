// Where every part of Box Lab sits. The design follows the tools students and designers already
// know (3D apps, PhET and GeoGebra): the box space is the biggest thing on screen, tools sit in
// small groups at its edges, and the lesson has its own column, so play and reading never fight.
//
//   [ Box Lab ▮▮▯  ·   1 Count  2 Twins  3 Cut open  4 Paint  5 Formula  6 Compare   ·  buttons ]
//   [ rail ][ drawer ]                                                         [ lesson sidebar ]
//   [ Look ]            "what the box waits for"  [Turn it for me]             [ task 2 of 6    ]
//   [ Colours ]                                                                [ the words      ]
//   [ Apart ]                       the box                                    [ the buttons    ]
//   [ Size ]                                                                   [                ]
//   [      ]             face readout                                          [ Need a hint?   ]
//   [      ]         [ 3D Front Top Side Below | − + fit move ]                [                ]
//
// The rail opens one drawer at a time (tool-rail.js); the sidebar slides away to a tab
// (lesson-sidebar.js); "Clean view" (clean-view.js) puts everything away at once. In a narrow
// lab (a phone) the rail lies along the top, the box comes next and the lesson under it.

import { keepRoomForTheBox } from './room-for-the-box.js';
import { make, makeIcon, showInside, addAtTheStart } from '../../shared/page-pieces.js';
import { makeTheCleanView } from './clean-view.js';
import { makeTheToolRail } from './tool-rail.js';
import { makeTheLessonSidebar } from './lesson-sidebar.js';
import { makeTheSectionGuides } from './section-guides.js';
import { makeTheChosenStepGlide } from './chosen-step-glides.js';

const TOOLS = [
  { name: 'look', icon: 'layers' },
  { name: 'colours', icon: 'palette' },
  { name: 'apart', icon: 'unfold' },
  { name: 'size', icon: 'sliders' },
];

/** What goes inside each tool's drawer. */
const insidesOf = (parts) => ({
  look: parts.toolbar.switches,
  colours: parts.toolbar.picks,
  apart: parts.takeApart.inside,
  size: parts.sizeCard.card,
});

/** Put the pieces in their places. Adds `stageArea`, `stageMessage`, `stageTurnButton`, `rail`, `sidebar`, `cleanView` and `guides` to `parts`. */
export function layTheLabOut(t, parts) {
  const steps = make('div', { class: 'kvc-steps', role: 'group', 'aria-label': t('stepsLabel') }, parts.stepButtons);
  showInside(parts.topBar.middle, steps);
  parts.stepGlide = makeTheChosenStepGlide(steps, parts.stepButtons);

  const insides = insidesOf(parts);
  parts.rail = makeTheToolRail({ t, tools: TOOLS.map((tool) => ({ ...tool, title: t('panelTitles')[tool.name], inside: insides[tool.name] })) });
  parts.sidebar = makeTheLessonSidebar({ t, inside: [parts.notes.banner, parts.wordsSide], foot: [] });
  parts.cleanView = makeTheCleanView({ t, block: parts.block, settings: parts.settings, allPanels: () => [drawerAsAPanel(parts.rail), parts.sidebar] });
  addAtTheStart(parts.topBar.buttons, parts.cleanView.namesButton, parts.cleanView.cleanButton);

  parts.stageMessage = make('span', { class: 'kvc-stage-message-words' });
  parts.lessonCaptions = make('p', { class: 'kvc-lesson-captions', 'aria-hidden': 'true' }); // while the lesson's voice speaks, its words show here
  parts.lessonSpot = make('div', { class: 'kvc-lesson-spot' }); // the lesson's bar (lesson-bar.js)
  parts.stageChoices = make('div', { class: 'kvc-stage-choices' }); // a question's answers, right where the student looks
  parts.tally = make('div', { class: 'kvc-tally-line', 'aria-live': 'polite' }); // the live count under the box
  // "Turn it for me", beside the line over the box while the next part is at the back (any task)
  parts.stageTurnButton = make('button', { type: 'button', class: 'kvc-stage-turn', onclick: () => parts.turnToTheNextPart?.() }, makeIcon('orbit'), make('span', {}, t('turnItForMe')));
  parts.stageArea = make('div', { class: 'kvc-stage', 'aria-label': t('dragHint') },
    make('div', { class: 'kvc-canvas' }, parts.picture, parts.hand.hand), parts.stage.cornerZoom);
  const spaceTop = make('div', { class: 'kvc-space-top' },
    make('div', { class: 'kvc-stage-message', 'aria-live': 'polite' }, parts.lessonCaptions, parts.stageMessage, parts.stageChoices, parts.stageTurnButton), parts.notes.note);
  const dock = make('div', { class: 'kvc-dock' }, parts.toolbar.toolbar);
  // a pulled-out part's note sits under the box with the other words, never on the box
  const spaceBottom = make('div', { class: 'kvc-space-bottom' }, parts.hint.box, parts.pullOut.note, make('div', { class: 'kvc-bottom-row' }, parts.tally, parts.hint.button), parts.lessonSpot, parts.readout.line, dock);
  const space = make('div', { class: 'kvc-space' }, parts.stageArea, parts.rail.drawer, spaceTop, spaceBottom, parts.sidebar.tab);
  Object.assign(parts, { space, spaceBottom }); // the lesson's caption keeps inside the one and clear of the other
  parts.roomForTheBox = keepRoomForTheBox({ space, stage: parts.stageArea, over: spaceTop, under: spaceBottom });

  parts.guides = makeTheSectionGuides({ t, block: parts.block, sections: [
    { name: 'topBar', piece: parts.topBar.bar },
    { name: 'steps', piece: steps },
    { name: 'views', piece: dock },
    ...TOOLS.map(({ name }) => ({ name, piece: parts.rail.buttons[name] })),
    { name: 'task', piece: parts.sidebar.sidebar },
    { name: 'space', piece: parts.stageArea, dotGoesIn: spaceTop },
  ] });

  showInside(parts.block,
    parts.topBar.bar,
    make('div', { class: 'kvc-main' }, parts.rail.rail, space, parts.sidebar.sidebar),
    parts.guides.bubble,
    parts.options.panel,
    parts.startCard.overlay,
    parts.endCard.overlay);
}

/** The rail's drawer seen as one panel, so Clean view can put it away and bring the same one back. */
function drawerAsAPanel(rail) {
  let lastOpen = rail.whichIsOpen();
  return {
    isOpen: rail.isOpen,
    openIt(yes) {
      if (!yes) lastOpen = rail.whichIsOpen();
      rail.openIt(yes ? lastOpen : null);
    },
  };
}
