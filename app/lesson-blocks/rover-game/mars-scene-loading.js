// Getting the Mars scene ready: textures, the landscape (built in the background), compiling the
// pictures before the first frame, the real rover model, and putting everything away at the end.
// Methods of MarsScene (mars-scene-3d.js), attached to it there.

import * as THREE from '../../../outside-libraries/three.js';
import { terrainData } from './mars-landscape-heights.js';
import { loadRoverModel } from './load-the-rover-model.js';

export const LOADING = {
  /**
   * A texture whose image decodes off the main thread (ImageBitmap) and is uploaded to the
   * graphics card by _tick, one per frame, so a dozen 2k images never land in the same frame.
   */
  _tex(url, repeat = 1, srgb = false) {
    const t = new THREE.Texture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 16;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.flipY = false; // the bitmap is flipped while decoding instead
    this.textureLoads.push(new Promise((resolve) => {
      new THREE.ImageBitmapLoader()
        .setOptions({ imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
        .load(url, (bitmap) => {
          t.image = bitmap;
          this.uploadQueue.push(t);
          this.wake();
          resolve();
        }, undefined, () => {
          console.warn(`Texture could not load: ${url}`);
          resolve();
        });
    }));
    return t;
  },

  /** Resolves when every queued texture is on the graphics card. */
  _uploadsDone() {
    return new Promise((resolve) => {
      const check = () => (this.disposed || !this.uploadQueue.length ? resolve() : (this.wake(), setTimeout(check, 32)));
      check();
    });
  },

  /** The background thread that builds terrain; falls back to this thread where module workers are missing. */
  _startTerrainWorker() {
    this.terrainWaiting = new Map(); // grid size → resolve
    try {
      this.worker = new Worker(new URL('./build-landscape-in-background.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }) => this.terrainWaiting.get(data.n)?.(data);
      this.worker.onerror = (e) => {
        console.warn('Terrain worker failed; building on the main thread.', e.message);
        this.worker = null;
        for (const [n, resolve] of this.terrainWaiting) resolve(terrainData(n));
      };
    } catch {
      this.worker = null;
    }
  },

  /** terrainData(n), computed once per grid size (in the background when possible). */
  _terrain(n) {
    if (!this.terrainJobs.has(n)) {
      this.terrainJobs.set(n, new Promise((resolve) => {
        if (!this.worker) return resolve(terrainData(n));
        this.terrainWaiting.set(n, resolve);
        this.worker.postMessage({ n });
      }));
    }
    return this.terrainJobs.get(n);
  },

  /**
   * Compile every material in the background, including those of objects that start hidden (the
   * scanner beam, the prediction ring): compileAsync skips hidden objects, which would then compile
   * on the spot the first time they appear. compile() gathers materials synchronously, so the
   * objects are only shown for the duration of that call, never drawn.
   */
  async _compileAll() {
    if (!this.renderer.compileAsync) return;
    const hidden = [];
    this.scene.traverse((o) => {
      if (!o.visible && !o.isLight) (hidden.push(o), (o.visible = true));
    });
    const done = this.renderer.compileAsync(this.scene, this.camera);
    for (const o of hidden) o.visible = false;
    await done.catch(() => {});
  },

  /**
   * Compile the post-processing shaders (bloom, grade, output) in the background as well: they are
   * not part of the scene, so without this they compile on the spot in the first frame (~0.5 s).
   */
  async _compilePasses() {
    if (!this.renderer.compileAsync || !this.composer) return;
    const mats = new Set();
    for (const pass of this.composer.passes) {
      for (const v of Object.values(pass)) [v].flat().forEach((m) => m?.isMaterial && mats.add(m));
      if (pass.material?.isMaterial) mats.add(pass.material);
    }
    const holder = new THREE.Scene();
    const quad = new THREE.PlaneGeometry(1, 1);
    for (const m of mats) holder.add(new THREE.Mesh(quad, m));
    await this.renderer.compileAsync(holder, this.camera).catch(() => {});
    quad.dispose();
  },

  /** Build the landscapes for other grid sizes ahead of time, so changing mission never waits. */
  prefetch(sizes) {
    for (const n of new Set(sizes)) this._terrain(n);
  },

  /**
   * Resolves once the first view is fully prepared: terrain built, textures on the graphics card,
   * shaders compiled. Until then the game shows its loading picture, so nothing stutters on screen.
   */
  whenReady() {
    this._ready ??= (async () => {
      await this._terrain(this.m.n);
      await Promise.all(this.textureLoads);
      await this._uploadsDone();
      await this._compileAll();
      await this._compilePasses();
      this._shadowsDirty = true;
      this.revealed = true; // start drawing
      this.wake();
    })();
    return this._ready;
  },

  /**
   * Compile every shader the game will need (wheel tracks, dust puffs, sparks) in the background,
   * so the first run does not freeze for half a second while the browser prepares them.
   */
  _warmUp() {
    if (this.warmed || !this.renderer.compileAsync) return;
    this.warmed = true;
    const extras = new THREE.Scene();
    const probe = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), this.trackMat);
    extras.add(probe);
    Promise.all([this.renderer.compileAsync(this.scene, this.camera), this.renderer.compileAsync(extras, this.camera, this.scene)])
      .catch(() => {}) // a failed warm-up only means the first run compiles as before
      .finally(() => probe.geometry.dispose());
  },

  _disposeObject(obj) {
    obj.traverse((o) => {
      if (o.userData.shared) return; // shared parts (contact shadows) are released in dispose()
      o.geometry?.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const mat of mats) {
        for (const key of ['map', 'normalMap']) if (mat[key] && !Object.values(this.textures).includes(mat[key])) mat[key].dispose();
        mat.userData.textures?.forEach((t) => t.dispose());
        mat.dispose();
      }
    });
  },

  /** Load NASA's public-domain Perseverance GLB, replacing the coded fallback once ready. */
  async _loadRealRover() {
    try {
      const model = await loadRoverModel(); // app/lesson-blocks/rover-game/load-the-rover-model.js: scaled, grounded, small textures
      if (this.disposed) return this._disposeObject(model);
      // Swap out the fallback meshes inside rover.body while keeping scanBeam & root transform.
      const keep = new Set([this.rover.scanBeam]);
      for (const child of [...this.rover.body.children]) {
        if (!keep.has(child)) child.visible = false;
      }
      for (const w of this.rover.wheels) w.mesh.visible = false;
      // Prepare it before it appears: compile its materials, then upload its textures one per frame.
      await this.renderer.compileAsync?.(model, this.camera, this.scene).catch(() => {});
      const textures = model.userData.textures;
      if (this.disposed) return this._disposeObject(model);
      this.uploadQueue.push(...textures);
      await this._uploadsDone();
      if (this.disposed) return this._disposeObject(model);
      this.rover.body.add(model);
      this._shadowsDirty = true;
      this.wake();
    } catch (err) {
      // Keep the coded rover, but say why: a silent failure here once cost every visitor a
      // wasted 5 MB download without anyone noticing.
      console.warn('Rover model could not load; using the built-in rover.', err);
    }
  },

  dispose() {
    this.disposed = true;
    this.worker?.terminate();
    this.ticker?.remove();
    this.ticker = null;
    this.listeners.abort();
    this.ro.disconnect();
    clearTimeout(this._resizeTimer);
    this.io.disconnect();
    this.anims.length = 0;
    this._disposeObject(this.scene);
    for (const t of Object.values(this.textures)) t.dispose();
    this.contactMat.map.dispose();
    this.contactMat.dispose();
    this.contactGeo.dispose();
    this.chevronGeo.dispose();
    this.pathMat.dispose();
    this.pathArrowMat.dispose();
    this.pathBadMat.dispose();
    this.envMap.dispose();
    this.ssao?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  },
};
