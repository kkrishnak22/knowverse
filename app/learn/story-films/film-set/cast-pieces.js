// The cast of the "Instructions" film (../play-a-film.js), built from simple shapes with joints to act:
//
//   buildTheFilmRover(ownPaints)      → the buddy rover, facing +x: rig { tilt, body, head, eyes, wheels,
//                                       beacon, beaconLight, beaconMat, eyeMat, slot, slotMat, slotLights }
//   buildTheFilmAstronaut(ownPaints)  → a chibi astronaut, facing +z: rig { hips, torso, head, legs, arms, eyes }
//   glowingCard(words, ownPaints)     → an instruction card made of light (its face reads `words`)
//   poseForWalking(rig, stride, amount) / standStill(rig) → the astronaut's poses
//
// Paints are the film's own (kept in `ownPaints` and freed when it ends). Sizes are in plot units
// (1 ≈ 1.7 m): the rover is about 2 tall to the tip of its antenna, the astronaut 1.5.

import * as THREE from '../../../../outside-libraries/three.js';
import { newDrawingArea, penFor } from '../../../shared/screen-words.js';
import { roundedBox } from '../../course-map/3d-world/rounded-shapes.js';
import { makeAFilmBuilder } from './builder.js';

const INSTRUCTION_BLUE = '#69d2ff'; // the colour of instructions
const onItsSide = [Math.PI / 2, 0, 0]; // a cylinder lying along z (a wheel)
const facingForward = [0, 0, Math.PI / 2]; // a cylinder lying along x (a lamp, an eye)

// ---------- the rover ----------

/** The chassis: a soft white shell, an orange stripe, a solar deck with cells, vents, bolts, headlights and a dish. */
function roverChassis(build, body, paints) {
  build.shape(body, roundedBox(1.3, 0.44, 0.92, 0.15, 3), paints.white, 0, 0.58, 0);
  build.shape(body, roundedBox(1.33, 0.09, 0.95, 0.04, 2), paints.orange, 0, 0.64, 0);
  build.shape(body, roundedBox(0.76, 0.05, 0.74, 0.03, 1), paints.panel, -0.2, 0.82, 0);
  for (let line = -1; line <= 1; line++) build.shape(body, new THREE.BoxGeometry(0.74, 0.006, 0.012), paints.metal, -0.2, 0.848, line * 0.24);
  for (const side of [-1, 1]) build.shape(body, new THREE.BoxGeometry(0.012, 0.006, 0.72), paints.metal, -0.2 + side * 0.19, 0.848, 0);
  for (const z of [-0.47, 0.47]) {
    for (let vent = 0; vent < 3; vent++) build.shape(body, roundedBox(0.16, 0.03, 0.01, 0.01, 1), paints.dark, 0.3, 0.5 - vent * 0.06, z);
    for (const x of [-0.55, 0.55]) build.shape(body, new THREE.SphereGeometry(0.018, 6, 4), paints.metal, x, 0.72, z);
  }
  build.shape(body, roundedBox(0.08, 0.1, 0.9, 0.03, 1), paints.dark, 0.66, 0.44, 0); // the bumper, at the front (+x)
  for (const z of [-0.3, 0.3]) build.shape(body, new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14), paints.lamp, 0.67, 0.6, z, { turned: facingForward });
  build.shape(body, new THREE.CylinderGeometry(0.15, 0.04, 0.06, 18), paints.white, -0.45, 0.95, -0.25, { turned: [0.4, 0, 0.3] });
}

/** The card slot at the back (-x): a dark mouth, and three lights that fill as cards go in. */
function roverCardSlot(build, body, paints) {
  build.shape(body, roundedBox(0.06, 0.26, 0.5, 0.03, 1), paints.dark, -0.66, 0.6, 0);
  const slotMat = build.keep(new THREE.MeshStandardMaterial({ color: '#0b1a2e', emissive: INSTRUCTION_BLUE, emissiveIntensity: 0.1, roughness: 0.4 }));
  const slot = build.shape(body, new THREE.BoxGeometry(0.02, 0.04, 0.36), slotMat, -0.695, 0.66, 0);
  const slotLights = [-0.12, 0, 0.12].map((z) => build.shape(body, new THREE.SphereGeometry(0.025, 8, 6), build.keep(new THREE.MeshStandardMaterial({ color: '#16304a', emissive: INSTRUCTION_BLUE, emissiveIntensity: 0, roughness: 0.3 })), -0.695, 0.53, z));
  return { slot, slotMat, slotLights };
}

