// The stage of the 3D journey world: the drawing machine (three.js calls it the renderer), the
// scene everything stands in, the camera, the sun and the softer lights, and on wide screens the
// soft darkening in corners (ambient occlusion). Also the day the map is lit with and the dusk a
// story films in.

import * as THREE from '../../../../outside-libraries/three.js';
import { setTheLooks } from '../../../shared/browser-words.js';
import { screenSharpness, visibleWidthOf } from '../../../shared/screen-words.js';
import { COLOURS, VIEW, LENS_DISTANCE } from './look.js';
import { skyLight } from './surface-pictures.js';

export const SHADOW_SHARPNESS = 2048; // 4096 looked crisper but cost 267 ms to prepare and dropped frames while moving
export const MAP_SHADOW_SPAN = 96; // metres: the shadow box's width over the map (wide enough for the zoomed-out view)
const WIDE_ENOUGH_FOR_SOFT_CORNERS = 700; // pixels: a phone keeps the plain picture, for speed

function makeTheDrawingMachine(where) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(screenSharpness());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  setTheLooks(renderer.domElement, 'jw-canvas');
  where.append(renderer.domElement);
  return renderer;
}

/** Soft darkening where things meet (three.js's screen-space pass), drawn after the scene. */
function makeTheSoftCorners(renderer, scene, camera) {
  const composer = new THREE.EffectComposer(renderer);
  composer.addPass(new THREE.RenderPass(scene, camera));
  const softCorners = new THREE.SSAOPass(scene, camera, 1, 1);
  // Distances are shares of the camera's depth range: about 0.06 m to 6 m here.
  softCorners.kernelRadius = 3;
  softCorners.minDistance = 0.0002;
  softCorners.maxDistance = 0.02;
  composer.addPass(softCorners);
  composer.addPass(new THREE.OutputPass());
  return { composer, softCorners };
}

function makeTheSun() {
  const sun = new THREE.DirectionalLight('#ffe4bd', 3.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SHARPNESS, SHADOW_SHARPNESS);
  const half = MAP_SHADOW_SPAN / 2;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 180 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 1.1;
  return sun;
}

/** Everything the stage is made of. `composer` is null on narrow screens. */
export function setUpTheStage(where) {
  const renderer = makeTheDrawingMachine(where);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLOURS.sky);
  // No fog to see on the map: the cities stay crisp to the edge. The fog is there from the start,
  // out of reach, because shaders only take fog in when they are prepared; a story pulls it in at dusk.
  scene.fog = new THREE.Fog(COLOURS.sky, 1e5, 2e5);
  scene.environment = skyLight(renderer);
  scene.environmentIntensity = 0.3;
  const camera = new THREE.PerspectiveCamera(VIEW.lens, 1, 2, 170 * LENS_DISTANCE);
  const { composer = null, softCorners = null } = visibleWidthOf(where) >= WIDE_ENOUGH_FOR_SOFT_CORNERS ? makeTheSoftCorners(renderer, scene, camera) : {};

  const sun = makeTheSun();
  // Warm against cool gives depth: the shadow sides pick up blue, the lit sides stay warm.
  const coolFill = new THREE.DirectionalLight('#7a95ff', 1.2);
  coolFill.position.set(24, 16, -18);
  const skyAndGround = new THREE.HemisphereLight('#bfd0ff', '#9a7353', 0.28);
  scene.add(sun, sun.target, coolFill, skyAndGround);
  const sunFromTheMap = new THREE.Vector3(-30, 36, 26);

  const day = { sky: new THREE.Color(COLOURS.sky), sun: sun.intensity, sunColour: sun.color.clone(), fill: coolFill.intensity, skyAndGround: skyAndGround.intensity, skyLight: 0.3, sunFrom: sunFromTheMap };
  const dusk = { sky: new THREE.Color('#121a2c'), sun: 1.1, sunColour: new THREE.Color('#ffb27a'), fill: 0.9, skyAndGround: 0.12, skyLight: 0.12, sunFrom: new THREE.Vector3(-34, 13, 22) };
  return {
    renderer, scene, camera, composer, softCorners, sun, coolFill, skyAndGround, day, dusk,
    sunFrom: sunFromTheMap.clone(), // lowered at dusk while a story films
    shadowSpan: MAP_SHADOW_SPAN, // a story tightens it around its set (crisper shadows)
  };
}

/** Draw one picture: through the soft corners when there are any. */
export function drawThePicture(stage) {
  if (stage.composer) stage.composer.render();
  else stage.renderer.render(stage.scene, stage.camera);
}
