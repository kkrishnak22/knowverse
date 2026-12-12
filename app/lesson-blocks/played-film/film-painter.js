// Paints a film's pieces onto its stage at a moment T, and points the camera.
// Each piece is an element with an id; where it rests is written on it as data-x, data-y, data-s
// (size), data-r (turn) and data-o (how solid). The camera ('cam') looks at (x, y) from zoom z, can
// shake, and blurs the picture when it moves fast, like a real camera does.

import { findOnPage, findAllOnPage, detailOf, settingOf, setSetting, setText, textOf, hasPiecesInside } from '../../shared/browser-words.js';
import { setSeeThrough, moveTurnAndSize, isADrawingPiece, keepOutOfSight, showThisMuchOfTheLine } from '../../shared/screen-words.js';
import { whereEverythingIsAt } from './film-moves.js';

const CAMERA_AT_REST = { x: 480, y: 270, z: 1, shake: 0 };
const roundToHundredths = (value) => Math.round(value * 100) / 100;

export function makeThePainter(stage, cues) {
  const pieces = new Map();
  const restingStates = new Map([['cam', CAMERA_AT_REST]]);
  const lastPainted = new Map();
  const world = findOnPage('[data-film="world"]', stage);
  const farLayer = findOnPage('[data-film="far"]', stage);
  const blur = findOnPage('[data-film="blur"]', stage);
  const blurFilter = `url(#${settingOf(findOnPage('[data-film="blur-filter"]', stage), 'id')})`;

  const pieceCalled = (name) => {
    if (!pieces.has(name)) pieces.set(name, findOnPage(`#${name}`, stage));
    return pieces.get(name);
  };

  function restingStateOf(name) {
    if (restingStates.has(name)) return restingStates.get(name);
    const piece = pieceCalled(name);
    const read = (detail, otherwise) => (piece && detailOf(piece, detail) !== '' ? Number(detailOf(piece, detail)) : otherwise);
    const state = { x: read('x', 0), y: read('y', 0), s: read('s', 1), r: read('r', 0), o: read('o', 1) };
    if (piece && !hasPiecesInside(piece)) state.text = textOf(piece);
    if (piece && settingOf(piece, 'fill')) state.fill = settingOf(piece, 'fill');
    if (piece && settingOf(piece, 'stroke-dashoffset') !== null) state.dash = 1 - Number(settingOf(piece, 'stroke-dashoffset'));
    restingStates.set(name, state);
    return state;
  }

  // Pieces that ever move get a transform; every piece with a resting place or a cue gets painted.
  const placedPieces = findAllOnPage('[data-x],[data-y],[data-s],[data-r],[data-o]', stage).map((piece) => piece.id).filter(Boolean);
  const changesThatMove = (change) => 'x' in change || 'y' in change || 's' in change || 'r' in change;
  const moving = new Set([
    ...cues.filter((cue) => changesThatMove(cue.change)).map((cue) => cue.piece),
    ...findAllOnPage('[data-x],[data-y],[data-s],[data-r]', stage).map((piece) => piece.id),
  ]);
  const everyPiece = [...new Set([...cues.map((cue) => cue.piece), ...placedPieces])].filter((name) => name && name !== 'cam');

  function paint(name, state) {
    const piece = pieceCalled(name);
    if (!piece) return;
    const place = moving.has(name) ? [state.x, state.y, state.r, state.s].map(roundToHundredths).join(' ') : '';
    const look = [place, roundToHundredths(state.o), state.text, state.fill, state.dash].join('|');
    if (lastPainted.get(name) === look) return;
    lastPainted.set(name, look);
    if (moving.has(name) && isADrawingPiece(piece)) {
      setSetting(piece, 'transform', `translate(${roundToHundredths(state.x)} ${roundToHundredths(state.y)}) rotate(${roundToHundredths(state.r)}) scale(${roundToHundredths(state.s)})`);
    } else if (moving.has(name)) moveTurnAndSize(piece, state.x, state.y, state.r, state.s);
    setSeeThrough(piece, state.o);
    keepOutOfSight(piece, state.o < 0.01);
    if (state.text !== undefined) setText(piece, state.text);
    if (state.fill) setSetting(piece, 'fill', state.fill);
    if (state.dash !== undefined) showThisMuchOfTheLine(piece, state.dash);
  }

  function pointTheCamera(T, states) {
    const camera = states.get('cam') || CAMERA_AT_REST;
    const aMomentAgo = whereEverythingIsAt(T - 0.03, cues, restingStateOf, 'cam').get('cam') || CAMERA_AT_REST;
    const shakeX = camera.shake ? camera.shake * Math.sin(T * 61) : 0;
    const shakeY = camera.shake ? camera.shake * Math.cos(T * 47) : 0;
    const left = roundToHundredths(480 - camera.x * camera.z + shakeX);
    const top = roundToHundredths(270 - camera.y * camera.z + shakeY);
    setSetting(world, 'transform', `translate(${left} ${top}) scale(${Math.round(camera.z * 1000) / 1000})`);
    // Blur only when the middle of the picture slides fast, or the zoom changes fast.
    const slideX = (Math.abs(camera.x - aMomentAgo.x) * camera.z) / 0.03;
    const slideY = (Math.abs(camera.y - aMomentAgo.y) * camera.z) / 0.03;
    const zooming = Math.max(0, Math.abs(Math.log(camera.z / aMomentAgo.z)) / 0.03 - 1.5) * 2.5;
    const blurX = Math.min(18, Math.max(0, slideX - 500) / 220 + zooming);
    const blurY = Math.min(12, Math.max(0, slideY - 500) / 220 + zooming);
    setSetting(blur, 'stdDeviation', `${roundToHundredths(blurX)} ${roundToHundredths(blurY)}`);
    setSetting(world, 'filter', blurX + blurY > 0.4 ? blurFilter : '');
    setSetting(farLayer, 'transform', `translate(${roundToHundredths(-((camera.x * 0.06) % 960) - 480)} ${roundToHundredths(-camera.y * 0.02)})`);
  }

  /** Paint everything as it is at film time T (seconds). */
  function paintTheMoment(T) {
    const states = whereEverythingIsAt(T, cues, restingStateOf);
    for (const name of everyPiece) paint(name, states.get(name) || restingStateOf(name));
    pointTheCamera(T, states);
  }
  /** Where `name` is at time T, without painting (a look-closer moment uses it to come back exactly). */
  paintTheMoment.stateAt = (T, name) => whereEverythingIsAt(T, cues, restingStateOf, name).get(name) || { ...restingStateOf(name) };
  return paintTheMoment;
}
