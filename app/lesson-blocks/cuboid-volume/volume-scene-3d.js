// Lazy-loaded Three.js 3D renderer for kv-cuboid-volume.
// Uses a single InstancedMesh for all unit cubes and a single batched LineSegments buffer
// for box wireframes & face subdivisions, resting cleanly in frameLoop whenever idle.

import * as THREE from '../../../outside-libraries/three.js';
import { putInside, removeFromPage, setSetting } from '../../shared/browser-words.js';
import { whenPointed, whenTheSizeChanges, screenSharpness, visibleWidthOf, visibleHeightOf, theUserWantsLessMotion } from '../../shared/screen-words.js';
import { frameLoop, MOVING, RESTING } from '../../shared/motion/frame-loop.js';
import { keepBetween, shareOfTheWayThisFrame, Glide } from '../../shared/motion/map-camera.js';
import { MAX_CUBES, MAX_LINE_VERTICES, fillPackGeometry, fillScaleGeometry, fillCapacityGeometry } from './volume-grid-3d.js';

const TURN_PER_PIXEL = 0.01;

function createSceneObjects() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 560 / 440, 0.1, 120);
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.92);
  keyLight.position.set(7, 11, 8);
  const rimLight = new THREE.DirectionalLight(0x94a3b8, 0.35);
  rimLight.position.set(-6, -4, -6);
  const grid = new THREE.GridHelper(22, 22, 0x334155, 0x1e293b);
  grid.position.y = -4.2;
  scene.add(new THREE.AmbientLight(0xffffff, 0.85), keyLight, rimLight, grid);

  const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
  const cubeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.08 });
  const cubeMesh = new THREE.InstancedMesh(cubeGeo, cubeMat, MAX_CUBES);
  cubeMesh.setColorAt(0, new THREE.Color(0x2dd4bf));
  cubeMesh.count = 0;

  const wireGeo = new THREE.BufferGeometry();
  const wirePositions = new Float32Array(MAX_LINE_VERTICES * 3);
  wireGeo.setAttribute('position', new THREE.BufferAttribute(wirePositions, 3));
  wireGeo.setDrawRange(0, 0);
  const wireMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72 });
  const wireLines = new THREE.LineSegments(wireGeo, wireMat);

  const liquidMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf, transparent: true, opacity: 0.52, roughness: 0.25, metalness: 0.05, depthWrite: false,
  });
  const liquidMesh = new THREE.Mesh(cubeGeo, liquidMat);
  liquidMesh.visible = false;

  scene.add(cubeMesh, wireLines, liquidMesh);
  return { scene, camera, cubeGeo, cubeMat, cubeMesh, wireGeo, wireMat, wirePositions, wireLines, liquidMat, liquidMesh, grid };
}

function attachOrbitPointer(canvas, runtime, onRotate) {
  let lastPoint = null;
  return whenPointed(canvas, {
    press: (pt) => {
      runtime.dragging = true;
      lastPoint = pt;
      runtime.glide.stop();
    },
    move: (pt) => {
      if (!runtime.dragging || !lastPoint) return;
      runtime.state.view.turn += (pt.x - lastPoint.x) * TURN_PER_PIXEL;
      runtime.state.view.tilt = keepBetween(runtime.state.view.tilt + (pt.y - lastPoint.y) * TURN_PER_PIXEL, -1.2, 1.2);
      runtime.glide.followThePointer(pt.x, pt.y, pt.time);
      lastPoint = pt;
      runtime.needsRender = true;
      runtime.drawing?.wake();
      onRotate?.();
    },
    lift: (pt) => {
      runtime.dragging = false;
      lastPoint = null;
      if (!theUserWantsLessMotion() && runtime.glide.letGo(pt.time)) runtime.drawing?.wake();
    },
  });
}

