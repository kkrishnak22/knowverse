// The line under the cuboid picture that names the face the pointer is on and works out its area:
// "Top face HGCD: l × b = 5 × 3 = 15 cm²". It lets a student check any face at any time, in any
// step, without leaving what they are doing. With no face under the pointer it says how to use
// the picture.

import { make, showInside } from '../../shared/page-pieces.js';
import { findAround, detailOf, whenThisHappens, switchLook } from '../../shared/browser-words.js';
import { FACES, sidesOf } from './box-shape.js';

/** Make the readout for this picture. Gives back the line, `sayIt()` to refresh it, and `stop()`. */
export function makeTheFaceReadout({ t, picture, box, dotted = (words) => words }) {
  const line = make('p', { class: 'kvc-readout', 'aria-live': 'polite' });
  let pointedFace = '';

  function wordsForTheFace(id) {
    const face = FACES.find((one) => one.id === id);
    const { letters, numbers } = sidesOf(face, box.size);
    const [wide, tall] = numbers.map((value) => Math.round(value));
    return t('readout', t('faceNames')[id], face.name, letters, wide, tall, wide * tall, box.showSquares);
  }

  function sayIt() {
    showInside(line, dotted(pointedFace ? wordsForTheFace(pointedFace) : t('readoutIdle')));
    switchLook(line, 'is-pointing', Boolean(pointedFace));
  }

  function whenThePointerMoves(pointer) {
    const face = findAround(pointer.target, '[data-face]');
    const id = face ? detailOf(face, 'face') : '';
    if (id === pointedFace) return;
    pointedFace = id;
    sayIt();
  }

  const stops = [
    whenThisHappens('pointerover', whenThePointerMoves, { on: picture }),
    whenThisHappens('pointerleave', () => { pointedFace = ''; sayIt(); }, { on: picture }),
  ];
  sayIt();
  return { line, sayIt, stop: () => stops.forEach((stop) => stop()) };
}
