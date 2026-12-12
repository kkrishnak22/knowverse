// Everything that moves in the Mars scene: driving a step, the celebration, the frame-by-frame update,
// and the picture quality that adjusts itself to keep the motion smooth.
// Methods of MarsScene (mars-scene-3d.js), attached to it there.

import * as THREE from '../../../outside-libraries/three.js';
import { MOVING, MOVING_GENTLY, RESTING } from '../../shared/motion/frame-loop.js';
import { shareOfTheWayThisFrame } from '../../shared/motion/map-camera.js';
import { TILE } from './mars-landscape-heights.js';
import { QUALITY, QUALITY_KEY, nextQuality } from './automatic-picture-quality.js';
import { easeInOut } from './mars-particles.js';

export const MOTION = {
  /**
   * Animate one simulated step ({ cmd, from, to, event, sample }). Resolves when it finishes.
   * @param {number} ms Duration of a move; turns take a little less.
   */
  play(step, ms) {
    this.wake();
    const r = this.rover;
    if (step.event === 'turn') {
      const from = this.yaw;
      this.yaw += step.cmd === 'left' ? Math.PI / 2 : -Math.PI / 2;
      const to = this.yaw;
      const dir = step.cmd === 'left' ? 1 : -1;
      return this._anim(ms * 0.8, (t, dt) => {
        r.root.rotation.y = from + (to - from) * easeInOut(t);
        // Turning on the spot: the two sides' wheels spin in opposite directions.
        for (const w of r.wheels) w.mesh.rotation.x += w.side * dir * dt * 0.006;
        r.body.rotation.z = Math.sin(t * Math.PI) * 0.02 * dir;
      });
    }
    const a = this.world(step.from.x, step.from.y);
    if (step.event === 'move') {
      const b = this.world(step.to.x, step.to.y);
      this._addTrack(a, b);
      let lastPuff = 0;
      return this._anim(ms, (t, dt) => {
        const e = easeInOut(t);
        r.root.position.lerpVectors(a, b, e);
        const speed = Math.sin(t * Math.PI);
        for (const w of r.wheels) w.mesh.rotation.x -= (dt / ms) * (TILE / 0.105) * speed * 1.55;
        r.body.position.y = Math.sin(t * Math.PI * 6) * 0.008 * speed;
        r.body.rotation.x = -speed * 0.025;
        lastPuff += dt;
        if (lastPuff > 45 && speed > 0.3) {
          lastPuff = 0;
          this._puff();
        }
        if (step.sample && t > 0.55 && !this.sample.taken && !this._collecting) this._collect();
      }).then(() => (r.body.rotation.x = 0));
    }
    // crash or drive off the map: lurch toward the obstacle, bounce back
    const dirv = new THREE.Vector3(...[[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][step.from.d]);
    const hit = a.clone().addScaledVector(dirv, TILE * (step.event === 'crash' ? 0.36 : 0.45));
    return this._anim(170, (t) => r.root.position.lerpVectors(a, hit, easeInOut(t)))
      .then(() => {
        const contact = a.clone().addScaledVector(dirv, TILE * 0.5).add(new THREE.Vector3(0, 0.25, 0));
        this.shake = step.event === 'crash' ? 0.22 : 0.12;
        const cols = ['#ff7a3d', '#ffc94d', '#ff5470'];
        for (let i = 0; i < 46; i++) {
          this.sparks.spawn(contact.x, contact.y, contact.z, { vx: (Math.random() - 0.5) * 4 - dirv.x * 1.5, vy: Math.random() * 3.2, vz: (Math.random() - 0.5) * 4 - dirv.z * 1.5, life: 0.5 + Math.random() * 0.5, size: 0.08 + Math.random() * 0.08, color: cols[i % 3], gravity: 6 });
        }
        for (let i = 0; i < 14; i++) this._puff(contact, 1.6);
        if (step.event === 'offmap') r.body.rotation.x = 0.12;
        return this._anim(320, (t) => {
          r.root.position.lerpVectors(hit, a, easeInOut(t));
          r.body.rotation.x *= 0.85;
        });
      });
  },

  celebrate() {
    const p = this.world(this.m.goal[0], this.m.goal[1]);
    const cols = ['#3ddc97', '#ffc94d', '#5cc8ff', '#ffffff'];
    for (let i = 0; i < 160; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1.2 + Math.random() * 2.6;
      this.sparks.spawn(p.x, p.y + 0.6, p.z, { vx: Math.cos(a) * s, vy: 2 + Math.random() * 3.5, vz: Math.sin(a) * s, life: 1 + Math.random() * 0.9, size: 0.06 + Math.random() * 0.09, color: cols[i % 4], gravity: 3.2 });
    }
    const body = this.rover.body;
    this._anim(700, (t) => (body.position.y = Math.sin(t * Math.PI) * 0.12 * (1 - t * 0.3)));
    this.wake();
  },

  // ------------------------------------------------------------ frame loop

  _tick(dt, now) {
    if (!this.visible) return RESTING;
    if (!this.revealed) {
      // Behind the loading picture: only upload textures. Drawing now would force every shader to
      // compile on the spot (a long freeze) instead of in the background (whenReady).
      const tex = this.uploadQueue.shift();
      if (tex) (tex.needsUpdate = true), this.renderer.initTexture(tex);
      return this.uploadQueue.length ? MOVING : RESTING;
    }
    let active = false;

    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i];
      a.t = Math.min(1, a.t + dt / a.ms);
      a.update(a.t, dt);
      if (a.t >= 1) {
        this.anims.splice(i, 1);
        a.resolve();
      }
    }
    if (this.anims.length) active = true;
    if (this.uploadQueue.length) {
      const tex = this.uploadQueue.shift();
      tex.needsUpdate = true;
      this.renderer.initTexture(tex);
      active = true;
    }

    // Camera: ease toward the goal; follow the rover a little while it drives.
    const goal = { ...this.camGoal };
    if (this.follow) {
      // Explain's follow shot: the camera keeps the rover centred as it drives.
      goal.tx = this.rover.root.position.x;
      goal.tz = this.rover.root.position.z;
    } else if (this.anims.length && this.view === 'mission' && this.m) {
      goal.tx += this.rover.root.position.x * 0.35;
      goal.tz += this.rover.root.position.z * 0.35;
    }
    const f = shareOfTheWayThisFrame(dt, 260);
    let moving = false;
    for (const k of ['az', 'pol', 'r', 'tx', 'tz']) {
      const d = goal[k] - this.cam[k];
      if (Math.abs(d) > 1e-4) moving = true;
      this.cam[k] += d * f;
    }
    if (moving) active = true;
    const { az, pol, r, tx, tz } = this.cam;
    this.camera.position.set(tx + r * Math.sin(pol) * Math.sin(az), r * Math.cos(pol) + 0.2, tz + r * Math.sin(pol) * Math.cos(az));
    if (this.shake > 0.002) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-dt / 90);
      active = true;
    } else this.shake = 0;
    this.camera.lookAt(tx, 0.25, tz);

    // Ambient life: drifting dust, waving flag, glowing sample, pulsing goal ring.
    const s = now / 1000;
    this._updateDust(dt);
    const cloth = this.flag.cloth.geometry.attributes.position;
    const base = this.flag.base;
    for (let i = 0; i < cloth.count; i++) {
      const x = base[i * 3];
      cloth.setZ(i, Math.sin(x * 14 - s * 5) * 0.03 * (x / 0.36) + Math.sin(x * 23 - s * 7.3) * 0.008);
    }
    cloth.needsUpdate = true;
    this.flag.cloth.geometry.computeVertexNormals();
    const pulse = 0.5 + 0.5 * Math.sin(s * 2.4);
    this.flag.ring.material.opacity = 0.3 + 0.35 * pulse;
    this.flag.ring.scale.setScalar(1 + pulse * 0.08);
    if (!this.sample.taken && !this._collecting) {
      this.sample.group.rotation.y = s * 0.6;
      this.sample.glow.material.opacity = 0.55 + 0.25 * pulse;
    }
    this.marker.material.opacity = this.marker.visible ? 0.55 + 0.3 * pulse : 0;
    if (this.pathFade < 1) {
      this.pathFade = Math.min(1, this.pathFade + dt / 160);
      this.pathMat.opacity = 0.7 * this.pathFade;
      this.pathArrowMat.opacity = 0.95 * this.pathFade;
      this.pathBadMat.opacity = 0.9 * this.pathFade;
      active = true;
    }
    this.rover.led.emissiveIntensity = this.anims.length ? 1.2 + 1.8 * (Math.sin(s * 14) > 0 ? 1 : 0) : 2;

    const puffs = this.puffs.update(dt);
    const sparks = this.sparks.update(dt);
    if (puffs || sparks) active = true;

    if (this.filmic && active) this.filmic.uniforms.uTime.value = (now * 0.001) % 100;
    if (active && this._wasActive) this._govern(dt, now);
    this._wasActive = active;
    // Shadows are redrawn only when something casting them may have moved: every frame while
    // anything animates, about 8 times a second for the waving flag, and once after any change.
    this._shadowClock = (this._shadowClock || 0) + dt;
    if (active || this._shadowsDirty || this._shadowClock > 120) {
      this.renderer.shadowMap.needsUpdate = true;
      this._shadowsDirty = false;
      this._shadowClock = 0;
    }
    this.composer.render();
    return active ? MOVING : MOVING_GENTLY;
  },

  wake() {
    this.ticker?.wake();
  },

  _anim(ms, update) {
    return new Promise((resolve) => this.anims.push({ ms: Math.max(1, ms), t: 0, update, resolve }));
  },

  _pixelRatio() {
    return Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].pr);
  },

  /** Measure frames while something moves; every 45 of them, maybe change the quality level. */
  _govern(dt, now) {
    if (document.hidden) return;
    const g = (this._gov ||= { n: 0, sum: 0, last: now });
    // A gap of 150 ms or more is the browser holding the page back (a covered or background
    // window) or a one-off hitch, not this machine's normal speed: start the window again.
    const gap = now - g.last;
    g.last = now;
    if (gap > 150) return void Object.assign(g, { n: 0, sum: 0 });
    g.n++;
    g.sum += dt;
    if (g.n < 45) return;
    const avg = g.sum / g.n;
    g.n = g.sum = 0;
    const st = this.qualityState;
    const next = nextQuality(st, avg);
    if (next !== this.quality) this._setQuality(next);
  },

  _setQuality(level) {
    this.quality = this.qualityState.level = level;
    this.bloom.enabled = QUALITY[level].bloom;
    this._gov = null; // let the new level settle before judging it
    try {
      localStorage.setItem(QUALITY_KEY, String(level));
    } catch {
      /* storage blocked: it still adapts for this visit */
    }
    this.resize();
  },

  resize() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this._pixelRatio());
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
    this.ssao?.setSize(w, h);
    this.bloom?.setSize(w, h);
    this.camera.aspect = w / h;
    // Keep the whole grid in frame on narrow screens.
    this.camera.fov = w / h < 1.1 ? 46 : 36;
    this.camera.updateProjectionMatrix();
    const pr = this.renderer.getPixelRatio();
    // Point size in pixels for a particle 1 world unit across, 1 unit away.
    const scale = (h * pr) / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.puffs.uniforms.scale.value = this.sparks.uniforms.scale.value = scale;
    this.wake();
  },

  // ------------------------------------------------------------ builders and helpers
};
