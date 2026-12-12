// The Mars scene of the rover game: a hazy butterscotch Martian day over a generated landscape,
// NASA's Perseverance model, rocks, a rock sample and a goal flag. Shapes are generated in code;
// surfaces use scanned CC0 textures from media/mars-ground-pictures/ (see CREDITS.md there). Nothing here loads
// until the player presses Play.
//
// Rendering follows docs/code-rules.md: it is driven by the shared frame loop, draws at full
// rate only while something moves, drops to a low rate for ambient motion (dust, flag, crystals),
// and stops completely when off screen or when the tab is hidden.
//
// The scene is one class, MarsScene, spread over files by job: this file builds it and sets up a
// mission; mars-scene-loading.js, -camera.js, -path.js, -motion.js, -ground-pieces.js and -effects.js
// hold the rest of its methods. The things in it are made in mars-ground-look.js, mars-sky.js,
// mars-rover-rocks-and-flag.js and mars-particles.js.

import * as THREE from '../../../outside-libraries/three.js';
import { frameLoop } from '../../shared/motion/frame-loop.js';
import { TILE, makeHeight, terrainData } from './mars-landscape-heights.js';
import { QUALITY, QUALITY_KEY } from './automatic-picture-quality.js';
import { COLORS, SUN, noise } from './mars-sun-and-colours.js';
import { FILMIC_SHADER, buildTerrain, glowTexture, normalTexture, terrainMaterial } from './mars-ground-look.js';
import { buildSky } from './mars-sky.js';
import { buildFlag, buildPhobos, buildRover, buildSample } from './mars-rover-rocks-and-flag.js';
import { Particles } from './mars-particles.js';
import { LOADING } from './mars-scene-loading.js';
import { CAMERA } from './mars-scene-camera.js';
import { PATH } from './mars-scene-path.js';
import { MOTION } from './mars-scene-motion.js';
import { GROUND_PIECES } from './mars-scene-ground-pieces.js';
import { EFFECTS } from './mars-scene-effects.js';

