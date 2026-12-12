// Small effects in the Mars scene: blowing dust, wisps, the tile marker, wheel tracks, puffs, and
// collecting the rock sample.
// Methods of MarsScene (mars-scene-3d.js), attached to it there.

import * as THREE from '../../../outside-libraries/three.js';
import { rng } from '../../shared/landscape-noise.js';
import { easeInOut } from './mars-particles.js';

export const EFFECTS = {
  _buildDust() {
    const count = 700;
    const pos = new Float32Array(count * 3);
    const r = rng(77);
    for (let i = 0; i < count; i++) pos.set([(r() - 0.5) * 30, r() * 5, (r() - 0.5) * 30], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ color: '#f0c39a', size: 0.035, transparent: true, opacity: 0.45, depthWrite: false, sizeAttenuation: true }));
  },

  _buildWisps() {
    const count = 240;
    const pos = new Float32Array(count * 3);
    const r = rng(91);
    for (let i = 0; i < count; i++) pos.set([(r() - 0.5) * 26, 0.06 + r() * 0.45, (r() - 0.5) * 26], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ color: '#f5cfa8', map: this.textures.glow, size: 0.24, transparent: true, opacity: 0.07, depthWrite: false, sizeAttenuation: true }));
  },

  _updateDust(dt) {
    const p = this.ambientDust.geometry.attributes.position;
    const s = dt / 1000;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) + 0.35 * s;
      let y = p.getY(i) + Math.sin((i * 12.9 + x) * 0.7) * 0.05 * s;
      if (x > 15) x -= 30;
      if (y < 0) y += 5;
      p.setXY(i, x, y);
    }
    p.needsUpdate = true;
    const w = this.windWisps.geometry.attributes.position;
    for (let i = 0; i < w.count; i++) {
      let x = w.getX(i) + 1.15 * s;
      if (x > 13) x -= 26;
      w.setX(i, x);
    }
    w.needsUpdate = true;
  },

  _buildMarker() {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.44, 40), new THREE.MeshBasicMaterial({ color: '#ffc94d', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    return m;
  },

  _addTrack(a, b) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
    for (const s of [-0.38, 0.38]) {
      const geo = new THREE.PlaneGeometry(0.09, len);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, this.trackMat);
      const mid = a.clone().add(b).multiplyScalar(0.5).addScaledVector(side, s);
      mesh.position.set(mid.x, this.heightAt(mid.x, mid.z) + 0.015, mid.z);
      mesh.rotation.y = Math.atan2(dir.x, dir.z);
      this.tracks.add(mesh);
    }
  },

  _puff(at, power = 1) {
    const r = this.rover.root;
    const back = new THREE.Vector3(0, 0, 0.38).applyAxisAngle(new THREE.Vector3(0, 1, 0), r.rotation.y);
    for (const side of [-0.3, 0.3]) {
      const off = new THREE.Vector3(side, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), r.rotation.y);
      const p = at || r.position.clone().add(back).add(off);
      this.puffs.spawn(p.x, p.y + 0.05, p.z, { vx: (Math.random() - 0.5) * 0.5 * power, vy: (0.25 + Math.random() * 0.35) * power, vz: (Math.random() - 0.5) * 0.5 * power, life: 0.9 + Math.random() * 0.6, size: 0.18, grow: 0.5, color: '#c98a62' });
    }
  },

  /**
   * Show or hide the rock sample. Only its visible parts are hidden: its light stays in the scene
   * at zero brightness, because changing how many lights the scene has makes three.js recompile
   * the shader of every lit object (a freeze of a second or more, right when the rover turns).
   */
  _setSampleShown(on) {
    this.sample.taken = !on;
    for (const c of this.sample.group.children) if (!c.isLight) c.visible = on;
    if (!on) this.sample.light.intensity = 0;
  },

  _collect() {
    this._collecting = true;
    const s = this.sample;
    const start = s.group.position.clone();
    const cols = ['#5cc8ff', '#bfeaff', '#ffffff'];
    for (let i = 0; i < 40; i++) this.sparks.spawn(start.x, start.y + 0.15, start.z, { vx: (Math.random() - 0.5) * 2.5, vy: 1 + Math.random() * 2, vz: (Math.random() - 0.5) * 2.5, life: 0.7 + Math.random() * 0.5, size: 0.07, color: cols[i % 3], gravity: 2.5 });
    const beam = this.rover.scanBeam;
    beam.visible = true;
    this._anim(520, (t) => {
      const target = this.rover.root.position.clone().add(new THREE.Vector3(0, 0.5, 0));
      s.group.position.lerpVectors(start, target, easeInOut(t));
      s.group.scale.setScalar(1 - t);
      s.light.intensity = 1.4 * (1 - t);
      beam.material.opacity = Math.sin(t * Math.PI) * 0.38;
    }).then(() => {
      this._setSampleShown(false);
      beam.visible = false;
      beam.material.opacity = 0;
      this._collecting = false;
    });
  },
};
