// Getting the 3D journey world ready to draw before its first frame. A graphics card has to
// prepare a small program (a "shader") for every kind of surface before it can draw it, and that
// can freeze the page for a moment. So everything is prepared here first, a step at a time with a
// moment for the page in between: the scene's programs, the pictures sent to the card, the soft
// corners' own programs, then tiny practice drawings that finish the job.

import * as THREE from '../../../../outside-libraries/three.js';
import { giveTheBrowserAMoment } from '../../../shared/browser-words.js';

/** Draw the scene once into a tiny practice picture (32 by 32 dots), with `paint` over everything if given. */
function practiceDrawing(stage, tiny, paint = null) {
  stage.renderer.setRenderTarget(tiny);
  stage.scene.overrideMaterial = paint;
  stage.renderer.render(stage.scene, stage.camera);
  stage.scene.overrideMaterial = null;
  stage.renderer.setRenderTarget(null);
}

/** The soft corners have programs of their own (and a "which way it faces" version of everything): prepare those. */
async function prepareTheSoftCorners(stage) {
  const { renderer, scene, camera, composer, softCorners } = stage;
  const practice = new THREE.Scene();
  const square = new THREE.PlaneGeometry(2, 2);
  for (const pass of composer.passes) {
    for (const part of Object.values(pass)) if (part?.isMaterial) practice.add(Object.assign(new THREE.Mesh(square, part), { frustumCulled: false }));
  }
  await renderer.compileAsync(practice, camera).catch(() => {});
  scene.overrideMaterial = softCorners.normalMaterial;
  await renderer.compileAsync(scene, camera).catch(() => {});
  scene.overrideMaterial = null;
  square.dispose();
}

/**
 * Prepare everything. `buildings` is the group of buildings, drawn in its own practice step so no
 * single step keeps the page busy for long; `pictures` are the textures to send to the card now.
 */
export async function warmUpTheWorld(stage, { buildings, pictures, aim }) {
  const { renderer, scene, camera, composer, softCorners } = stage;
  await giveTheBrowserAMoment();
  aim();
  await renderer.compileAsync?.(scene, camera).catch(() => {});
  for (const picture of pictures) renderer.initTexture(picture);
  if (!composer || !renderer.compileAsync) return;
  await prepareTheSoftCorners(stage);
  aim();
  const tiny = new THREE.WebGLRenderTarget(32, 32);
  await giveTheBrowserAMoment();
  buildings.visible = false; // the ground, road and pads first
  practiceDrawing(stage, tiny);
  buildings.visible = true;
  await giveTheBrowserAMoment();
  practiceDrawing(stage, tiny);
  await giveTheBrowserAMoment();
  practiceDrawing(stage, tiny, softCorners.normalMaterial);
  tiny.dispose();
  await giveTheBrowserAMoment();
  composer.setSize(32, 32);
  composer.render();
  await giveTheBrowserAMoment();
}
