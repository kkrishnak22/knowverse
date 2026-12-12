// The pictures of the IT person's look-closer moments (moments-english.js says what they say), on the
// incident list of app-pages-incident.js:
//   it            Priya's row lights up; a pointer opens it; her ticket goes from New to In Progress.
//                 Then the Short description and the Assignment group glow: two ways to look deeper.
//   it-problems   "What can go wrong?": the form steps aside and the other rows of the list get their
//                 words as the voice names each problem.
//   it-team       "Who is the IT team?": beside the Assignment group, a laptop, a phone and an app
//                 pop up as the voice names them.

import { pop, show, hide, go, cam, scene, later } from '../../film-cue-makers.js';
import { closeOnTheScreenOf, breathing, hideTheOfficeHints } from './moments-scenes-kit.js';

export const IT_SPOTS = {
  'it-more': [
    { piece: 'c1-problem-field', moment: 'it-problems', label: { en: 'What can go wrong?', te: 'Emi problems ravochu?' } },
    { piece: 'c1-group-field', moment: 'it-team', label: { en: 'Who is the IT team?', te: 'IT team evaru?' } },
  ],
};

const AS_IT_WAS = [   // the list as the IT person first sees Priya's ticket
  [0, 'c1-form', { o: 0 }, 0, 'linear'], [0, 'c1-row-new', { o: 1 }, 0, 'linear'], [0, 'c1-row-progress', { o: 0 }, 0, 'linear'],
  [0, 'c1-form-new', { o: 1 }, 0, 'linear'], [0, 'c1-form-progress', { o: 0 }, 0, 'linear'],
];

export const IT_SCENES = {
  it: scene(.8,
    hideTheOfficeHints(), AS_IT_WAS, [0, 'c1-pointer', { x: 120, y: 80, o: 0 }, 0, 'linear'],
    cam(0, ...closeOnTheScreenOf('c1'), 1.0, 'inout'),
    show('row', 'c1-row-hint', .25), show('row+0.4', 'c1-row-hint', .3, .5), show('row+0.8', 'c1-row-hint', .3, 1),
    show('opens-0.7', 'c1-pointer', .15), go('opens-0.65', 'c1-pointer', 104, 44, .55, 'inout'),
    ['opens', 'c1-pointer', { s: .8 }, .07, 'out'], ['opens+0.08', 'c1-pointer', { s: 1 }, .15, 'out'],
    hide('opens+0.1', 'c1-row-hint', .15), show('opens+0.1', 'c1-form', .25), hide('opens+0.3', 'c1-pointer', .2),
    hide('fixing', 'c1-form-new', .1), pop('fixing', 'c1-form-progress', .35),
    hide('fixing', 'c1-row-new', .01), show('fixing', 'c1-row-progress', .01),   // under the form: the row matches when it closes
    ['end-0.3', 'wait', { spots: 'it-more' }],
    breathing('end-0.3', 'c1-problem-hint'), breathing(later('end-0.3', .2), 'c1-group-hint')),
  'it-problems': scene(.8,
    hide(0, 'c1-problem-hint', .2), hide(0, 'c1-group-hint', .2), hide(0, 'c1-form', .4),
    ...[['black', 1], ['dropping', 2], ['password', 3]].map(([word, row]) => [hide(word, `c1-row-line-${row}`, .1), show(word, `c1-row-words-${row}`, .25)])),
  'it-team': scene(.8,
    hide(0, 'c1-problem-hint', .2), show(0, 'c1-group-hint', .3, .7),
    pop('laptops', 'c1-team-0', .35), pop('phones', 'c1-team-1', .35), pop('software', 'c1-team-2', .35)),
};
