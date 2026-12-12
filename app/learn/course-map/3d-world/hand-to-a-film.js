// Handing the 3D journey world to a story (../../story-films/play-a-film.js). The still lesson scenes hide, the map's
// rover steps out of the picture, input pauses, and the story gets a group placed like the
// lesson's plot (+x along the road, +z towards it, 1 unit ≈ 1.7 m) to build its cast in. It can
// aim the camera anywhere, light the world for a film (day to dusk), hide the map to play on a set
// of its own, let bright things glow, and tighten the shadows around its set. end() gives
// everything back and frees what the story built.

import * as THREE from '../../../../outside-libraries/three.js';
import { MAP_SHADOW_SPAN } from './stage.js';

const NEAREST_ON_THE_MAP = 2; // metres: the camera's nearest sight on the map
const NEAREST_IN_A_FILM = 0.3; // close-ups come within a metre of the cast

/** Mix two numbers: 0 gives the first, 1 the second. */
const mix = (from, to, share) => from + (to - from) * share;

/** The film's light, 0 the map's day and 1 dusk (or the story's own `look` on a set of its own). */
function lightTheWorld(stage, share, look) {
  const { scene, sun, coolFill, skyAndGround, day, dusk } = stage;
  const to = look ? { ...dusk, ...look, sky: new THREE.Color(look.sky ?? dusk.sky), sunColour: new THREE.Color(look.sunColour ?? dusk.sunColour), sunFrom: look.sunFrom ? new THREE.Vector3(...look.sunFrom) : dusk.sunFrom } : dusk;
  const [near, far] = look?.fog ?? [28, 75];
  scene.background.copy(day.sky).lerp(to.sky, share);
  scene.fog.color.copy(scene.background);
  scene.fog.near = share ? near / share : 1e5; // out of reach in the day
  scene.fog.far = share ? far / share : 2e5;
  sun.intensity = mix(day.sun, to.sun, share);
  sun.color.copy(day.sunColour).lerp(to.sunColour, share);
  coolFill.intensity = mix(day.fill, to.fill, share);
  skyAndGround.intensity = mix(day.skyAndGround, to.skyAndGround, share);
  scene.environmentIntensity = mix(day.skyLight, to.skyLight, share);
  stage.sunFrom.copy(day.sunFrom).lerp(to.sunFrom, share);
}

/** Bright, glowing things shine (a bloom pass before the last step), or stop shining. */
function letThingsGlow(stage, on, screen) {
  if (on && !stage.bloom) {
    stage.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(screen.width, screen.height), 0.45, 0.35, 0.96); // only what truly glows
    if (!stage.composer) {
      stage.composerIsTheStorys = true;
      stage.composer = new THREE.EffectComposer(stage.renderer);
      stage.composer.addPass(new THREE.RenderPass(stage.scene, stage.camera));
      stage.composer.addPass(new THREE.OutputPass());
    }
    stage.composer.insertPass(stage.bloom, stage.composer.passes.length - 1); // before the colours are finished
    stage.composer.setPixelRatio(stage.renderer.getPixelRatio());
    stage.composer.setSize(screen.width, screen.height);
  } else if (!on && stage.bloom) {
    stage.composer.removePass(stage.bloom);
    stage.bloom.dispose();
    stage.bloom = null;
    if (stage.composerIsTheStorys) {
      stage.composer.dispose();
      stage.composer = null;
      stage.composerIsTheStorys = false;
    }
  }
}

/** Fit the sun's shadow box to `span` metres around what the camera looks at. */
function fitTheShadows(stage, span) {
  stage.shadowSpan = span;
  Object.assign(stage.sun.shadow.camera, { left: -span / 2, right: span / 2, top: span / 2, bottom: -span / 2 });
  stage.sun.shadow.camera.updateProjectionMatrix();
}

/** Throw away the shapes and paints a story built (never the map's own materials). */
function throwAwayWhatTheStoryBuilt(plot, materials) {
  const theMaps = new Set(Object.values(materials));
  plot.traverse((thing) => {
    if (!thing.isMesh) return;
    thing.geometry.dispose();
    if (!theMaps.has(thing.material)) {
      thing.material.map?.dispose();
      thing.material.dispose();
    }
  });
}

/**
 * Give the world to a story on lesson scene `place` (an anchor { x, z, turn, scale }). `world` is
 * { stage, view, materials, lessonScenes, rover, screen, drawAgain }. Gives back the story's handle.
 */
export function handTheWorldToAStory(world, place) {
  const { stage, view, materials, lessonScenes, rover, screen, drawAgain } = world;
  const plot = new THREE.Group();
  plot.position.set(place.x, 0, place.z);
  plot.rotation.y = place.turn;
  plot.scale.setScalar(place.scale);
  stage.scene.add(plot);
  plot.updateMatrixWorld(true);
  lessonScenes.group.visible = false;
  rover.visible = false; // the map's own rover stays out of the film
  stage.camera.near = NEAREST_IN_A_FILM;
  stage.camera.updateProjectionMatrix();
  view.stop();
  view.shot = view.mapShot();
  let hidden = null; // what hideTheMap() hid

  const handle = {
    plot,
    materials,
    mapView: view.mapShot,
    drawAgain,
    /** A point on the plot, where it is on the map. */
    whereOnTheMap: (x, y, z) => plot.localToWorld(new THREE.Vector3(x, y, z)),
    /** Aim the camera: { pos, look } on the map, fov in degrees, offset 0–1 (how much the panels move the picture). */
    aimTheCamera({ pos, look, fov, offset }) {
      view.shot.pos.copy(pos);
      view.shot.look.copy(look);
      view.shot.fov = fov;
      view.shot.offset = offset;
      drawAgain();
    },
    /** 0 is the map's day, 1 dusk; `look` gives a set its own: { sky, fog: [near, far], sun, sunColour, sunFrom: [x, y, z], fill, skyAndGround, skyLight }. */
    lightForTheFilm(share, look = null) {
      lightTheWorld(stage, share, look);
      drawAgain();
    },
    /** Hide the whole map (roads, buildings, ground) for a set of the story's own; false shows it again. The lights stay. */
    hideTheMap(on) {
      if (on && !hidden) {
        hidden = stage.scene.children.filter((thing) => thing !== plot && !thing.isLight && thing !== stage.sun.target && thing.visible);
        hidden.forEach((thing) => (thing.visible = false));
      } else if (!on && hidden) {
        hidden.forEach((thing) => (thing.visible = true));
        hidden = null;
      }
      drawAgain();
    },
    letBrightThingsGlow(on) {
      letThingsGlow(stage, on, screen);
      drawAgain();
    },
    fitTheShadowsTo(span = MAP_SHADOW_SPAN) {
      fitTheShadows(stage, span);
      drawAgain();
    },
    end() {
      if (!view.shot) return;
      handle.hideTheMap(false);
      handle.lightForTheFilm(0);
      handle.letBrightThingsGlow(false);
      handle.fitTheShadowsTo(MAP_SHADOW_SPAN);
      plot.removeFromParent();
      throwAwayWhatTheStoryBuilt(plot, materials);
      view.shot = null;
      stage.camera.near = NEAREST_ON_THE_MAP;
      stage.camera.updateProjectionMatrix();
      lessonScenes.group.visible = true;
      rover.visible = true;
      world.whenTheStoryEnds?.();
      drawAgain();
    },
  };
  return handle;
}
