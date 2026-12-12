// The pictures of the HR person's look-closer moment (moments-english.js says what it says), on the HR
// case of app-pages-hr.js: the conversation with the employee comes in message by message as the voice
// talks about questions; the case number is marked on "case"; Priya's ticket appears below on "ticket",
// the same kind of thing with a number, a person and a state.

import { pop, show, hide, cam, scene, stagger } from '../../film-cue-makers.js';
import { closeOnTheScreenOf, hideTheOfficeHints } from './moments-scenes-kit.js';

const MESSAGES = [0, 1, 2, 3].map((i) => `c2-bubble-${i}`);

export const HR_SCENES = {
  hr: scene(.8,
    hideTheOfficeHints(), MESSAGES.map((message) => [0, message, { o: 0 }, 0, 'linear']), cam(0, ...closeOnTheScreenOf('c2'), 1.0, 'inout'),
    stagger('questions-0.2', MESSAGES, .45, (at, message) => [pop(at, message, .35)]),
    show('case', 'c2-number-hint', .25), show('case+0.5', 'c2-number-hint', .3, .45),
    pop('ticket-0.1', 'c2-ticket-card', .4), hide('ticket+0.8', 'c2-number-hint', .4)),
};
