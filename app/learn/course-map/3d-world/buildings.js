// The buildings of the 3D journey world, one look per chapter: Mars Base (domes, greenhouses,
// solar panels, dishes, supply yards), Launch Bay (the rocket, fuel tanks, a bunker, a radio
// tower) and Python City (stepped towers, round towers, plazas). Every piece is one of our own
// rounded shapes (./rounded-shapes.js), so edges catch the light like a crafted model.
//
//   const build = makeTheBuilders(kit, { roadSampled, random, softShadow })
//   build.habitat(x, z, radius, side, colour) …
// `softShadow(x, z, acrossX, acrossZ, strength)` asks for a dark oval on the ground under a piece.

import * as THREE from '../../../../outside-libraries/three.js';
import { ROAD_HALF_WIDTH as HALF } from './look.js';
import { distanceFromTheRoad } from './road.js';
import { roundedBox, roundedCylinder, dome, latticeMast } from './rounded-shapes.js';

export function makeTheBuilders(kit, { roadSampled, random, softShadow }) {
  const { materials } = kit;
  const at = (shape, material, x, y, z, turn = 0) => {
    const piece = kit.put(shape, material, x, y, z);
    piece.rotation.y = turn;
    return piece;
  };
  const flat = (piece) => {
    piece.castShadow = false;
    return piece;
  };

  /** Painted dashes around a rectangle on the ground (a parking bay or a yard). */
  function paintedBay(x, z, width, depth, material = materials.paint) {
    const dash = 0.55;
    const gap = 0.35;
    for (const [length, acrossX, shiftX, shiftZ] of [[width, true, 0, -depth / 2], [width, true, 0, depth / 2], [depth, false, -width / 2, 0], [depth, false, width / 2, 0]]) {
      const count = Math.max(1, Math.floor((length + gap) / (dash + gap)));
      const used = count * dash + (count - 1) * gap;
      for (let place = 0; place < count; place++) {
        const along = -used / 2 + dash / 2 + place * (dash + gap);
        flat(at(roundedBox(acrossX ? dash : 0.09, 0.02, acrossX ? 0.09 : dash, 0.008, 1), material, x + shiftX + (acrossX ? along : 0), 0.02, z + shiftZ + (acrossX ? 0 : along)));
      }
    }
  }

  const plinth = (x, z, radius) => {
    softShadow(x, z, radius + 0.9);
    at(roundedCylinder(radius, radius + 0.12, 0.32, 0.08, 40), materials.concrete, x, 0, z);
  };

  /** A round home: a dome on a plinth, a dark window band, an airlock facing the road, an antenna. */
  function habitat(x, z, radius, side, colour) {
    plinth(x, z, radius + 0.3);
    at(dome(radius, 0.2), materials.white, x, 0.3, z);
    at(roundedCylinder(radius * 0.97, radius * 0.97, 0.3, 0.05, 40), materials.window, x, 0.3 + radius * 0.32, z);
    at(roundedCylinder(radius + 0.03, radius + 0.03, 0.16, 0.04, 40), colour, x, 0.36, z);
    const doorZ = z - side * (radius + 0.5);
    at(roundedBox(1.3, 1.5, 1.6, 0.16), materials.white, x, 0.3, doorZ);
    at(roundedBox(0.8, 1.0, 0.12, 0.05), materials.dark, x, 0.36, doorZ - side * 0.8);
    at(roundedBox(1.36, 0.2, 1.66, 0.06), colour, x, 1.45, doorZ);
    at(roundedCylinder(0.05, 0.06, 1.6, 0.02, 8), materials.metal, x + radius * 0.45, 0.3 + radius * 0.85, z);
    at(new THREE.SphereGeometry(0.13, 12, 8), materials.beacon, x + radius * 0.45, 0.3 + radius * 0.85 + 1.65, z);
    // Small details: vent boxes and a pipe on the plinth, ribs on some domes.
    for (const angle of [0.9, 2.2]) at(roundedBox(0.45, 0.35, 0.45, 0.07, 1), materials.metal, x + Math.cos(angle + side) * (radius + 0.1), 0.3, z + Math.sin(angle + side) * (radius + 0.1));
    at(roundedCylinder(0.08, 0.08, radius * 1.2, 0.03, 8).rotateZ(Math.PI / 2), materials.metal, x - radius * 0.6, 0.45, z + side * (radius * 0.65));
    if (radius > 1.8 && random() < 0.6) for (let rib = 0; rib < 4; rib++) at(new THREE.TorusGeometry(radius * 0.995, 0.035, 5, 40, Math.PI).rotateY((rib * Math.PI) / 4), materials.white, x, 0.5, z);
  }

  function greenhouse(x, z, radius) {
    plinth(x, z, radius + 0.2);
    for (let plant = 0; plant < 7; plant++) {
      const angle = (plant / 7) * Math.PI * 2;
      at(new THREE.ConeGeometry(0.35, 1 + random() * 0.8, 8), materials.plant, x + Math.cos(angle) * radius * 0.5, 0.75 + random() * 0.2, z + Math.sin(angle) * radius * 0.5);
    }
    const glass = flat(at(new THREE.SphereGeometry(radius, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), materials.glass, x, 0.32, z));
    glass.renderOrder = 2;
    at(roundedCylinder(radius + 0.04, radius + 0.04, 0.12, 0.03, 40), materials.white, x, 0.3, z);
  }

  /** Rows of solar panels: navy cells in white frames, on posts, tilted to the sun. */
  function solarPanels(x, z, rows = 3) {
    for (let row = 0; row < rows; row++) {
      const rowZ = z + row * 1.7;
      at(roundedCylinder(0.06, 0.07, 0.75, 0.02, 8), materials.metal, x, 0, rowZ);
      at(roundedBox(2.7, 0.07, 1.35, 0.03, 1), materials.white, x, 0.75, rowZ).rotation.x = -0.35;
      at(roundedBox(2.5, 0.05, 1.18, 0.02, 1), materials.panel, x, 0.79, rowZ).rotation.x = -0.35;
    }
  }

  /** A lattice mast with a dish and a beacon on top. */
  function radioTower(x, z, height = 6.5) {
    softShadow(x, z, 1.4);
    at(roundedBox(1.6, 0.25, 1.6, 0.08), materials.concrete, x, 0, z);
    at(latticeMast(0.8, height, 0.8, 0.07), materials.metal, x, 0.25, z);
    at(new THREE.SphereGeometry(0.9, 24, 8, 0, Math.PI * 2, 0, 1.0), materials.white, x + 0.5, height - 0.2, z).rotation.z = -1.1;
    at(new THREE.SphereGeometry(0.16, 12, 8), materials.beacon, x, height + 0.45, z);
  }

  function dish(x, z, size = 1.4) {
    softShadow(x, z, 1.3);
    at(roundedBox(1.4, 0.25, 1.4, 0.08), materials.concrete, x, 0, z);
    at(roundedCylinder(0.14, 0.2, 1.7, 0.05, 12), materials.metal, x, 0.25, z);
    at(new THREE.SphereGeometry(size, 28, 10, 0, Math.PI * 2, 0, 0.9), materials.white, x, 1.9 + size * 0.6, z).rotation.x = Math.PI * 0.78;
  }

  /** Stacked crates and canisters in the chapter colour: a supply yard. */
  function supplyYard(x, z, colour) {
    softShadow(x + 0.4, z + 0.5, 3.0, 2.0, 0.8);
    paintedBay(x + 0.5, z + 0.55, 5.4, 3.0, materials.paintWhite);
    for (let crate = 0; crate < 5; crate++) {
      const crateX = x + (crate % 3) * 1.15 - 1.15;
      const crateZ = z + Math.floor(crate / 3) * 1.15;
      at(roundedBox(1, 0.8, 1, 0.08), crate % 2 ? materials.white : colour, crateX, 0, crateZ, (random() - 0.5) * 0.3);
      if (crate < 2) at(roundedBox(1, 0.8, 1, 0.08), crate ? colour : materials.white, crateX, 0.8, crateZ, (random() - 0.5) * 0.4);
    }
    for (let can = 0; can < 3; can++) {
      at(roundedCylinder(0.34, 0.34, 1.15, 0.08, 16), materials.white, x + 2.3, 0, z + can * 0.8 - 0.4);
      at(roundedCylinder(0.36, 0.36, 0.16, 0.03, 16), colour, x + 2.3, 0.75, z + can * 0.8 - 0.4);
    }
  }

  /** A launch pad: a concrete disc with a painted ring, the rocket, and its tower. */
  function launchPad(x, z, colour) {
    softShadow(x, z, 4.2);
    at(roundedCylinder(3, 3.2, 0.4, 0.1, 48), materials.concrete, x, 0, z);
    flat(at(new THREE.RingGeometry(2.3, 2.55, 48).rotateX(-Math.PI / 2), materials.paint, x, 0.41, z));
    at(roundedCylinder(0.8, 0.8, 6.2, 0.1, 32), materials.white, x, 0.4, z);
    at(roundedCylinder(0.06, 0.8, 2.1, 0.05, 32), materials.white, x, 6.6, z);
    at(roundedCylinder(0.83, 0.83, 0.5, 0.06, 32), colour, x, 4.9, z);
    at(roundedCylinder(0.83, 0.83, 0.25, 0.04, 32), materials.navy, x, 1.0, z);
    for (let fin = 0; fin < 4; fin++) {
      const angle = (fin * Math.PI) / 2 + Math.PI / 4;
      at(roundedBox(0.14, 1.5, 1.0, 0.05), materials.navy, x + Math.cos(angle) * 0.95, 0.4, z + Math.sin(angle) * 0.95, -angle);
    }
    at(latticeMast(1.1, 8.8, 1.0, 0.08), materials.metal, x + 2.1, 0.4, z);
    at(roundedBox(1.5, 0.22, 0.36, 0.06), colour, x + 1.35, 6.8, z);
  }

  function fuelTank(x, z, colour) {
    softShadow(x, z, 1.6);
    for (const leg of [-0.7, 0.7]) at(roundedCylinder(0.1, 0.12, 1.1, 0.03, 8), materials.metal, x + leg, 0, z);
    at(new THREE.SphereGeometry(1.15, 28, 16), materials.white, x, 1.9, z);
    at(roundedCylinder(1.17, 1.17, 0.22, 0.04, 28), colour, x, 1.8, z);
  }

  /** A low control bunker: a rounded block, a dark window band facing the road, a coloured roof edge. */
  function bunker(x, z, side, colour) {
    softShadow(x, z, 3.2, 2.2);
    paintedBay(x, z - side * 2.6, 4.2, 1.6, materials.paintWhite);
    at(roundedBox(4.4, 1.9, 2.8, 0.35), materials.white, x, 0, z);
    at(roundedBox(3.4, 0.45, 0.1, 0.05), materials.window, x, 1.0, z - side * 1.42);
    at(roundedBox(4.5, 0.18, 2.9, 0.08), colour, x, 1.7, z);
    at(roundedBox(0.9, 0.5, 0.9, 0.12), materials.metal, x + 1.2, 1.88, z);
  }

  return { at, flat, paintedBay, plinth, habitat, greenhouse, solarPanels, radioTower, dish, supplyYard, launchPad, fuelTank, bunker,
    ...makeTheCityBuilders({ at, paintedBay, materials, random, softShadow, roadSampled }) };
}

