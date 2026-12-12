// The light and colours of the Mars day, shared by the sky, the ground and the scene.
// Part of the rover game's 3D scene (mars-scene-3d.js).

import * as THREE from '../../../outside-libraries/three.js';
import { createNoise } from '../../shared/landscape-noise.js';

export const SUN = new THREE.Vector3(-0.55, 0.42, -0.72).normalize(); // low afternoon sun: long shadows
// A Martian day: fine dust makes the whole sky butterscotch, brightest near the horizon, with a
// pale glow around the sun. Distance fades into the same colour (aerial perspective).
export const COLORS = {
  horizon: new THREE.Color('#e9bf98'),
  zenith: new THREE.Color('#b9845f'),
  halo: new THREE.Color('#fff0dc'),
  ground: new THREE.Color('#8a4a2a'),
  fog: new THREE.Color('#d9a983'),
};
export const noise = createNoise(7);
