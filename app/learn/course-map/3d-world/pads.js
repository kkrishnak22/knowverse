// The level pads of the 3D journey world: a round stone pad for every level, with its number
// painted on top, a rim in its chapter's colour, and a ring that shows how far the student got
// (done, next, skipped, ahead). The chosen pad rises a little, with a halo and a soft glow
// around it. A pad's height moves smoothly toward its goal each frame (padsStillMoving).

import * as THREE from '../../../../outside-libraries/three.js';
import { shareOfTheWayThisFrame } from '../../../shared/motion/map-camera.js';
import { LEVEL_COLOURS, PAD_RADIUS as RADIUS, VIEW, chapterColours, dimChapterColours } from './look.js';
import { numberTexture, softShadowTexture } from './surface-pictures.js';
import { roundedCylinder } from './rounded-shapes.js';

const RAISED = 0.2; // metres, the chosen pad
const NEXT_RAISED = 0.1; // the level to play next stands a little higher

/** The shapes every pad shares. */
function padShapes(kit) {
  const keep = kit.keepShape;
  return {
    base: keep(roundedCylinder(RADIUS, RADIUS + 0.16, 0.4, 0.1, 56).translate(0, -0.18, 0)),
    top: keep(roundedCylinder(RADIUS - 0.14, RADIUS - 0.14, 0.06, 0.02, 56).translate(0, -0.02, 0)),
    ring: keep(new THREE.RingGeometry(RADIUS - 0.72, RADIUS - 0.3, 56).rotateX(-Math.PI / 2)),
    number: keep(new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2)),
    rim: keep(new THREE.TorusGeometry(RADIUS - 0.18, 0.085, 8, 56).rotateX(Math.PI / 2)),
    halo: keep(new THREE.RingGeometry(RADIUS + 0.25, RADIUS + 0.6, 56).rotateX(-Math.PI / 2)),
    glow: keep(new THREE.PlaneGeometry(RADIUS * 5.2, RADIUS * 5.2).rotateX(-Math.PI / 2)),
  };
}

/** One pad, as a group, with the materials that change as the student goes. */
function buildAPad(kit, pad, shapes, glowPicture) {
  const { put, materials } = kit;
  const group = new THREE.Group();
  group.position.set(pad.x, 0, pad.z);
  const base = put(shapes.base, materials.padSide, 0, 0.18, 0, group);
  const rim = put(shapes.rim, chapterColours(materials)[pad.chapter % 3], 0, 0.405, 0, group);
  rim.castShadow = false;
  const number = new THREE.Mesh(shapes.number, new THREE.MeshStandardMaterial({ map: kit.keepTexture(numberTexture(pad.index + 1)), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  number.position.y = 0.432;
  number.rotation.y = VIEW.turn; // upright as the camera sees it
  group.add(number);
  put(shapes.top, materials.stoneTop, 0, 0.38, 0, group);
  const ringPaint = new THREE.MeshStandardMaterial({ color: LEVEL_COLOURS.ahead, roughness: 0.4, emissive: LEVEL_COLOURS.ahead, emissiveIntensity: 0 });
  put(shapes.ring, ringPaint, 0, 0.425, 0, group).castShadow = false;
  const haloPaint = new THREE.MeshBasicMaterial({ color: LEVEL_COLOURS.next, transparent: true, opacity: 0, depthWrite: false });
  const halo = new THREE.Mesh(shapes.halo, haloPaint);
  halo.position.y = 0.07;
  // A soft pool of light around the chosen pad (added on, so it reads as a glow on the sand).
  const glowPaint = new THREE.MeshBasicMaterial({ map: glowPicture, color: LEVEL_COLOURS.next, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Mesh(shapes.glow, glowPaint);
  glow.position.y = 0.06;
  group.add(halo, glow);
  base.userData.level = pad.id;
  kit.scene.add(group);
  return { group, base, rim, ringPaint, haloPaint, glowPaint, chapter: pad.chapter % 3, restingHeight: 0, height: 0, goal: 0, chosen: false };
}

/** Build every pad. Gives back { pads: Map(level → pad), touchable: the shapes a click can land on }. */
export function buildThePads(kit) {
  const shapes = padShapes(kit);
  const glowPicture = kit.keepTexture(softShadowTexture('255,255,255'));
  const pads = new Map(kit.layout.pads.map((pad) => [pad.id, buildAPad(kit, pad, shapes, glowPicture)]));
  return { pads, touchable: [...pads.values()].map((pad) => pad.base) };
}

/** Colour every pad's ring and rim by how far the student got: { level: 'done' | 'next' | 'skipped' | 'ahead' }. */
export function colourThePads(pads, states, materials) {
  for (const [level, pad] of pads) {
    const state = states[level] || 'ahead';
    pad.ringPaint.color.set(LEVEL_COLOURS[state]);
    pad.ringPaint.emissive.set(LEVEL_COLOURS[state]);
    pad.ringPaint.emissiveIntensity = state === 'ahead' ? 0 : state === 'next' ? 0.85 : 0.55;
    pad.restingHeight = state === 'next' ? NEXT_RAISED : 0;
    pad.goal = pad.chosen ? RAISED : pad.restingHeight;
    pad.rim.material = (state === 'ahead' || state === 'skipped' ? dimChapterColours(materials) : chapterColours(materials))[pad.chapter];
  }
}

/** Choose one pad: it rises, with a halo and a glow in its ring's colour. */
export function chooseThePad(pads, chosenLevel) {
  const notReached = new THREE.Color(LEVEL_COLOURS.ahead).getHex();
  for (const [level, pad] of pads) {
    const chosen = level === chosenLevel;
    pad.chosen = chosen;
    pad.goal = chosen ? RAISED : pad.restingHeight;
    pad.haloPaint.opacity = chosen ? 0.7 : 0;
    pad.glowPaint.opacity = chosen ? 0.45 : 0;
    pad.ringPaint.emissiveIntensity = chosen ? 0.9 : pad.ringPaint.color.getHex() === notReached ? 0 : 0.55;
    if (chosen) {
      pad.haloPaint.color.copy(pad.ringPaint.color);
      pad.glowPaint.color.copy(pad.ringPaint.color);
    }
  }
}

/** Move every pad's height toward its goal for this frame. Gives back true while any is still moving. */
export function padsStillMoving(pads, timePassed) {
  let moving = false;
  for (const pad of pads.values()) {
    if (Math.abs(pad.height - pad.goal) <= 0.002) continue;
    pad.height += (pad.goal - pad.height) * shareOfTheWayThisFrame(timePassed, 90);
    pad.group.position.y = pad.height;
    moving = true;
  }
  return moving;
}
