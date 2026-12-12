// What lies on the Mars ground for a mission: the grid, the rocks, scattered stones and pebbles, and the outpost.
// Methods of MarsScene (mars-scene-3d.js), attached to it there.

import * as THREE from '../../../outside-libraries/three.js';
import { rng } from '../../shared/landscape-noise.js';
import { TILE } from './mars-landscape-heights.js';
import { rockGeometry } from './mars-rover-rocks-and-flag.js';

export const GROUND_PIECES = {
  _buildGrid(n) {
    const px = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const ctx = canvas.getContext('2d');
    const cell = px / n;
    ctx.strokeStyle = 'rgba(255, 236, 214, 0.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, px);
      ctx.moveTo(0, i * cell);
      ctx.lineTo(px, i * cell);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 236, 214, 0.9)';
    for (let x = 0; x <= n; x++) for (let y = 0; y <= n; y++) ctx.fillRect(x * cell - 4, y * cell - 4, 8, 8);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    const size = n * TILE;
    const geo = new THREE.PlaneGeometry(size, size, n * 6, n * 6);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, this.heightAt(pos.getX(i), pos.getZ(i)) + 0.012);
    this.gridMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    return new THREE.Mesh(geo, this.gridMat);
  },

  _buildRocks(m) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#b87c5a',
      map: this.textures.rockDiff,
      normalMap: this.textures.rockNrm,
      roughnessMap: this.textures.rockRgh,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughness: 1.0,
      metalness: 0.04,
    });
    m.rocks.forEach(([x, y], i) => {
      const rock = new THREE.Mesh(rockGeometry(101 + i * 7 + m.n * 13), mat);
      const p = this.world(x, y);
      const r = rng(i + 3);
      const size = TILE * (0.36 + r() * 0.08);
      rock.scale.setScalar(size);
      rock.position.set(p.x, p.y - size * 0.1, p.z); // bedded into the ground, not resting on it
      rock.rotation.y = r() * Math.PI * 2;
      rock.castShadow = rock.receiveShadow = true;
      g.add(rock);
      const contact = new THREE.Mesh(this.contactGeo, this.contactMat);
      contact.position.set(p.x, p.y + 0.015, p.z);
      contact.scale.setScalar(size * 2.6);
      contact.userData.shared = true;
      g.add(contact);
    });
    return g;
  },

  /** Hundreds of small rocks and boulders around the play area, one draw call each. */
  _buildScatter(n) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#b87c5a',
      map: this.textures.rockDiff,
      normalMap: this.textures.rockNrm,
      roughnessMap: this.textures.rockRgh,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughness: 1.0,
    });
    const half = (n * TILE) / 2 + TILE * 0.8;
    const place = (geo, count, minS, maxS, minD, maxD, seed) => {
      const mesh = new THREE.InstancedMesh(geo, mat, count);
      const r = rng(seed);
      const m4 = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      let k = 0;
      for (let tries = 0; k < count && tries < count * 8; tries++) {
        const a = r() * Math.PI * 2;
        const d = minD + Math.pow(r(), 1.6) * (maxD - minD);
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        if (Math.abs(x) < half && Math.abs(z) < half) continue;
        const s = minS + Math.pow(r(), 3) * (maxS - minS);
        q.setFromEuler(e.set(r() * 0.6, r() * 6.3, r() * 0.6));
        m4.compose(new THREE.Vector3(x, this.heightAt(x, z) + s * 0.15, z), q, new THREE.Vector3(s, s, s));
        mesh.setMatrixAt(k++, m4);
      }
      mesh.count = k;
      mesh.castShadow = mesh.receiveShadow = true;
      g.add(mesh);
    };
    place(rockGeometry(5, 1), 900, 0.03, 0.18, half * 0.75, 30, 21);
    place(rockGeometry(9, 2), 60, 0.25, 0.85, 15, 48, 33);
    // Tall wind-carved Martian butte spires in the mid-distance for dramatic horizon silhouettes.
    const spireGeo = rockGeometry(42, 2);
    spireGeo.scale(1.1, 2.8, 0.9);
    place(spireGeo, 14, 1.4, 2.9, 24, 52, 64);
    g.add(this._buildPebbles(n, mat));
    return g;
  },

  /**
   * Small stones on the mission grid itself, like the gravel in photos from Mars. They are far
   * smaller than a tile's rock and keep clear of tile centres, so they never look like obstacles
   * or hide the rover's wheels.
   */
  _buildPebbles(n, mat) {
    const count = n * n * 9;
    const mesh = new THREE.InstancedMesh(rockGeometry(13, 1), mat, count);
    const r = rng(77 + n);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const half = (n * TILE) / 2;
    let k = 0;
    for (let tries = 0; k < count && tries < count * 6; tries++) {
      const x = (r() * 2 - 1) * (half + TILE * 0.6);
      const z = (r() * 2 - 1) * (half + TILE * 0.6);
      // Keep the middle of each tile clear: that is where the rover, rocks and markers sit.
      const fx = (x / TILE + n / 2) % 1;
      const fz = (z / TILE + n / 2) % 1;
      if (Math.hypot(fx - 0.5, fz - 0.5) < 0.3) continue;
      const s = 0.018 + Math.pow(r(), 2.5) * 0.05;
      q.setFromEuler(e.set(r() * 3, r() * 6.3, r() * 3));
      m4.compose(new THREE.Vector3(x, this.heightAt(x, z) + s * 0.2, z), q, new THREE.Vector3(s, s * 0.7, s));
      mesh.setMatrixAt(k++, m4);
    }
    mesh.count = k;
    mesh.receiveShadow = true;
    mesh.castShadow = false; // too small to matter, and keeps the shadow pass cheap
    return mesh;
  },

  /** Distant Mars Research Outpost (habitat dome, solar array, and comms beacon) for scale. */
  _buildOutpost() {
    const g = new THREE.Group();
    const ox = -17;
    const oz = -19;
    const oy = this.heightAt(ox, oz);
    g.position.set(ox, oy - 0.12, oz);
    g.rotation.y = 0.45;

    const hull = new THREE.MeshStandardMaterial({ color: '#d9dde4', roughness: 0.42, metalness: 0.35 });
    const frame = new THREE.MeshStandardMaterial({ color: '#2b3240', roughness: 0.5, metalness: 0.7 });
    const windowGlow = new THREE.MeshStandardMaterial({ color: '#ffd59a', emissive: '#ff9642', emissiveIntensity: 1.5, roughness: 0.2 });
    const solarMat = new THREE.MeshStandardMaterial({ color: '#172b4d', roughness: 0.18, metalness: 0.85 });

    // Geodesic habitat dome + warm viewport strip
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hull);
    dome.castShadow = dome.receiveShadow = true;
    g.add(dome);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.56, 0.22, 16), windowGlow);
    ring.position.y = 0.32;
    g.add(ring);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.62, 0.2, 16), frame);
    collar.position.y = 0.1;
    collar.castShadow = collar.receiveShadow = true;
    g.add(collar);

    // Airlock tunnel
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 1.1), hull);
    lock.position.set(0, 0.32, 1.55);
    lock.castShadow = lock.receiveShadow = true;
    g.add(lock);

    // Dual solar panel wings angled toward the sun
    for (const sx of [-2.4, -3.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.6, 8), frame);
      post.position.set(sx, 0.3, -0.4);
      g.add(post);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 1.5), solarMat);
      panel.position.set(sx, 0.62, -0.4);
      panel.rotation.set(0.35, 0.2, 0);
      panel.castShadow = panel.receiveShadow = true;
      g.add(panel);
    }

    // Comms tower + red aviation beacon
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 2.8, 8), frame);
    tower.position.set(1.8, 1.4, -0.7);
    tower.castShadow = true;
    g.add(tower);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.22, 14, 1, true), hull);
    dish.position.set(1.8, 2.25, -0.65);
    dish.rotation.x = Math.PI * 0.65;
    g.add(dish);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshStandardMaterial({ color: '#ff5c5c', emissive: '#ff3b30', emissiveIntensity: 2.5 }));
    beacon.position.set(1.8, 2.84, -0.7);
    g.add(beacon);

    return g;
  },
};
