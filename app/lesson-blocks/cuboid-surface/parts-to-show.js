// What the counting task shows when a dotted word (face, corner, edge) is pressed: which part to
// pull out next (one the student can see first, then the ones at the back, never the same one
// twice in a row), or all of that kind, and the words that say what it is. Also the choice
// between the two, "One at a time | All together".

import { make } from '../../shared/page-pieces.js';
import { FACES, EDGES, CORNER_LETTERS } from './box-shape.js';
import { facesTurnedAway } from './box-camera.js';
import { partsInSight } from './which-way-to-turn.js';

/** The task to go on to after `name`: the next unfinished one in order, round to the start only after the last. */
export function nextTaskAfter(names, done, name) {
  const place = names.indexOf(name);
  return [...names.slice(place + 1), ...names.slice(0, place)].find((one) => !done.has(one));
}

export const EVERY_ONE = { faces: FACES.map((face) => face.id), corners: CORNER_LETTERS, edges: EDGES.map((edge) => edge.name) };
export const PIECE_NAME = { faces: 'face', corners: 'corner', edges: 'edge' };

/** The next part of this kind to pull out. `shownLately` is a Set this remembers the shown ones in. */
export function nextPartToShow(box, which, shownLately) {
  const inSight = partsInSight(facesTurnedAway(box))[which];
  const inOrder = [...inSight, ...EVERY_ONE[which].filter((name) => !inSight.includes(name))];
  let next = inOrder.find((name) => !shownLately.has(name));
  if (!next) {
    const last = [...shownLately].pop();
    shownLately.clear();
    next = inOrder.find((name) => name !== last);
  }
  shownLately.add(next);
  return next;
}

/** The pieces ('face:top' …) and the callout words for one part, or (with no name) every part of this kind. */
export function whatToPullOut(t, which, name) {
  if (!name) return { pieces: EVERY_ONE[which].map((one) => `${PIECE_NAME[which]}:${one}`), words: t('partsAll')[which] };
  const face = which === 'faces' && FACES.find((one) => one.id === name);
  const title = face ? `${t('faceNames')[name]} · ${face.name}` : t('partTitle')[which](name);
  return { pieces: [`${PIECE_NAME[which]}:${name}`], words: { title, says: t('partMeaning')[which] } };
}

/** "Dotted words show: One at a time | All together". */
export function makeTheLightUpChoice(t, chosen, choose) {
  return make('div', { class: 'kvc-light-up', role: 'group', 'aria-label': t('lightUpLabel') },
    make('span', {}, t('lightUpLabel')),
    ['one', 'all'].map((choice) => make('button', {
      type: 'button', class: `kvc-pick-one ${chosen === choice ? 'is-chosen' : ''}`, 'aria-pressed': String(chosen === choice),
      onclick: () => choose(choice),
    }, t('lightUpChoices')[choice])));
}