/** Rocker legs and six wheels with treads, hubs and orange caps. */
function roverWheels(build, body, paints) {
  const wheels = [];
  for (const z of [-0.56, 0.56]) {
    build.shape(body, new THREE.BoxGeometry(1.0, 0.06, 0.05), paints.dark, 0, 0.36, z);
    for (const x of [-0.46, 0, 0.46]) {
      build.shape(body, new THREE.BoxGeometry(0.05, 0.16, 0.05), paints.dark, x, 0.3, z);
      const wheel = build.group(body, x, 0.21, z);
      build.shape(wheel, new THREE.CylinderGeometry(0.21, 0.21, 0.17, 16), paints.tyre, 0, 0, 0, { turned: onItsSide });
      build.shape(wheel, new THREE.CylinderGeometry(0.12, 0.12, 0.18, 14), paints.metal, 0, 0, 0, { turned: onItsSide });
      build.shape(wheel, new THREE.CylinderGeometry(0.055, 0.055, 0.19, 12), paints.orange, 0, 0, 0, { turned: onItsSide });
      for (let tread = 0; tread < 3; tread++) build.shape(wheel, new THREE.BoxGeometry(0.2, 0.025, 0.185), paints.dark, 0, 0, 0, { turned: [0, 0, (tread * Math.PI) / 3] });
      wheels.push(wheel);
    }
  }
  return wheels;
}

/** The neck and the head: a wide white head, a glossy visor, two big eyes (squash one to close it), the antenna and its beacon. */
function roverHead(build, body, paints) {
  build.shape(body, new THREE.CylinderGeometry(0.045, 0.06, 0.55, 12), paints.metal, 0.36, 1.06, 0);
  build.shape(body, new THREE.CylinderGeometry(0.09, 0.09, 0.06, 14), paints.dark, 0.36, 0.8, 0);
  const head = build.group(body, 0.38, 1.4, 0);
  build.shape(head, roundedBox(0.42, 0.46, 0.82, 0.13, 3), paints.white);
  build.shape(head, roundedBox(0.05, 0.34, 0.68, 0.06, 2), paints.visor, 0.19, 0, 0);
  for (const z of [-0.43, 0.43]) build.shape(head, new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16), paints.orange, 0, 0, z, { turned: onItsSide });
  const eyeMat = build.keep(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: INSTRUCTION_BLUE, emissiveIntensity: 0.15, roughness: 0.25 }));
  const shine = build.keep(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const eyes = [-0.17, 0.17].map((z) => {
    const eye = build.group(head, 0.218, 0.02, z);
    build.shape(eye, new THREE.CylinderGeometry(0.105, 0.105, 0.02, 24), eyeMat, 0, 0, 0, { turned: facingForward });
    build.shape(eye, new THREE.CylinderGeometry(0.05, 0.05, 0.024, 18), paints.visor, 0.004, -0.005, z > 0 ? -0.01 : 0.01, { turned: facingForward });
    build.shape(eye, new THREE.SphereGeometry(0.022, 8, 6), shine, 0.015, 0.04, z > 0 ? 0.025 : -0.015);
    return eye;
  });
  build.shape(head, new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), paints.metal, -0.06, 0.38, -0.25);
  const beaconMat = build.keep(new THREE.MeshStandardMaterial({ color: '#ff8a4c', emissive: '#ff6a2a', emissiveIntensity: 0.3, roughness: 0.3 }));
  const beacon = build.shape(head, new THREE.SphereGeometry(0.055, 12, 8), beaconMat, -0.06, 0.56, -0.25);
  const beaconLight = new THREE.PointLight('#ff7a3c', 0, 3, 2);
  beacon.add(beaconLight);
  return { head, eyes, eyeMat, beacon, beaconMat, beaconLight };
}

