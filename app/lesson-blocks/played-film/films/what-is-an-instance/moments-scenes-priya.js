// The pictures of Priya's look-closer moment (moments-english.js says what it says), on her My To-dos
// page (office-kit.js, priyas-to-dos.js): her to-dos come in one by one as the voice says "list", and
// the first one, the training due today, gets ticked off on "work".

import { pop, show, cam, scene, stagger } from '../../film-cue-makers.js';
import { closeOnTheScreenOf, hideTheOfficeHints } from './moments-scenes-kit.js';

const TO_DOS = [0, 1, 2, 3].map((i) => `p-todo-${i}`);

export const PRIYA_SCENES = {
  priya: scene(.8,
    hideTheOfficeHints(), cam(0, ...closeOnTheScreenOf('p'), 1.0, 'inout'),
    stagger('list', TO_DOS, .35, (at, todo) => [show(at, todo, .3)]),
    pop('work', 'p-todo-done', .4)),
};