/** Python City's pieces: towers, round towers, plazas and painted landing circles. */
function makeTheCityBuilders({ at, paintedBay, materials, random, softShadow, roadSampled }) {
  const tooCloseToTheRoad = (x, z, room) => distanceFromTheRoad(roadSampled, x, z) < HALF + room;

  /** A round tower: stacked drums with window rings and a coloured cap. */
  function roundTower(x, z, height, colour) {
    at(roundedCylinder(1.5, 1.55, 0.3, 0.08, 32), materials.concrete, x, 0, z);
    at(roundedCylinder(1.15, 1.2, height, 0.2, 32), materials.white, x, 0.3, z);
    for (let band = 1.1; band < height - 0.4; band += 1.1) at(roundedCylinder(1.18, 1.18, 0.16, 0.05, 32), materials.window, x, band, z);
    at(roundedCylinder(1.25, 1.25, 0.22, 0.06, 32), colour, x, height + 0.3, z);
    at(roundedCylinder(0.04, 0.05, 1.4, 0.02, 6), materials.metal, x + 0.4, height + 0.5, z);
    at(new THREE.SphereGeometry(0.1, 10, 8), materials.beacon, x + 0.4, height + 1.95, z);
  }

  /** A tower of rounded blocks that step back as they rise, window bands, a coloured crown. */
  function tower(x, z, height, colour) {
    if (tooCloseToTheRoad(x, z, 2.4)) return; // never on the road, wherever it curves
    softShadow(x, z, 2.3);
    if (random() < 0.3) return roundTower(x, z, height, colour);
    at(roundedBox(2.9, 0.3, 2.9, 0.1), materials.concrete, x, 0, z);
    let y = 0.3;
    let width = 2.5;
    const tiers = height > 6 ? 3 : 2;
    const tallWindows = random() < 0.45;
    for (let tier = 0; tier < tiers; tier++) {
      const tierHeight = (height / tiers) * (tier === 0 ? 1.2 : 0.9);
      at(roundedBox(width, tierHeight, width, 0.22), materials.white, x, y, z);
      // Glass: tall window strips on the lower tier of some towers, thin bands on the others.
      if (tier === 0 && tallWindows) for (const side of [-0.28, 0.28]) at(roundedBox(width * 0.22, tierHeight * 0.7, width + 0.04, 0.06, 1), materials.window, x + side * width, y + tierHeight * 0.15, z);
      else for (let band = y + 0.7; band < y + tierHeight - 0.5; band += 1.25) at(roundedBox(width + 0.03, 0.14, width + 0.03, 0.06, 1), materials.window, x, band, z);
      y += tierHeight;
      width *= 0.78;
    }
    at(roundedBox(width * 1.2, 0.24, width * 1.2, 0.08), colour, x, y, z);
    // On the roof: an air unit, a water tank, sometimes an antenna.
    at(roundedBox(0.5, 0.4, 0.5, 0.08), materials.metal, x + width * 0.2, y + 0.24, z - width * 0.2);
    at(roundedCylinder(0.22, 0.22, 0.45, 0.05, 12), materials.white, x - width * 0.25, y + 0.24, z + width * 0.2);
    if (height > 6) at(roundedCylinder(0.04, 0.05, 1.6, 0.02, 6), materials.metal, x, y + 0.24, z);
  }

  /** A small plaza: a paved slab with a painted border, planters, benches and a lamp. */
  function plaza(x, z, colour) {
    if (tooCloseToTheRoad(x, z, 2.6)) return;
    softShadow(x, z, 3.2, 2.4, 0.8);
    at(roundedBox(5.2, 0.12, 3.8, 0.05), materials.concrete, x, 0, z);
    paintedBay(x, z, 4.6, 3.2, colour);
    for (const [shiftX, shiftZ] of [[-1.6, -0.9], [1.6, 0.9]]) {
      at(roundedCylinder(0.55, 0.6, 0.45, 0.08, 18), materials.white, x + shiftX, 0.12, z + shiftZ);
      for (let plant = 0; plant < 3; plant++) at(new THREE.ConeGeometry(0.22, 0.7 + random() * 0.3, 7), materials.plant, x + shiftX + (plant - 1) * 0.22, 0.85, z + shiftZ + (random() - 0.5) * 0.2);
    }
    for (const shiftX of [-0.6, 0.6]) at(roundedBox(0.9, 0.22, 0.35, 0.06, 1), colour, x + shiftX, 0.12, z - 1.2);
    at(roundedCylinder(0.05, 0.06, 2.0, 0.02, 8), materials.metal, x + 1.9, 0.12, z - 1.3);
    at(new THREE.SphereGeometry(0.14, 12, 8), materials.paintWhite, x + 1.9, 2.2, z - 1.3);
  }

  /** A painted landing circle: an outer ring, a dashed inner ring and a cross. */
  function landingCircle(x, z, radius, material) {
    at(new THREE.RingGeometry(radius - 0.16, radius, 48).rotateX(-Math.PI / 2), material, x, 0.025, z).castShadow = false;
    for (let dash = 0; dash < 16; dash++) {
      const angle = (dash / 16) * Math.PI * 2;
      at(roundedBox(0.4, 0.02, 0.1, 0.01, 1), material, x + Math.cos(angle) * radius * 0.62, 0.02, z + Math.sin(angle) * radius * 0.62, -angle + Math.PI / 2).castShadow = false;
    }
    at(roundedBox(radius * 0.7, 0.02, 0.16, 0.01, 1), material, x, 0.02, z).castShadow = false;
    at(roundedBox(0.16, 0.02, radius * 0.7, 0.01, 1), material, x, 0.02, z).castShadow = false;
  }

  return { roundTower, tower, plaza, landingCircle };
}