export function buildTheFilmRover(ownPaints) {
  const build = makeAFilmBuilder(ownPaints);
  const paints = {
    white: build.paint('#f4f1ec', { roughness: 0.42 }),
    orange: build.paint('#f25a2c', { roughness: 0.4 }),
    dark: build.paint('#262a33', { roughness: 0.55, metalness: 0.25 }),
    tyre: build.paint('#2b2e36', { roughness: 0.85, flatShading: true }),
    metal: build.paint('#a9b2bc', { roughness: 0.3, metalness: 0.8 }),
    panel: build.paint('#1d3366', { roughness: 0.18, metalness: 0.75 }),
    visor: build.paint('#0d1420', { roughness: 0.08, metalness: 0.6 }),
    lamp: build.keep(new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#ffe2a8', emissiveIntensity: 0.4 })),
  };
  const rover = new THREE.Group();
  const tilt = build.group(rover); // leans with the slopes
  const body = build.group(tilt);
  roverChassis(build, body, paints);
  const slotParts = roverCardSlot(build, body, paints);
  const wheels = roverWheels(build, body, paints);
  rover.userData.rig = { tilt, body, wheels, ...slotParts, ...roverHead(build, body, paints) };
  return rover;
}

/** Open (1) or close (0) the rover's eyes. */
export function setTheRoverEyes(rig, open) {
  rig.eyes.forEach((eye) => (eye.scale.y = Math.max(0.15, open)));
}

// ---------- the astronaut ----------

/** Legs pivoting at the hips, with chunky boots. */
function astronautLegs(build, hips, paints) {
  return [-1, 1].map((side) => {
    const leg = build.group(hips, side * 0.11, 0, 0);
    build.shape(leg, new THREE.CapsuleGeometry(0.095, 0.14, 4, 10), paints.suit, 0, -0.14, 0);
    build.shape(leg, roundedBox(0.17, 0.12, 0.25, 0.05, 2), paints.dark, 0, -0.36, 0.03);
    build.shape(leg, roundedBox(0.175, 0.03, 0.255, 0.012, 1), paints.orange, 0, -0.41, 0.03);
    return leg;
  });
}

/** The body: suit, belt, a chest panel with three lights, the backpack and the helmet ring. */
function astronautBody(build, torso, paints) {
  build.shape(torso, new THREE.CapsuleGeometry(0.22, 0.2, 6, 14), paints.suit, 0, 0.26, 0);
  build.shape(torso, new THREE.CylinderGeometry(0.225, 0.225, 0.07, 18), paints.orange, 0, 0.08, 0);
  build.shape(torso, roundedBox(0.22, 0.13, 0.05, 0.02, 1), paints.grey, 0, 0.3, 0.2);
  ['#ff5a3c', '#4fd98b', '#69d2ff'].forEach((colour, place) => build.shape(torso, new THREE.SphereGeometry(0.016, 8, 6), build.keep(new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.9 })), -0.06 + place * 0.06, 0.3, 0.228));
  build.shape(torso, roundedBox(0.36, 0.4, 0.17, 0.06, 2), paints.grey, 0, 0.32, -0.25);
  for (const x of [-0.09, 0.09]) build.shape(torso, new THREE.CylinderGeometry(0.05, 0.05, 0.34, 12), paints.suit, x, 0.34, -0.35);
  build.shape(torso, new THREE.TorusGeometry(0.17, 0.035, 8, 20), paints.grey, 0, 0.5, 0, { turned: onItsSide });
}

/** Arms with shoulder and elbow joints, and orange gloves. */
function astronautArms(build, torso, paints) {
  return [-1, 1].map((side) => {
    const shoulder = build.group(torso, side * 0.27, 0.42, 0);
    build.shape(shoulder, new THREE.SphereGeometry(0.085, 12, 8), paints.suit);
    build.shape(shoulder, new THREE.CapsuleGeometry(0.068, 0.1, 4, 8), paints.suit, 0, -0.1, 0);
    const elbow = build.group(shoulder, 0, -0.2, 0);
    build.shape(elbow, new THREE.CapsuleGeometry(0.064, 0.08, 4, 8), paints.suit, 0, -0.07, 0);
    const hand = build.group(elbow, 0, -0.17, 0);
    build.shape(hand, new THREE.SphereGeometry(0.075, 12, 8), paints.orange, 0, 0, 0, { stretched: [1, 1.1, 0.9] });
    if (side > 0) build.shape(shoulder, roundedBox(0.02, 0.07, 0.07, 0.01, 1), paints.orange, 0.07, -0.06, 0); // a patch on the left arm
    return { shoulder, elbow, hand };
  });
}

/** The head: a big helmet, a deep visor with two soft glowing eyes, little side lamps and an antenna. */
function astronautHead(build, torso, paints) {
  const head = build.group(torso, 0, 0.78, 0);
  build.shape(head, new THREE.SphereGeometry(0.37, 32, 24), paints.suit);
  build.shape(head, new THREE.SphereGeometry(0.3, 32, 24), paints.visor, 0, -0.01, 0.21, { stretched: [0.9, 0.75, 0.6] }); // just proud of the helmet
  const eyes = [-0.08, 0.08].map((x) => build.shape(head, new THREE.CapsuleGeometry(0.032, 0.05, 4, 8), paints.eye, x, 0.01, 0.385));
  build.shape(head, new THREE.CapsuleGeometry(0.018, 0.12, 4, 8), build.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })), -0.14, 0.11, 0.36, { turned: [0.3, 0.4, 0.9] });
  for (const x of [-0.37, 0.37]) build.shape(head, new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14), paints.grey, x, 0, 0, { turned: facingForward });
  build.shape(head, new THREE.CylinderGeometry(0.01, 0.01, 0.16, 6), paints.grey, 0.22, 0.32, -0.08, { turned: [0, 0, -0.4] });
  build.shape(head, new THREE.SphereGeometry(0.03, 8, 6), paints.orange, 0.26, 0.4, -0.08);
  return { head, eyes };
}

