// What happens in each beat of "What is an instance", and when. A cue is [when, piece, change, seconds,
// ease] (see film-cue-makers.js and film-timeline.js): `when` is a spoken English word, "word+0.3" a
// bit after it, or a number of seconds. The pictures: part 1 is the real thing, an office, a browser, a
// broken laptop, the IT help desk and ServiceNow's data centre (scenes-part-1.js); part 2, Priya's game,
// her group's own world and the game company's computers (scenes-part-2.js); parts 3 and 4, Priya's and
// Ravi's worlds side by side (scenes-parts-3-and-4.js); part 5, Priya's invite link and Acme's own address
// (scenes-part-5.js). Parts 6 on are not drawn yet.

import { cut, scene } from '../../film-cue-makers.js';
import { PART_1 } from './scenes-part-1.js';
import { PART_2 } from './scenes-part-2.js';
import { PART_3, PART_4 } from './scenes-parts-3-and-4.js';
import { PART_5 } from './scenes-part-5.js';
import { BOTH_WORLDS } from './world-two-worlds.js';

const NOT_DRAWN_YET = scene(.9, cut(0, BOTH_WORLDS.x, 250, .68));

export const SCENES = [PART_1, PART_2, PART_3, PART_4, PART_5, ...Array.from({ length: 6 }, () => NOT_DRAWN_YET)];
