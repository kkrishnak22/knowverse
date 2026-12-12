// The stage of the memory picture (./memory-picture.js): the drawing machine (three.js calls it the
// renderer), the scene, its lights and floor grid, and a camera that looks down at the platforms
// from an angle the student can turn.
//
//   const stage = makeTheMemoryStage(where)
//   stage.fitTheScreen()   stage.aimTheCamera(aim, view)   stage.draw()
//   stage.hoverTextAt(point, touchable) → the hover text of the piece under a point, or ''
//   stage.throwAway()
// aim is { x, z, span } (what to look at and how much of it to fit); view is { yaw, pitch, zoom }.

import * as THREE from '../../../outside-libraries/three.js';
import { putInside, removeFromPage } from '../../shared/browser-words.js';
import { screenSharpness, visibleWidthOf, visibleHeightOf } from '../../shared/screen-words.js';

const CAMERA_DISTANCE = 20;

function makeTheDrawingMachine(where) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(screenSharpness());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  putInside(where, renderer.domElement);
  return renderer;
}

/** A soft sky light, a sun from the front left that casts shadows, and a cool light from behind. */
function lightTheScene(scene) {
  scene.add(new THREE.HemisphereLight('#cfd8ff', '#0b0e17', 1.4));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.position.set(-6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
  const backLight = new THREE.DirectionalLight('#7c9cff', 0.9);
  backLight.position.set(8, 4, -6);
  scene.add(sun, backLight);
}

function makeTheFloorGrid() {
  const grid = new THREE.GridHelper(30, 60, '#1c2236', '#121624');
  grid.position.y = -0.2;
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  return grid;
}

export function makeTheMemoryStage(where) {
  const renderer = makeTheDrawingMachine(where);
  const canvas = renderer.domElement;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const grid = makeTheFloorGrid();
  const finder = new THREE.Raycaster();
  let screenShape = 1.5; // width ÷ height
  lightTheScene(scene);
  scene.add(grid);
  return {
    scene,
    canvas,
    fitTheScreen() {
      const width = visibleWidthOf(where) || 600;
      const height = visibleHeightOf(where) || 400;
      renderer.setSize(width, height, false);
      screenShape = width / height;
    },
    /** Fit `aim.span` across a wide screen (or a little more on a narrow one), seen from yaw and pitch. */
    aimTheCamera(aim, { yaw, pitch, zoom }) {
      const span = aim.span / zoom;
      const halfHeight = screenShape > 1.6 ? span / 2 : (span / 2) * (1.6 / screenShape);
      Object.assign(camera, { left: -halfHeight * screenShape, right: halfHeight * screenShape, top: halfHeight, bottom: -halfHeight });
      camera.updateProjectionMatrix();
      const level = Math.cos(pitch) * CAMERA_DISTANCE;
      camera.position.set(aim.x + Math.sin(yaw) * level, Math.sin(pitch) * CAMERA_DISTANCE, aim.z + Math.cos(yaw) * level);
      camera.lookAt(aim.x, 0, aim.z);
    },
    draw: () => renderer.render(scene, camera),
    hoverTextAt(point, touchable) {
      const across = new THREE.Vector2((point.x / visibleWidthOf(canvas)) * 2 - 1, -(point.y / visibleHeightOf(canvas)) * 2 + 1);
      finder.setFromCamera(across, camera);
      let found = finder.intersectObjects(touchable, true)[0]?.object;
      while (found && !found.userData.tip) found = found.parent;
      return found?.userData.tip || '';
    },
    throwAway() {
      grid.geometry.dispose();
      grid.material.dispose();
      renderer.dispose();
      removeFromPage(canvas);
    },
  };
}
