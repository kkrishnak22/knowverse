// Who and what is in the "Instructions" story, and where they stand: the film set (./film-set/set.js)
// with the hangar lit for the night, the sleeping rover, the astronaut waiting outside the side
// door, the sleepy Z's and the three command cards. Also the film's light, and clearing the plot
// for a new run. Places are in plot units (see ./film-set/set.js).

import * as THREE from '../../../outside-libraries/three.js';
import { makeTheSceneCast } from '../course-map/3d-world/lesson-scene-cast.js';
import { buildTheFilmSet, PLACES } from './film-set/set.js';
import { buildTheFilmRover, buildTheFilmAstronaut, glowingCard, setTheRoverEyes } from './film-set/cast-pieces.js';

export const WHERE = {
  outsideTheDoor: [-11, -3.8],
  justInside: [-10.5, -1.7],
  knockingSpot: [-5.15, 0.45], // in front of the rover's face, on our side of it
  kickingSpot: [-5.75, 0.95], // by its near front wheel
  atThePrinter: [-8.5, -2.2], // in front of the printer, a little to its right
  byTheSlot: [-8.05, 0.5], // behind the rover, by its card slot
  landingAtTheFlag: [6.4, -10.0],
};
export const SUN_OVER_THE_CRATER = new THREE.Vector3(0.42, 0.2, -0.88).normalize();
export const SUN_SEEN_FROM_SPACE = new THREE.Vector3(1, 0.3, 0.4).normalize(); // from the side: a lit face and a thin dark edge
const THE_FILM_LOOK = { sky: '#b8664a', fog: [55, 190], sun: 2.4, sunColour: '#ffae78', fill: 0.55, skyAndGround: 0.3, skyLight: 0.2 };

/** Light the film with the sun coming from `direction` (plot space, turned with the plot onto the map). */
export function lightTheFilmFrom(handle, direction) {
  const turn = new THREE.Quaternion();
  handle.plot.getWorldQuaternion(turn);
  const sun = direction.clone().applyQuaternion(turn).multiplyScalar(48);
  handle.lightForTheFilm(1, { ...THE_FILM_LOOK, sunFrom: [sun.x, sun.y, sun.z] });
}

/** Everyone and everything, ready for the first shot (the set stays hidden until the map has faded out). */
export function buildTheInstructionsCast(plot, materials, commands) {
  const ownPaints = [];
  const set = buildTheFilmSet(plot, ownPaints);
  set.root.visible = false;
  const hangar = set.hangar;
  hangar.front.visible = false;
  hangar.lamps.forEach((lamp) => (lamp.intensity = 2.4));
  hangar.beamLight.intensity = 9;
  hangar.beamMat.opacity = 0.32;
  hangar.dust.material.opacity = 0.85;
  set.sky.uniforms.sunDir.value.copy(SUN_OVER_THE_CRATER);

  const rover = buildTheFilmRover(ownPaints);
  rover.position.set(PLACES.park[0], 0, PLACES.park[1]);
  set.root.add(rover);
  setTheRoverEyes(rover.userData.rig, 0.15);

  const astronaut = buildTheFilmAstronaut(ownPaints);
  astronaut.position.set(WHERE.outsideTheDoor[0], 0, WHERE.outsideTheDoor[1]);
  astronaut.visible = false;
  set.root.add(astronaut);

  const sceneCast = makeTheSceneCast(materials);
  const sleepyZs = [0.22, 0.3, 0.38].map((size) => sceneCast.sleepyZ(set.root, 0, -5, 0, size));
  const cards = commands.map((command) => {
    const card = glowingCard(command, ownPaints);
    set.root.add(card);
    return card;
  });
  return {
    set, rover, rig: rover.userData.rig, astronaut, astronautRig: astronaut.userData.rig, sleepyZs, cards, ownPaints,
    snoring: 1, // how loud the Zzz are (0 is awake)
    wheelTurn: 0,
  };
}

/** Take everything off the plot and throw it away (never the map's own materials). */
export function clearThePlot(handle, cast) {
  const theMaps = new Set(Object.values(handle.materials));
  for (const thing of [...handle.plot.children]) {
    thing.removeFromParent();
    thing.traverse((part) => {
      if (!part.isMesh && !part.isPoints) return;
      part.geometry.dispose();
      if (!theMaps.has(part.material)) {
        part.material.map?.dispose();
        part.material.dispose();
      }
    });
  }
  cast?.ownPaints.forEach((paint) => paint.dispose());
}
