// Where the Mars scene's camera looks: the views, zooming, following the rover, and turning a click or
// tap into a tile.
// Methods of MarsScene (mars-scene-3d.js), attached to it there.

import * as THREE from '../../../outside-libraries/three.js';
import { TILE } from './mars-landscape-heights.js';

export const CAMERA = {
  setView(view, instant = false) {
    this.view = view;
    this.follow = false;
    const span = this.m ? this.m.n * TILE : 6;
    this.camGoal = view === 'plan'
      ? { az: 0, pol: 0.02, r: span * 2.05, tx: 0, tz: 0 }
      : { az: 0.44, pol: 1.32, r: span * 2.15, tx: -Math.sin(0.44) * span * 0.22, tz: -Math.cos(0.44) * span * 0.22 };
    if (instant) Object.assign(this.cam, this.camGoal);
    if (this.gridMat) this.gridMat.opacity = view === 'plan' ? 0.55 : 0.3; // tiles read clearly when planning
    this.wake();
  },

  /** Where tile (x, y) appears on screen, in CSS pixels from the canvas's top-left corner. */
  tileOnScreen(x, y) {
    const p = this.world(x, y).project(this.camera);
    const el = this.renderer.domElement;
    return { x: ((p.x + 1) / 2) * el.clientWidth, y: ((1 - p.y) / 2) * el.clientHeight };
  },

  /** Zoom the camera in (factor < 1) or out (factor > 1), within sensible limits. */
  zoomBy(factor) {
    const span = this.m ? this.m.n * TILE : 6;
    this.camGoal.r = Math.min(span * 4.2, Math.max(span * 0.7, this.camGoal.r * factor));
    this.wake();
  },

  /** Put the camera back to the current view's framing. */
  recenter() {
    this.follow = false;
    this.setView(this.view);
  },

  /**
   * A cinematic shot for Explain: ease the camera in close to square (x, y), seen from `az`
   * (around) and `pol` (0 = straight down) at distance `r` (in map spans). It glides on the same
   * easing as every camera move; recenter() goes back to the normal framing.
   */
  focus(x, y, { r = 0.95, az = this.camGoal.az, pol = 1.08 } = {}) {
    const span = this.m ? this.m.n * TILE : 6;
    const p = this.world(x, y);
    this.follow = false;
    this.camGoal = { az, pol, r: span * r, tx: p.x, tz: p.z };
    this.wake();
  },

  /** Keep the camera on the rover while it drives (Explain's "follow" shot), at distance `r` spans. */
  followRover(r = 1.15) {
    const span = this.m ? this.m.n * TILE : 6;
    this.follow = true;
    this.camGoal = { ...this.camGoal, r: span * r, pol: 1.0 };
    this.wake();
  },

  /** The map square under a point on screen (client coordinates), or null off the map. */
  tileAt(clientX, clientY) {
    if (!this.m) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return null;
    const n = this.m.n;
    const x = Math.round(hit.x / TILE + (n - 1) / 2);
    const y = Math.round(hit.z / TILE + (n - 1) / 2);
    return x >= 0 && y >= 0 && x < n && y < n ? { x, y } : null;
  },

  _bindInput() {
    const el = this.renderer.domElement;
    const signal = this.listeners.signal;
    let drag = null;
    const tileAt = (e) => this.tileAt(e.clientX, e.clientY);
    el.addEventListener('pointerdown', (e) => {
      if (this.picking) {
        const t = tileAt(e);
        if (t) this.opts.onPick?.(t);
        return;
      }
      drag = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    }, { signal });
    el.addEventListener('pointermove', (e) => {
      if (this.picking) {
        const t = tileAt(e);
        this.marker.visible = Boolean(t) || Boolean(this.prediction);
        if (t) this.marker.position.copy(this.world(t.x, t.y)).add(new THREE.Vector3(0, 0.04, 0));
        this.wake();
        return;
      }
      if (!drag) return;
      // Drag to look around the landing site (mission view only).
      if (this.view === 'mission') {
        this.camGoal.az -= (e.clientX - drag.x) * 0.006;
        this.camGoal.pol = Math.min(1.36, Math.max(0.35, this.camGoal.pol - (e.clientY - drag.y) * 0.004));
        this.wake();
      }
      drag = { x: e.clientX, y: e.clientY };
    }, { signal });
    el.addEventListener('pointerup', () => (drag = null), { signal });
    el.addEventListener('pointercancel', () => (drag = null), { signal });
    el.addEventListener('dblclick', () => this.setView(this.view), { signal });
    // A trackpad pinch arrives as ctrl+wheel. Handle it here, or the browser zooms the whole page
    // and the player is left with no obvious way back. Plain scrolling zooms only when the game
    // owns the screen (opts.captureWheel), so it never hijacks scrolling the page.
    el.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !this.opts.captureWheel?.()) return;
      e.preventDefault();
      this.zoomBy(Math.exp(e.deltaY * (e.ctrlKey ? 0.012 : 0.0016)));
    }, { signal, passive: false });
  },
};
