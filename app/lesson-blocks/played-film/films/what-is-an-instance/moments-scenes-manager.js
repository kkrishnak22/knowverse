// The pictures of the manager's look-closer moment (moments-english.js says what it says), on the My
// Approvals page of app-pages-request.js: Asha's laptop request waits with Approve and Reject; a
// pointer taps Approve on the word, the row turns green and a line says where it goes next; then a
// phone shows the same idea from daily life, a food order waiting for the restaurant to accept it.

import { pop, show, hide, go, cam, scene } from '../../film-cue-makers.js';
import { press } from './scenes-office-life.js';
import { closeOnTheScreenOf, hideTheOfficeHints } from './moments-scenes-kit.js';

const AS_IT_WAS = [   // the request as it first reached the manager
  [0, 'c7-approved', { o: 0 }, 0, 'linear'], [0, 'c7-request', { o: 1 }, 0, 'linear'],
  [0, 'c7-pointer', { x: 120, y: 80, o: 0 }, 0, 'linear'], [0, 'c7-food-accepted', { o: 0 }, 0, 'linear'], [0, 'c7-food-waiting', { o: 1 }, 0, 'linear'],
];

export const MANAGER_SCENES = {
  manager: scene(.8,
    hideTheOfficeHints(), AS_IT_WAS, cam(0, ...closeOnTheScreenOf('c7'), 1.0, 'inout'),
    show('laptop-0.2', 'c7-choice', .3),
    show('Approve-0.7', 'c7-pointer', .15), go('Approve-0.65', 'c7-pointer', 120, 40, .55, 'inout'),
    press('Approve', 'c7-arms', 2), ['Approve', 'c7-pointer', { s: .8 }, .07, 'out'], ['Approve+0.08', 'c7-pointer', { s: 1 }, .15, 'out'],
    hide('Approve+0.1', 'c7-choice', .1), hide('Approve+0.1', 'c7-request', .1), show('Approve+0.1', 'c7-approved', .15), hide('Approve+0.4', 'c7-pointer', .2),
    show('moves', 'c7-next', .3), go('moves', 'c7-next', 4, 0, .5, 'out'),
    show('like#2-0.2', 'c7-food', .35),
    hide('accepts', 'c7-food-waiting', .1), pop('accepts', 'c7-food-accepted', .4)),
};