export class MarsScene {
  /**
   * @param {HTMLElement} host Element the canvas fills.
   * @param {{ onPick?: (tile: {x:number,y:number}) => void }} [opts]
   */
  constructor(host, opts = {}) {
    this.host = host;
    this.opts = opts;
    this.anims = [];
    this.visible = true;
    this.view = 'mission';
    this.follow = false; // Explain's follow shot (followRover)
    this.shake = 0;
    this.picking = false;
    this.listeners = new AbortController();
    this.uploadQueue = []; // textures waiting to go to the graphics card, one per frame (see _tick)
    this.textureLoads = []; // their downloads, so whenReady() can wait for them

    const renderer = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    try {
      this.quality = Math.min(QUALITY.length - 1, Math.max(0, Number(localStorage.getItem(QUALITY_KEY)) || 0));
    } catch {
      this.quality = 0;
    }
    this.qualityState = { level: this.quality, best: 0, smoothWindows: 0, probing: false };
    renderer.setPixelRatio(this._pixelRatio());
    // AgX keeps bright dust and the sun's halo natural instead of clipping them to flat orange.
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false; // redrawn only when something moves (see _tick)
    this._shadowsDirty = true;
    renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoft was removed in r18x (it warned and fell back to this)
    renderer.domElement.className = 'kvx-canvas';
    host.append(renderer.domElement);

    const scene = (this.scene = new THREE.Scene());
    // Aerial perspective: Mars's dusty air fades distance into the colour of the horizon.
    scene.fog = new THREE.FogExp2(COLORS.fog, 0.0085); // thick enough that far mesas fade, as in photos from Mars
    this.camera = new THREE.PerspectiveCamera(36, 1.4, 0.05, 900);
    this.cam = { az: 0.5, pol: 1.08, r: 14, tx: 0, tz: 0 };
    this.camGoal = { ...this.cam };

    // A soft dark disc under objects that touch the ground, so they look planted (contact shadow).
    this.contactGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.contactMat = new THREE.MeshBasicMaterial({ map: glowTexture('rgba(255,255,255,1)'), color: '#000000', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.textures = {
      glow: glowTexture(),
      foil: normalTexture(128, (u, v) => noise.tileFbm(u * 6, v * 6, 6, 4) * 1.4, 4),
      rockDiff: this._tex('./media/mars-ground-pictures/rock_diff.jpg', 2, true),
      rockNrm: this._tex('./media/mars-ground-pictures/rock_nrm.jpg', 2, false),
      rockRgh: this._tex('./media/mars-ground-pictures/rock_rgh.jpg', 2, false),
    };

    // Sky, Phobos, and image-based lighting rendered from the same sky so metal reflects Mars.
    const sky = buildSky();
    scene.add(sky, buildPhobos());
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(buildSky());
    this.envMap = pmrem.fromScene(envScene, 0.02).texture;
    pmrem.dispose();
    envScene.traverse((o) => (o.geometry?.dispose(), o.material?.dispose()));
    scene.environment = this.envMap;
    scene.environmentIntensity = 0.55; // light from the butterscotch sky itself

    const sun = (this.sun = new THREE.DirectionalLight('#ffd6a8', 4.4));
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.015;
    scene.add(sun, sun.target);
    // Cool sky fill above + warm terracotta bounce below for crisp dramatic contrast.
    const bounce = new THREE.DirectionalLight('#c86840', 0.42);
    bounce.position.set(-SUN.x * 20, 4, -SUN.z * 20);
    scene.add(bounce);
    scene.add(new THREE.HemisphereLight('#e7b38a', '#6e2e17', 0.5)); // sky fill is warm on Mars, never blue

    this.ambientDust = this._buildDust();
    this.windWisps = this._buildWisps();
    scene.add(this.ambientDust, this.windWisps);
    this.puffs = new Particles(220, THREE.NormalBlending, this.textures.glow);
    this.sparks = new Particles(260, THREE.AdditiveBlending, this.textures.glow);
    scene.add(this.puffs.points, this.sparks.points);

    this.rover = buildRover(this.textures);
    const headlight = new THREE.PointLight('#ffe5c4', 0.6, 2.4, 2);
    headlight.position.set(0, 0.42, -0.52);
    this.rover.body.add(headlight);
    scene.add(this.rover.root);
    this._loadRealRover();
    this.flag = buildFlag();
    scene.add(this.flag.group);
    this.sample = buildSample(this.textures.glow);
    scene.add(this.sample.group);

    this.worlds = new Map(); // grid size → landscape (terrain + scattered rocks)
    this.terrainMat = terrainMaterial((url, repeat, srgb) => this._tex(url, repeat, srgb));
    this.terrainJobs = new Map(); // grid size → Promise of terrainData()
    this._startTerrainWorker();
    this.missionGroup = new THREE.Group(); // rebuilt per mission: rocks and grid
    scene.add(this.missionGroup);
    this.tracks = new THREE.Group();
    scene.add(this.tracks);
    this.trackMat = new THREE.MeshStandardMaterial({ color: '#4a2416', roughness: 1, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.marker = this._buildMarker();
    scene.add(this.marker);
    this._buildPathParts();
    scene.add(this.pathGroup);

    this._bindInput();
    // Post-processing pipeline with hardware MSAA: Render -> subtle Bloom -> Crisp Grade -> AgX Output.
    const maxSamples = renderer.capabilities?.maxSamples || 0;
    const composerTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: Math.min(4, maxSamples),
    });
    this.composer = new THREE.EffectComposer(renderer, composerTarget);
    this.composer.addPass(new THREE.RenderPass(scene, this.camera));
    this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(1, 1), 0.10, 0.25, 0.96);
    this.composer.addPass(this.bloom);
    this.filmic = new THREE.ShaderPass(FILMIC_SHADER);
    this.composer.addPass(this.filmic);
    this.composer.addPass(new THREE.OutputPass());
    // Resize once a size change settles: an animated layout change (the notes column) would
    // otherwise rebuild the render buffers on every frame of it. The canvas stretches meanwhile.
    this.ro = new ResizeObserver(() => {
      clearTimeout(this._resizeTimer);
      this._resizeTimer = setTimeout(() => this.resize(), 90);
    });
    this.ro.observe(host);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.wake();
    });
    this.io.observe(host);
    this.bloom.enabled = QUALITY[this.quality].bloom;
    this.ticker = frameLoop.add((dt, now) => this._tick(dt, now));
    this.resize();
  }

  // ------------------------------------------------------------ mission setup

  setMission(m) {
    this.m = m;
    for (const o of [...this.missionGroup.children]) this._disposeObject(o);
    this.missionGroup.clear();
    // The landscape depends only on the grid size, so it is built once per size and reused.
    if (!this.worlds.has(m.n)) {
      this.heightAt = makeHeight(m.n); // cheap per point: used to stand things on the ground
      const world = new THREE.Group();
      world.userData.heightAt = this.heightAt;
      world.add(this._buildScatter(m.n), this._buildOutpost());
      this.worlds.set(m.n, world);
      this.scene.add(world);
      // The ground itself (148k vertices of noise) is built in a background thread.
      this._terrain(m.n).then((data) => {
        if (this.disposed) return;
        world.add(buildTerrain(data, this.terrainMat));
        this._shadowsDirty = true;
        this.wake();
      });
    }
    for (const [n, w] of this.worlds) w.visible = n === m.n;
    this.heightAt = this.worlds.get(m.n).userData.heightAt;
    this.missionGroup.add(this._buildGrid(m.n));
    this.missionGroup.add(this._buildRocks(m));
    this.gridMat.opacity = this.view === 'plan' ? 0.55 : 0.3;

    const span = (m.n * TILE) / 2 + 2.5;
    const sh = this.sun.shadow.camera;
    sh.left = sh.bottom = -span;
    sh.right = sh.top = span;
    sh.near = 1;
    sh.far = 60;
    sh.updateProjectionMatrix();
    this.sun.position.copy(SUN).multiplyScalar(30);
    this.sun.target.position.set(0, 0, 0);

    this.flag.group.position.copy(this.world(m.goal[0], m.goal[1]));
    this._shadowsDirty = true;
    this.reset();
    if (!this._introDone && this.view === 'mission') {
      this._introDone = true;
      const span = m.n * TILE;
      this.cam = { az: 0.22, pol: 1.34, r: span * 2.9, tx: 0, tz: 0 };
      this.setView(this.view, false);
    } else {
      this.setView(this.view, true);
    }
    this._warmUp();
    this.whenReady();
  }

  // ------------------------------------------------------------ loading without stalls

  /** World position of a tile centre, on the ground. */
  world(x, y) {
    const n = this.m.n;
    const wx = (x - (n - 1) / 2) * TILE;
    const wz = (y - (n - 1) / 2) * TILE;
    return new THREE.Vector3(wx, this.heightAt(wx, wz), wz);
  }

  reset() {
    const m = this.m;
    this.anims.length = 0;
    for (const t of [...this.tracks.children]) t.geometry.dispose();
    this.tracks.clear();
    const p = this.world(m.start[0], m.start[1]);
    this.yaw = -m.start[2] * (Math.PI / 2);
    this.rover.root.position.copy(p);
    this.rover.root.rotation.set(0, this.yaw, 0);
    this.rover.body.position.set(0, 0, 0);
    this.rover.body.rotation.set(0, 0, 0);
    this._setSampleShown(true);
    this.sample.group.scale.setScalar(1);
    this.sample.group.position.copy(this.world(m.sample[0], m.sample[1]));
    this.sample.light.intensity = 0.45;
    this.setPrediction(null);
    this._shadowsDirty = true;
    this.wake();
  }
}

Object.assign(MarsScene.prototype, LOADING, CAMERA, PATH, MOTION, GROUND_PIECES, EFFECTS);
