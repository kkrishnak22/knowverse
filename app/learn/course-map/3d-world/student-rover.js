// The student's rover on the 3D journey map, about 2.4 m long: a white body, rocker legs and six
// wheels, a mast with its camera head, a power unit at the back and a dish. Around 40 simple
// parts, so it costs almost nothing to draw. (The 200,000-triangle NASA model is kept for the
// rover game, where the rover fills the screen; here it is only about 60 px tall.)

import * as THREE from '../../../../outside-libraries/three.js';
import { roundedBox } from './rounded-shapes.js';

/** The rover's six wheels on their legs, both sides. */
function addTheWheels(rover, materials, put, shapes) {
  materials.tread ||= new THREE.MeshStandardMaterial({ color: '#2a2d34', roughness: 0.8, flatShading: true }); // facets read as treads
  const wheel = new THREE.CylinderGeometry(0.27, 0.27, 0.24, 14).rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.1, 0.1, 0.26, 10).rotateZ(Math.PI / 2);
  shapes.push(wheel, hub);
  for (const side of [-1, 1]) {
    const x = side * 0.8;
    put(new THREE.BoxGeometry(0.07, 0.07, 1.25), materials.metal, x, 0.62, -0.1, -0.12); // rocker
    put(new THREE.BoxGeometry(0.07, 0.07, 0.95), materials.metal, x, 0.5, 0.48, 0.32); // bogie
    for (const z of [-0.78, 0, 0.78]) {
      const tyre = new THREE.Mesh(wheel, materials.tread);
      tyre.position.set(x, 0.27, z);
      tyre.castShadow = true;
      const middle = new THREE.Mesh(hub, materials.metal);
      middle.position.copy(tyre.position);
      rover.add(tyre, middle);
      put(new THREE.BoxGeometry(0.06, 0.32, 0.06), materials.metal, x, 0.43, z);
    }
  }
}

/** The rover, as a group. Its shapes are listed in userData.shapes, to throw away at the end. */
export function buildTheMapRover(materials) {
  materials.roverLamp ||= new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff1c8', emissiveIntensity: 2.2 });
  const rover = new THREE.Group();
  const shapes = [];
  const put = (shape, material, x, y, z, tipX = 0, turnY = 0, rollZ = 0) => {
    shapes.push(shape);
    const piece = new THREE.Mesh(shape, material);
    piece.position.set(x, y, z);
    piece.rotation.set(tipX, turnY, rollZ);
    piece.castShadow = true;
    rover.add(piece);
    return piece;
  };
  // Body and solar deck
  put(roundedBox(1.3, 0.4, 1.85, 0.1), materials.white, 0, 0.66, 0);
  put(roundedBox(1.2, 0.06, 1.62, 0.025, 1), materials.panel, 0, 1.06, 0.06);
  for (const along of [-0.4, 0, 0.4]) put(new THREE.BoxGeometry(1.16, 0.012, 0.025), materials.white, 0, 1.125, 0.06 + along); // lines between the cells
  put(new THREE.BoxGeometry(0.025, 0.012, 1.56), materials.white, 0, 1.125, 0.06);
  put(roundedBox(1.34, 0.1, 1.5, 0.04, 1), materials.accentMars, 0, 0.84, 0.05); // a stripe along both sides
  put(new THREE.BoxGeometry(1.34, 0.08, 0.5), materials.dark, 0, 0.7, -0.72);
  // Power unit at the back, with fins
  put(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 14), materials.dark, 0, 1.12, 1.05, Math.PI / 2.6);
  for (let fin = 0; fin < 4; fin++) put(new THREE.BoxGeometry(0.03, 0.5, 0.5), materials.metal, 0, 1.12, 1.05, Math.PI / 2.6, (fin * Math.PI) / 4);
  // Mast and camera head
  put(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 10), materials.white, 0.42, 1.55, -0.68);
  put(new THREE.BoxGeometry(0.46, 0.2, 0.24), materials.white, 0.42, 2.06, -0.7);
  for (const eye of [-0.1, 0.1]) put(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12), materials.dark, 0.42 + eye, 2.06, -0.84, Math.PI / 2);
  // Dish
  put(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 20), materials.white, -0.38, 1.22, 0.25, 0.5, 0, 0.3);
  put(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), materials.metal, -0.38, 1.12, 0.25);
  // Headlights, and the arm folded at the front
  for (const side of [-0.4, 0.4]) put(new THREE.SphereGeometry(0.08, 10, 8), materials.roverLamp, side, 0.82, -0.95);
  put(new THREE.BoxGeometry(0.08, 0.08, 0.7), materials.metal, -0.35, 0.82, -1.1);
  put(new THREE.BoxGeometry(0.2, 0.18, 0.2), materials.white, -0.35, 0.82, -1.45);
  addTheWheels(rover, materials, put, shapes);
  rover.userData.shapes = shapes;
  return rover;
}