export function buildTheFilmAstronaut(ownPaints) {
  const build = makeAFilmBuilder(ownPaints);
  const paints = {
    suit: build.paint('#f4f2ee', { roughness: 0.6 }),
    orange: build.paint('#f2662c', { roughness: 0.45 }),
    grey: build.paint('#8c939c', { roughness: 0.45, metalness: 0.4 }),
    dark: build.paint('#30343c', { roughness: 0.7 }),
    visor: build.paint('#14213a', { roughness: 0.06, metalness: 0.7, envMapIntensity: 1.6 }),
    eye: build.keep(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#bfe9ff', emissiveIntensity: 1.1 })),
  };
  const astronaut = new THREE.Group();
  const hips = build.group(astronaut, 0, 0.44, 0);
  const legs = astronautLegs(build, hips, paints);
  const torso = build.group(hips);
  astronautBody(build, torso, paints);
  const arms = astronautArms(build, torso, paints);
  astronaut.userData.rig = { hips, torso, legs, arms, ...astronautHead(build, torso, paints) };
  standStill(astronaut.userData.rig);
  return astronaut;
}

/** Standing at ease: arms a little out, knees straight. */
export function standStill(rig) {
  rig.hips.position.y = 0.44;
  rig.hips.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.legs.forEach((leg) => leg.rotation.set(0, 0, 0));
  rig.arms.forEach((arm, which) => {
    arm.shoulder.rotation.set(0, 0, which ? 0.18 : -0.18);
    arm.elbow.rotation.set(-0.25, 0, 0);
  });
}

/** One moment of a walk: `stride` in radians (a full stride is 2π), `amount` 0 (standing) → 1. */
export function poseForWalking(rig, stride, amount = 1) {
  const swing = Math.sin(stride) * amount;
  rig.legs[0].rotation.x = swing * 0.6;
  rig.legs[1].rotation.x = -swing * 0.6;
  rig.arms[0].shoulder.rotation.x = -swing * 0.55;
  rig.arms[1].shoulder.rotation.x = swing * 0.55;
  rig.arms.forEach((arm) => (arm.elbow.rotation.x = -0.35 - Math.abs(swing) * 0.2));
  rig.hips.position.y = 0.44 + Math.abs(Math.cos(stride)) * 0.035 * amount;
  rig.torso.rotation.y = swing * 0.08;
  rig.torso.rotation.x = 0.06 * amount;
}

// ---------- the cards ----------

/** The card's face: a dark rounded card with the instruction glowing on it. */
function cardFace(words) {
  const area = newDrawingArea(512, 224);
  const pen = penFor(area);
  const background = pen.createLinearGradient(0, 0, 0, 224);
  background.addColorStop(0, '#11243f');
  background.addColorStop(1, '#0a1628');
  pen.fillStyle = background;
  pen.beginPath();
  pen.roundRect(10, 10, 492, 204, 34);
  pen.fill();
  pen.font = '700 84px ui-monospace, "Cascadia Code", Consolas, monospace';
  pen.fillStyle = '#d9f1ff';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.shadowColor = INSTRUCTION_BLUE;
  pen.shadowBlur = 18;
  pen.fillText(words, 256, 116);
  const picture = new THREE.CanvasTexture(area);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 8;
  return picture;
}

/** A card of light: a glowing edge and a face that reads, facing +z. Hidden until the story shows it. */
export function glowingCard(words, ownPaints) {
  const build = makeAFilmBuilder(ownPaints);
  const card = new THREE.Group();
  const edge = build.keep(new THREE.MeshStandardMaterial({ color: '#0b1a2e', emissive: INSTRUCTION_BLUE, emissiveIntensity: 0.9, roughness: 0.4 }));
  build.shape(card, roundedBox(0.44, 0.22, 0.025, 0.025, 1), edge, 0, 0, 0, { castsAShadow: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.175), build.keep(new THREE.MeshBasicMaterial({ map: build.keep(cardFace(words)), color: '#b4c2d2', toneMapped: false, fog: false })));
  face.position.z = 0.014;
  card.add(face);
  card.visible = false;
  return card;
}
