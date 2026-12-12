// The characters and props of chapter 1's lesson scenes, made from the map's own materials: the
// buddy rover (big eyes), the chibi astronaut, floor tiles, sleepy Z's, a star burst, a drop of
// sweat, a question mark, and the pale round plot a scene stands on. The still scenes on the map
// (./lesson-scenes.js) join what these build into a few shapes; a story keeps them as they are and
// moves the parts named in each character's `userData.rig`.
//
//   const cast = makeTheSceneCast(materials)
//   cast.buddyRover(parent, mood, x, z, turn, lean)   cast.astronaut(parent, x, z, turn, { arms, sitting, sunglasses })

import * as THREE from '../../../../outside-libraries/three.js';
import { roundedBox, roundedCylinder } from './rounded-shapes.js';

/** The extra paints the scenes need, in the map's colours (the shared ones are used as they are). */
function addTheScenePaints(materials) {
  const paint = (name, settings) => (materials[name] ||= new THREE.MeshStandardMaterial(settings));
  paint('sceneGlow', { color: '#7cc8ff', emissive: '#4fb4ff', emissiveIntensity: 1.6, roughness: 0.3 });
  paint('sceneGo', { color: '#4fd98b', emissive: '#22b86c', emissiveIntensity: 1.3, roughness: 0.35 });
  paint('sceneHolo', { color: '#bfe6ff', emissive: '#6cc8ff', emissiveIntensity: 1.1, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  paint('sceneDrop', { color: '#a8e2ff', emissive: '#5fc4ff', emissiveIntensity: 0.5, roughness: 0.15 });
  paint('sceneZ', { color: '#8f7dff', emissive: '#6f5cff', emissiveIntensity: 0.9, roughness: 0.5 });
  paint('scenePlate', { color: '#f3ebe0', roughness: 0.85 });
  paint('sceneRim', { color: '#e9a27f', roughness: 0.6 });
  paint('sceneFlag', { color: '#22b86c', roughness: 0.5, side: THREE.DoubleSide });
  paint('tread', { color: '#2a2d34', roughness: 0.8, flatShading: true });
  paint('sceneShine', { color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.2 });
}

/** One shape in a group, placed, turned (tip, turn, roll) and stretched ([x, y, z]) if asked. */
export function piece(parent, shape, material, x = 0, y = 0, z = 0, tip = 0, turn = 0, roll = 0, stretch = null) {
  const made = new THREE.Mesh(shape, material);
  made.position.set(x, y, z);
  made.rotation.set(tip, turn, roll);
  if (stretch) made.scale.set(...stretch);
  made.castShadow = true;
  parent.add(made);
  return made;
}

/** An empty group in a group, placed, turned and sized. */
export function group(parent, x = 0, y = 0, z = 0, turn = 0, size = 1) {
  const made = new THREE.Group();
  made.position.set(x, y, z);
  made.rotation.y = turn;
  made.scale.setScalar(size);
  parent.add(made);
  return made;
}

/** The buddy rover's two eyes, in a mood: 'happy', 'panic', 'dizzy' or 'sleep' (two bright lines). */
function buddyEyes(materials, open, shut, mood, bothFaces) {
  for (const side of [-0.17, 0.17]) {
    if (bothFaces || mood === 'sleep') {
      piece(shut, new THREE.CapsuleGeometry(0.032, 0.17, 4, 8), materials.sceneShine, 0.2, -0.03, side, Math.PI / 2);
      if (!bothFaces) continue;
    }
    piece(open, new THREE.SphereGeometry(mood === 'panic' ? 0.165 : 0.14, 18, 14), materials.white, 0.2, 0.02, side);
    if (mood === 'dizzy') {
      piece(open, new THREE.TorusGeometry(0.06, 0.02, 6, 16), materials.accentMars, 0.33, 0.02, side, 0, Math.PI / 2, 0);
      continue;
    }
    piece(open, new THREE.SphereGeometry(mood === 'panic' ? 0.04 : 0.07, 12, 10), materials.dark, 0.31, mood === 'happy' ? 0.05 : 0.02, side);
    piece(open, new THREE.SphereGeometry(0.022, 8, 6), materials.sceneShine, 0.36, 0.08, side + 0.03);
  }
  if (mood === 'happy') piece(open, new THREE.TorusGeometry(0.09, 0.022, 6, 14, Math.PI), materials.dark, 0.2, -0.13, 0, Math.PI, Math.PI / 2, 0); // a smile
}

/** Six wheels, each with a hub and a spoke (so a turning wheel shows it turns). */
function buddyWheels(materials, body) {
  const tyre = new THREE.CylinderGeometry(0.22, 0.22, 0.17, 14).rotateX(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.08, 0.08, 0.19, 10).rotateX(Math.PI / 2);
  const wheels = [];
  for (const along of [-0.45, 0, 0.45]) for (const side of [-0.5, 0.5]) {
    const wheel = group(body, along, 0.22, side);
    piece(wheel, tyre, materials.tread);
    piece(wheel, hub, materials.metal);
    piece(wheel, roundedBox(0.05, 0.3, 0.2, 0.02, 1), materials.metal);
    wheels.push(wheel);
  }
  return wheels;
}

export function makeTheSceneCast(materials) {
  addTheScenePaints(materials);

  /**
   * The buddy rover: white body, orange stripe, six wheels, a wide head with two big eyes. Mood
   * 'rig' builds both an awake face (`rig.open`) and a sleeping one (`rig.shut`) to switch between,
   * facing local +x; the others turn to face the road. `lean` is [tip, roll].
   */
  function buddyRover(parent, mood = 'happy', x = 0, z = 0, turn = 0, lean = [0, 0]) {
    const forAStory = mood === 'rig';
    const outer = group(parent, x, 0, z, turn);
    outer.rotation.x = lean[0];
    outer.rotation.z = lean[1];
    const body = group(outer, 0, 0, 0, forAStory ? 0 : -Math.PI / 2);
    piece(body, roundedBox(1.25, 0.42, 0.9, 0.14), materials.white, 0, 0.55, 0);
    piece(body, roundedBox(1.28, 0.09, 0.94, 0.04, 1), materials.accentMars, 0, 0.62, 0);
    piece(body, roundedBox(0.7, 0.07, 0.72, 0.03, 1), materials.panel, -0.2, 0.8, 0);
    piece(body, new THREE.CylinderGeometry(0.045, 0.055, 0.5, 10), materials.metal, 0.35, 1.0, 0);
    const head = group(body, 0.38, 1.36, 0);
    piece(head, roundedBox(0.36, 0.42, 0.78, 0.12), materials.white);
    piece(head, roundedBox(0.04, 0.3, 0.66, 0.03, 1), materials.dark, 0.17, 0, 0); // the face plate
    const open = forAStory ? group(head) : head;
    const shut = forAStory ? group(head) : head;
    buddyEyes(materials, open, shut, forAStory ? 'happy' : mood, forAStory);
    piece(body, new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6), materials.metal, -0.42, 1.05, 0.28);
    const beacon = piece(body, new THREE.SphereGeometry(0.07, 10, 8), materials.beacon, -0.42, 1.27, 0.28);
    outer.userData.rig = { body, head, open, shut, wheels: buddyWheels(materials, body), beacon };
    return outer;
  }

  /** A chibi astronaut: white suit, orange belt, metal backpack, big helmet with a navy visor. */
  function astronaut(parent, x = 0, z = 0, turn = 0, { arms = 'down', sitting = false, sunglasses = false } = {}) {
    const outer = group(parent, x, sitting ? 0.3 : 0, z, turn);
    const body = group(outer, 0, 0, 0, -Math.PI / 2);
    if (!sitting) for (const side of [-0.12, 0.12]) piece(body, new THREE.CapsuleGeometry(0.1, 0.2, 4, 8), materials.white, 0, 0.2, side);
    piece(body, new THREE.CapsuleGeometry(0.23, 0.24, 6, 12), materials.white, 0, 0.58, 0);
    piece(body, new THREE.CylinderGeometry(0.235, 0.235, 0.08, 16), materials.accentMars, 0, 0.55, 0);
    piece(body, roundedBox(0.22, 0.4, 0.38, 0.06), materials.metal, -0.24, 0.68, 0);
    const armAngles = { down: [0.35, -0.35], hold: [-1.25, 1.25], wave: [0.35, 2.7], head: [-2.3, 2.3], up: [-2.7, 2.7] }[arms];
    const armsMade = [-1, 1].map((side, which) => {
      const arm = group(body, 0, 0.76, 0.28 * side);
      arm.rotation.x = armAngles[which];
      piece(arm, new THREE.CapsuleGeometry(0.075, 0.22, 4, 8), materials.white, 0, -0.17, 0);
      return arm;
    });
    piece(body, new THREE.SphereGeometry(0.38, 24, 18), materials.white, 0, 1.18, 0);
    piece(body, new THREE.SphereGeometry(0.31, 20, 14), materials.panel, 0.17, 1.18, 0, 0, 0, 0, [0.7, 0.8, 0.95]);
    piece(body, new THREE.SphereGeometry(0.045, 8, 6), materials.sceneShine, 0.37, 1.27, -0.09);
    if (sunglasses) piece(body, roundedBox(0.08, 0.11, 0.46, 0.03, 1), materials.dark, 0.39, 1.22, 0);
    outer.userData.rig = { body, arms: armsMade };
    return outer;
  }

  /** Floor tiles in two shades, `columns` by `rows`, each `tile` metres. */
  function tileGrid(parent, columns, rows, x = 0, z = 0, tile = 0.95) {
    const tiles = group(parent, x, 0, z);
    for (let column = 0; column < columns; column++) for (let row = 0; row < rows; row++) {
      piece(tiles, roundedBox(tile - 0.08, 0.06, tile - 0.08, 0.02, 1), (column + row) % 2 ? materials.curb : materials.padSide, (column - (columns - 1) / 2) * tile, 0.03, (row - (rows - 1) / 2) * tile).castShadow = false;
    }
    return tiles;
  }

  /** A sleepy "Z", made of three bars. */
  function sleepyZ(parent, x, y, z, size) {
    const letter = group(parent, x, y, z, 0, size);
    piece(letter, new THREE.BoxGeometry(0.5, 0.1, 0.1), materials.sceneZ, 0, 0.25, 0);
    piece(letter, new THREE.BoxGeometry(0.5, 0.1, 0.1), materials.sceneZ, 0, -0.25, 0);
    piece(letter, new THREE.BoxGeometry(0.66, 0.1, 0.1), materials.sceneZ, 0, 0, 0, 0, 0, 0.78);
    return letter;
  }

  /** A comic "bump!" star. */
  function starBurst(parent, x, y, z, size = 1) {
    const outline = new THREE.Shape();
    for (let corner = 0; corner < 16; corner++) {
      const out = corner % 2 ? 0.22 : 0.45;
      const angle = (corner / 16) * Math.PI * 2;
      if (corner) outline.lineTo(Math.cos(angle) * out, Math.sin(angle) * out);
      else outline.moveTo(Math.cos(angle) * out, Math.sin(angle) * out);
    }
    piece(parent, new THREE.ExtrudeGeometry(outline, { depth: 0.06, bevelEnabled: false }), materials.paint, x, y, z, 0, 0, 0, [size, size, size]);
  }

  /** A drop of sweat (a worried rover). */
  function sweatDrop(parent, x, y, z, size = 1) {
    piece(parent, new THREE.SphereGeometry(0.13, 12, 10), materials.sceneDrop, x, y, z, 0, 0, 0, [size, size * 1.5, size]);
    piece(parent, new THREE.ConeGeometry(0.1 * size, 0.16 * size, 10), materials.sceneDrop, x, y + 0.24 * size, z);
  }

  function questionMark(parent, x, y, z, size = 1) {
    const mark = group(parent, x, y, z, 0, size);
    piece(mark, new THREE.TorusGeometry(0.16, 0.055, 8, 20, Math.PI * 1.4), materials.accentMars, 0, 0.2, 0, 0, 0, -0.6);
    piece(mark, new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8), materials.accentMars, 0, 0, 0);
    piece(mark, new THREE.SphereGeometry(0.07, 10, 8), materials.accentMars, 0, -0.18, 0);
    return mark;
  }

  /** A scene's own little plot: a pale disc with a soft Mars-orange rim, so it reads as one group. */
  function scenePlot(parent) {
    piece(parent, roundedCylinder(1.72, 1.8, 0.08, 0.03, 48), materials.scenePlate, 0, 0.04, -0.55).castShadow = false;
    piece(parent, new THREE.TorusGeometry(1.76, 0.05, 6, 64), materials.sceneRim, 0, 0.08, -0.55, Math.PI / 2).castShadow = false;
  }

  return { buddyRover, astronaut, tileGrid, sleepyZ, starBurst, sweatDrop, questionMark, scenePlot };
}
