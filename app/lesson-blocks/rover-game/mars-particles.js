// Dust puffs and sparkles: many small glowing points, moved together.
// Part of the rover game's 3D scene (mars-scene-3d.js).

import * as THREE from '../../../outside-libraries/three.js';

// ---------------------------------------------------------------- particles

export class Particles {
  constructor(capacity, blending, glowTex) {
    this.n = capacity;
    this.pos = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.size = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);
    this.vel = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity);
    this.max = new Float32Array(capacity);
    this.grow = new Float32Array(capacity);
    this.gravity = new Float32Array(capacity);
    this.next = 0;
    this.alive = 0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    this.uniforms = { map: { value: glowTex }, scale: { value: 300 } };
    this.points = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending,
      vertexShader: /* glsl */ `
        attribute float size; attribute float alpha; attribute vec3 color;
        uniform float scale; varying float vA; varying vec3 vC;
        void main() {
          vA = alpha; vC = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * scale / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; varying float vA; varying vec3 vC;
        void main() {
          float a = texture2D(map, gl_PointCoord).r * vA;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vC, a);
          #include <colorspace_fragment>
        }`,
    }));
    this.points.frustumCulled = false;
  }

  spawn(x, y, z, { vx = 0, vy = 0, vz = 0, life = 1, size = 0.2, grow = 0, color = '#ffffff', gravity = 0 } = {}) {
    const i = this.next;
    this.next = (this.next + 1) % this.n;
    this.pos.set([x, y, z], i * 3);
    this.vel.set([vx, vy, vz], i * 3);
    const c = new THREE.Color(color);
    this.col.set([c.r, c.g, c.b], i * 3);
    this.life[i] = this.max[i] = life;
    this.size[i] = size;
    this.grow[i] = grow;
    this.gravity[i] = gravity;
    this.alpha[i] = 1;
  }

  update(dt) {
    const s = dt / 1000;
    let alive = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) {
        this.alpha[i] = 0;
        continue;
      }
      alive++;
      this.life[i] -= s;
      this.vel[i * 3 + 1] -= this.gravity[i] * s;
      this.vel[i * 3] *= 0.985;
      this.vel[i * 3 + 2] *= 0.985;
      this.pos[i * 3] += this.vel[i * 3] * s;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * s;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * s;
      this.size[i] += this.grow[i] * s;
      const t = Math.max(0, this.life[i] / this.max[i]);
      this.alpha[i] = t * t;
    }
    const geo = this.points.geometry;
    geo.attributes.position.needsUpdate = geo.attributes.size.needsUpdate = geo.attributes.alpha.needsUpdate = geo.attributes.color.needsUpdate = true;
    this.alive = alive;
    return alive;
  }
}

// ---------------------------------------------------------------- the scene

export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