function stepSceneFrame(runtime, parts, renderer, updateBuffers, onRotate, timePassed) {
  let active = runtime.needsRender;
  runtime.needsRender = false;
  const targetExplode = runtime.state.mode === 'pack' && runtime.state.exploded ? 1 : 0;

  if (Math.abs(targetExplode - runtime.explodeAmount) > 0.004) {
    if (theUserWantsLessMotion()) runtime.explodeAmount = targetExplode;
    else runtime.explodeAmount += (targetExplode - runtime.explodeAmount) * shareOfTheWayThisFrame(timePassed, 110);
    if (Math.abs(targetExplode - runtime.explodeAmount) <= 0.004) runtime.explodeAmount = targetExplode;
    else active = true;
    updateBuffers();
  }

  if (runtime.glide.isGliding) {
    const { across, down } = runtime.glide.moveFor(timePassed);
    runtime.state.view.turn += across * TURN_PER_PIXEL;
    runtime.state.view.tilt = keepBetween(runtime.state.view.tilt + down * TURN_PER_PIXEL, -1.2, 1.2);
    onRotate?.();
    active = true;
  }

  if (!active && !runtime.dragging) return RESTING;
  const { turn, tilt } = runtime.state.view;
  parts.camera.position.set(
    runtime.cameraDistance * Math.cos(tilt) * Math.sin(turn),
    runtime.cameraDistance * Math.sin(tilt),
    runtime.cameraDistance * Math.cos(tilt) * Math.cos(turn),
  );
  parts.camera.lookAt(0, 0, 0);
  renderer.render(parts.scene, parts.camera);
  return runtime.dragging || runtime.glide.isGliding || Math.abs(targetExplode - runtime.explodeAmount) > 0.004 ? MOVING : RESTING;
}

/** Mount the Three.js 3D stage inside `stage`. Returns `{ render, dispose }`. */
export function mountVolumeScene3D(stage, initialState, { label, onRotate } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(screenSharpness());
  renderer.domElement.className = 'kvv-canvas';
  setSetting(renderer.domElement, 'role', 'img');
  setSetting(renderer.domElement, 'aria-label', label || 'Interactive 3D cuboid volume');

  const parts = createSceneObjects();
  const runtime = {
    state: initialState,
    explodeAmount: initialState.exploded ? 1 : 0,
    cameraDistance: 12,
    needsRender: true,
    dragging: false,
    glide: new Glide({ friction: 200 }),
    drawing: null,
  };

  function updateBuffers() {
    parts.liquidMesh.visible = false;
    const wireCoords = [];
    const info = runtime.state.mode === 'scale'
      ? fillScaleGeometry(parts.cubeMesh, wireCoords, runtime.state)
      : runtime.state.mode === 'capacity'
        ? fillCapacityGeometry(parts.cubeMesh, parts.liquidMesh, wireCoords, runtime.state)
        : fillPackGeometry(parts.cubeMesh, wireCoords, runtime.state, runtime.explodeAmount);
    runtime.cameraDistance = info.cameraDistance;
    parts.cubeMesh.instanceMatrix.needsUpdate = true;
    if (parts.cubeMesh.instanceColor) parts.cubeMesh.instanceColor.needsUpdate = true;
    const count = Math.min(wireCoords.length, parts.wirePositions.length);
    for (let i = 0; i < count; i++) parts.wirePositions[i] = wireCoords[i];
    parts.wireGeo.attributes.position.needsUpdate = true;
    parts.wireGeo.setDrawRange(0, Math.floor(count / 3));
  }

  function resize() {
    const width = Math.max(240, visibleWidthOf(stage));
    const height = Math.max(180, visibleHeightOf(stage));
    renderer.setSize(width, height, false);
    parts.camera.aspect = width / height;
    parts.camera.updateProjectionMatrix();
    runtime.needsRender = true;
    runtime.drawing?.wake();
  }

  runtime.drawing = frameLoop.add((timePassed) => stepSceneFrame(runtime, parts, renderer, updateBuffers, onRotate, timePassed));
  const stopPointer = attachOrbitPointer(renderer.domElement, runtime, onRotate);
  const stopResize = whenTheSizeChanges(stage, resize);
  putInside(stage, renderer.domElement);
  updateBuffers();
  resize();

  return {
    render(nextState = runtime.state) {
      runtime.state = nextState;
      if (theUserWantsLessMotion()) runtime.explodeAmount = runtime.state.mode === 'pack' && runtime.state.exploded ? 1 : 0;
      updateBuffers();
      runtime.needsRender = true;
      runtime.drawing.wake();
    },
    dispose() {
      stopPointer();
      stopResize();
      runtime.drawing.remove();
      parts.cubeGeo.dispose();
      parts.cubeMat.dispose();
      parts.wireGeo.dispose();
      parts.wireMat.dispose();
      parts.liquidMat.dispose();
      parts.grid.geometry.dispose();
      parts.grid.material.dispose();
      renderer.dispose();
      removeFromPage(renderer.domElement);
    },
  };
}
