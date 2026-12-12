// The pictures of the change manager's look-closer moment (moments-english.js says what it says), on
// the Change Schedule of app-pages-changes.js: the laptop updates pop onto Thursday night on "laptops",
// the "Shared with everyone" tag appears on "shared", and the heads-up card opens on "surprise". Her
// pointing arm is lowered out of the picture first, so it doesn't cover the calendar.

import { pop, hide, cam, scene } from '../../film-cue-makers.js';
import { closeOnTheScreenOf, hideTheOfficeHints } from './moments-scenes-kit.js';

export const CHANGES_SCENES = {
  changes: scene(.8,
    hideTheOfficeHints(), hide(.3, 'c4-arms', .4), cam(0, ...closeOnTheScreenOf('c4'), 1.0, 'inout'),
    pop('laptops', 'c4-laptop-bar', .4), pop('shared', 'c4-shared', .4), pop('surprise-0.2', 'c4-heads-up', .4)),
};
