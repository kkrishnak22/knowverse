// The small buttons in the bar over the cuboid picture that make the space round the box
// playable: zoom in and out (also Ctrl + mouse wheel, or pinching a touchpad), "Move" (dragging
// then slides the box round the space instead of turning it), and "Centre" (back to the middle
// at the usual size). A plain mouse wheel still scrolls the page, so reading is never hijacked.
// On a phone the bar is far below the box, so a small "bigger / smaller" pair also sits in the
// box's own corner (`cornerZoom`), shown only there.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { switchLook, setSetting, setHoverText } from '../../shared/browser-words.js';
import { whenPointed, sizeOf } from '../../shared/screen-words.js';
import { keepBetween } from '../../shared/motion/map-camera.js';
import { PICTURE_WIDTH, PICTURE_HEIGHT } from './box-drawing.js';

const ZOOM_STEP = 1.2;
const LEAST_ZOOM = 0.5;
const MOST_ZOOM = 2.6;
const WHEEL_ZOOM_SPEED = 0.002;

/** Make the controls for this picture. `redraw()` draws the box again. */
export function makeTheStageControls({ t, picture, box, redraw }) {
  let isMoving = false;
  box.zoom = 1;
  box.shift = { x: 0, y: 0 };

  const zoomBy = (times) => { box.zoom = keepBetween(box.zoom * times, LEAST_ZOOM, MOST_ZOOM); redraw(); };
  const centre = () => { box.zoom = 1; box.shift = { x: 0, y: 0 }; redraw(); };

  function moveMode(yes) {
    isMoving = yes;
    switchLook(moveButton, 'is-on', isMoving);
    switchLook(picture, 'is-moving', isMoving);
    setSetting(moveButton, 'aria-pressed', String(isMoving));
  }

  const button = (icon, label, doThis) => {
    const piece = make('button', { type: 'button', class: 'kvc-stage-button is-round', 'aria-label': label, onclick: doThis }, makeIcon(icon));
    setHoverText(piece, label);
    return piece;
  };
  const moveButton = button('grip', t('stageMove'), () => moveMode(!isMoving));
  // bigger and smaller twice over: in the bar under the box, and in the box's corner on a phone
  const zoomButtons = {
    bigger: [button('plus', t('stageZoomIn'), () => zoomBy(ZOOM_STEP)), button('plus', t('stageZoomIn'), () => zoomBy(ZOOM_STEP))],
    smaller: [button('minus', t('stageZoomOut'), () => zoomBy(1 / ZOOM_STEP)), button('minus', t('stageZoomOut'), () => zoomBy(1 / ZOOM_STEP))],
  };
  const cornerZoom = make('div', { class: 'kvc-corner-zoom', role: 'group', 'aria-label': t('stageLabel') }, zoomButtons.bigger[1], zoomButtons.smaller[1]);
  setSetting(moveButton, 'aria-pressed', 'false');
  const controls = make('div', { class: 'kvc-tool-group kvc-stage-controls', role: 'group', 'aria-label': t('stageLabel') },
    zoomButtons.bigger[0],
    zoomButtons.smaller[0],
    button('fit', t('stageCentre'), centre),
    moveButton);

  /** Slide the box by this many screen pixels (used while "Move" is on). */
  function slideBy(sideways, upDown) {
    const pictureUnitsPerPixel = PICTURE_WIDTH / (sizeOf(picture).width || PICTURE_WIDTH);
    const limit = { x: PICTURE_WIDTH / 2, y: PICTURE_HEIGHT / 2 };
    box.shift = {
      x: keepBetween(box.shift.x + sideways * pictureUnitsPerPixel, -limit.x, limit.x),
      y: keepBetween(box.shift.y + upDown * pictureUnitsPerPixel, -limit.y, limit.y),
    };
    redraw();
  }

  const stopWatchingTheWheel = whenPointed(picture, {
    wheel: (turn) => {
      if (!turn.withControl) return; // a plain wheel scrolls the page
      turn.stopTheUsualAction();
      zoomBy(Math.exp(-turn.amount * WHEEL_ZOOM_SPEED * (turn.inLines ? 30 : 1)));
    },
  });

  return { controls, cornerZoom, zoomButtons, isMoving: () => isMoving, slideBy, stop: stopWatchingTheWheel };
}
