// The pointing hand over the cuboid picture: it shows the student their next move, a finger
// tapping the face, edge or corner to tap next, or a finger sliding the way to drag when the box needs
// turning. It plays twice when the next move changes and then fades out, so it never nags; the
// "Need a hint?" button plays it again.

import { make } from '../../shared/page-pieces.js';
import { setText, setLookSetting, playTheLookAgain, removeLook, switchLook } from '../../shared/browser-words.js';
import { PICTURE_WIDTH, PICTURE_HEIGHT } from './box-drawing.js';

const WAYS = ['right', 'left', 'up', 'down'];
const average = (places, key) => places.reduce((sum, place) => sum + place[key], 0) / places.length;

/**
 * Where a piece like 'face:top', 'edge:CD' or 'corner:A' sits in the picture just drawn.
 * Gives back nothing if the piece is not in the picture.
 */
export function spotOfAPiece(drawn, piece) {
  const [kind, name] = piece.split(':');
  if (kind === 'face') {
    const face = drawn?.faces.find((one) => one.id === name);
    return face && { x: average(face.places, 'x'), y: average(face.places, 'y') };
  }
  if (kind === 'edge') {
    const pulledOut = drawn?.edges?.find((edge) => edge.name === name)?.places;
    const ends = pulledOut || name.split('').map((letter) => drawn?.placeOf?.[letter]);
    return ends.every(Boolean) ? { x: average(ends, 'x'), y: average(ends, 'y') } : undefined;
  }
  return drawn?.placeOf?.[name];
}

/** The middle of the picture, where the finger slides to show "drag to turn". */
export const middleOfThePicture = () => ({ x: PICTURE_WIDTH / 2, y: PICTURE_HEIGHT / 2 });

/** Make the hand. Gives back the hand (to put over the picture) and what it can do. */
export function makeTheHandPointer({ t }) {
  const label = make('span', { class: 'kvc-hand-label' });
  const hand = make('div', { class: 'kvc-hand', 'aria-hidden': 'true' },
    make('span', { class: 'kvc-hand-ring' }),
    make('span', { class: 'kvc-hand-tip' }),
    label);
  let lastMove = '';

  function placeTheHand(move) {
    setLookSetting(hand, '--across', `${(move.spot.x / PICTURE_WIDTH) * 100}%`);
    setLookSetting(hand, '--down', `${(move.spot.y / PICTURE_HEIGHT) * 100}%`);
    switchLook(hand, 'is-dragging', move.kind === 'drag');
    for (const way of WAYS) switchLook(hand, `goes-${way}`, move.way === way);
    const dragWords = move.way ? t('handSays').drag(t('dragWays')[move.way]) : t('handSays').turn;
    setText(label, { drag: dragWords, point: '' }[move.kind] ?? t('handSays').tap); // the lesson's voice points without a label
  }

  /** Show the next move: { kind: 'tap' | 'drag', piece, spot }, or nothing when there is none. */
  function showTheNextMove(move) {
    const key = move ? `${move.kind}:${move.piece || move.way || ''}` : '';
    if (!move) {
      lastMove = '';
      return removeLook(hand, 'is-playing');
    }
    placeTheHand(move);
    if (key === lastMove) return;
    lastMove = key;
    playTheLookAgain(hand, 'is-playing');
  }

  return {
    hand,
    showTheNextMove,
    playAgain: () => lastMove && playTheLookAgain(hand, 'is-playing'),
    hideWhileTurning: () => removeLook(hand, 'is-playing'),
  };
}
