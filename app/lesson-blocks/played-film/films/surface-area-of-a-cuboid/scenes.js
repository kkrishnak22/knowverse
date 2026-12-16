// What happens in each beat of "Surface area of a cuboid", and when (pieces in world.js). A cue is
// [when, piece, change, seconds, ease]; `when` is a spoken English word, "word+0.3" a bit after it.
//   1 the box pops in; on "top", "front" and "left" each twin pair lights up with what it adds
//   2 the tags leave; on "cut" the box fades, on "flat" the net opens in its place
//   3 the net slides left and the formula is written beside it, ending on 62 cm²

import { pop, show, hide, go, cut, scene } from '../../film-cue-makers.js';
import { MIDDLE, NET_ON_THE_LEFT } from './world.js';

const TAGS = ['tag-top', 'tag-front', 'tag-side'];
const PAIRS = ['pair-top', 'pair-front', 'pair-side'];

const SIX_FACES = [
  cut(0, MIDDLE.x, MIDDLE.y, 1),
  pop('cuboid', 'box', .6),
  show('top', 'pair-top', .35), pop('top+0.2', 'tag-top', .45),
  show('front', 'pair-front', .35), pop('front+0.2', 'tag-front', .45),
  show('left', 'pair-side', .35), pop('left+0.2', 'tag-side', .45),
];

const THE_NET = [
  ...TAGS.map((id) => hide(0, id, .3)),
  ...PAIRS.map((id) => hide('cut', id, .3)),
  hide('flat-0.3', 'box', .4),
  pop('flat', 'net', .6),
  ['surface', 'net', { s: 1.05 }, .2, 'out'], ['surface+0.2', 'net', { s: 1 }, .4, 'out'],
];

const THE_FORMULA = [
  go(0, 'net', NET_ON_THE_LEFT.x, NET_ON_THE_LEFT.y, .8),
  pop('total', 'formula', .5),
  pop('five', 'formula-numbers', .5),
  pop('makes', 'formula-answer', .6, 1),
];

export const SCENES = [scene(.4, SIX_FACES), scene(.4, THE_NET), scene(1.2, THE_FORMULA)];
