// The set of the "Instructions" film (../play-a-film.js): a world of its own, built when the film starts
// and freed when it ends, while the course map is hidden (world.giveToAStory(...).hideTheMap()).
//
//   buildTheFilmSet(plot, ownPaints) → the set: { root, dome, sky, ground, clouds, space, hangar, printer, flag, tracks, reveal() … }
//   heightOfTheGround(x, z)          → the height of the ground anywhere (the rover drives on it)
//
// Where things are and the ground's shape: ./ground.js. Outdoors: ./landscape.js. The
// hangar and the printer: ./hangar.js. Pictures: ./pictures.js. Everything is made from
// simple shapes and drawn pictures (no downloads); its own paints are collected in `ownPaints` so
// the film can free them.

import * as THREE from '../../../../outside-libraries/three.js';
import { buildTheSky, buildTheGround, buildTheMountains, buildTheRocks, buildTheArch, buildTheFlag, buildTheClouds, buildMarsFromSpace, buildTheTracks } from './landscape.js';
import { buildTheHangar, buildThePrinter } from './hangar.js';
import { makeAFilmBuilder } from './builder.js';

export { PLACES, ROVER_TRACKS, heightOfTheGround } from './ground.js';

/** The set's builder (./builder.js) with the paints most pieces share. */
function makeTheSetBuilder(ownPaints) {
  const build = makeAFilmBuilder(ownPaints, { roughness: 0.8 });
  const { paint, keep } = build;
  build.paints = {
    shell: paint('#e9e4dc', { roughness: 0.55 }),
    rib: paint('#b9b2a8', { roughness: 0.5, metalness: 0.3 }),
    floor: paint('#8d8a86', { roughness: 0.9 }),
    paint: paint('#f2b33d', { roughness: 0.7 }),
    orange: paint('#f25a2c', { roughness: 0.45 }),
    dark: paint('#2a2d34', { roughness: 0.6, metalness: 0.2 }),
    metal: paint('#9aa3ad', { roughness: 0.35, metalness: 0.75 }),
    crate: paint('#c49a6c', { roughness: 0.85 }),
    crate2: paint('#6f8fae', { roughness: 0.7 }),
    rock: paint('#7a4a36', { roughness: 0.95, flatShading: true }),
    rockDark: paint('#4a2f26', { roughness: 0.95, flatShading: true }),
    bulb: keep(new THREE.MeshStandardMaterial({ color: '#fff2d6', emissive: '#ffcf8a', emissiveIntensity: 3 })),
    glowDoor: keep(new THREE.MeshBasicMaterial({ color: '#ffb27a', fog: false })),
  };
  return build;
}

export function buildTheFilmSet(plot, ownPaints) {
  const build = makeTheSetBuilder(ownPaints);
  const set = { root: build.group(plot) };
  for (const buildAPart of [buildTheSky, buildTheGround, buildTheMountains, buildTheRocks, buildTheArch, buildTheFlag, buildTheHangar, buildThePrinter, buildTheClouds, buildMarsFromSpace, buildTheTracks]) {
    buildAPart(build, set);
  }
  // The film's own lights: a fill from the front and a cool rim from behind.
  set.fill = new THREE.PointLight('#ffd2a8', 0, 14, 1.4);
  set.rim = new THREE.SpotLight('#9fc4ff', 0, 30, 0.6, 0.7, 1.2);
  set.root.add(set.fill, set.rim, set.rim.target);
  return set;
}
