// The path the rover will drive, drawn on the ground as a ribbon, and the tile it is predicted to reach.
// Methods of MarsScene (mars-scene-3d.js), attached to it there.

import * as THREE from '../../../outside-libraries/three.js';
import { DIRS } from './game-rules.js';

export const PATH = {
  /** Show or hide the "you predicted it stops here" marker. */
  setPrediction(tile) {
    this.prediction = tile;
    this.marker.visible = Boolean(tile);
    if (tile) this.marker.position.copy(this.world(tile.x, tile.y)).add(new THREE.Vector3(0, 0.04, 0));
    this.wake();
  },

  // ------------------------------------------------------------ route preview

  /** Shared pieces of the route preview: the arrow shape and the colours, made once. */
  _buildPathParts() {
    // A chevron lying on the ground, pointing along +Z (the direction of travel after rotation).
    const s = new THREE.Shape();
    [[0, 0.15], [0.21, -0.07], [0.21, -0.18], [0, 0.04], [-0.21, -0.18], [-0.21, -0.07]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    this.chevronGeo = new THREE.ShapeGeometry(s);
    this.chevronGeo.rotateX(Math.PI / 2);
    const mat = (color, offset) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: offset });
    // Like directions on a map: a coloured route line with light arrows on it.
    this.pathMat = mat('#4fc3f7', -3); // the route line and the end ring
    this.pathArrowMat = mat('#f2fcff', -4); // arrows, drawn on top of the line
    this.pathBadMat = mat('#ff6b6b', -4); // where it would fail
    this.pathGroup = new THREE.Group();
    this.pathFade = 1;
  },

  /** A flat strip of `width` that follows the ground through `points` (tile centres), with round joins. */
  _ribbon(points, width, mat) {
    const lift = 0.04;
    const pos = [];
    const idx = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dir = b.clone().sub(a).setY(0).normalize();
      const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(width / 2);
      const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.12)); // short pieces so it hugs the hills
      const base = pos.length / 3;
      for (let k = 0; k <= n; k++) {
        const c = a.clone().lerp(b, k / n);
        for (const sgn of [1, -1]) {
          const x = c.x + side.x * sgn;
          const z = c.z + side.z * sgn;
          pos.push(x, this.heightAt(x, z) + lift, z);
        }
        if (k) idx.push(base + 2 * k - 2, base + 2 * k - 1, base + 2 * k, base + 2 * k - 1, base + 2 * k + 1, base + 2 * k);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    this.pathGroup.add(new THREE.Mesh(geo, mat));
    for (const p of points.slice(1, -1)) { // round joins at the corners
      const join = new THREE.Mesh(new THREE.CircleGeometry(width / 2, 20).rotateX(-Math.PI / 2), mat);
      join.position.set(p.x, this.heightAt(p.x, p.z) + lift, p.z);
      this.pathGroup.add(join);
    }
  },

  /**
   * Draw the route a program would take (route() in ./game-rules.js), or clear it with null:
   * a route line with arrows along every move, a ring where it stops with an arrow for its
   * heading, and a red line and cross up to the edge it cannot cross (a rock or the end of the
   * map). It fades in when it changes and is otherwise still: nothing animates while the player
   * thinks.
   */
  setPath(r) {
    for (const o of [...this.pathGroup.children]) {
      if (o.isInstancedMesh) o.dispose();
      else o.geometry.dispose(); // every piece is made per drawing except the shared arrow shape
    }
    this.pathGroup.clear();
    this.wake();
    if (!r || !this.m) return;

    const lift = 0.06;
    const ground = (x, z) => new THREE.Vector3(x, this.heightAt(x, z) + lift, z);
    const between = (a, b, t) => {
      const p = this.world(a[0], a[1]).lerp(this.world(b[0], b[1]), t);
      return ground(p.x, p.z);
    };
    const yawOf = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

    // The route line, from the start through every tile it drives to.
    if (r.legs.length) this._ribbon([r.legs[0].from, ...r.legs.map((l) => l.to)].map(([x, y]) => this.world(x, y)), 0.17, this.pathMat);

    const arrows = []; // { p, yaw, scale }
    r.legs.forEach((leg, i) => {
      const yaw = yawOf(leg.from, leg.to);
      arrows.push({ p: between(leg.from, leg.to, 0.5), yaw });
      if (i < r.legs.length - 1) arrows.push({ p: between(leg.from, leg.to, 1), yaw }); // the last tile has the end ring
    });

    // Where it stops: a ring, with an arrow showing which way the rover will face.
    const dir = DIRS[r.end.d];
    const end = this.world(r.end.x, r.end.y);
    arrows.push({ p: ground(end.x, end.z), yaw: Math.atan2(dir[0], dir[1]), scale: 1.2 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.48, 48).rotateX(-Math.PI / 2), this.pathMat);
    ring.position.copy(ground(end.x, end.z));
    this.pathGroup.add(ring);

    // A move that fails: a red line up to the edge it cannot cross, and a cross there.
    if (r.blocked) {
      const from = this.world(...r.blocked.from);
      const edge = from.clone().lerp(this.world(...r.blocked.at), 0.5);
      this._ribbon([from, edge], 0.17, this.pathBadMat);
      const p = ground(edge.x, edge.z);
      const yaw = yawOf(r.blocked.from, r.blocked.at);
      for (const a of [Math.PI / 4, -Math.PI / 4]) {
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.12).rotateX(-Math.PI / 2), this.pathBadMat);
        bar.position.copy(p).add(new THREE.Vector3(0, 0.01, 0));
        bar.rotation.y = yaw + a;
        this.pathGroup.add(bar);
      }
    }

    const marks = new THREE.InstancedMesh(this.chevronGeo, this.pathArrowMat, arrows.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    arrows.forEach((c, i) => {
      const k = c.scale || 1;
      marks.setMatrixAt(i, m4.compose(c.p, q.setFromAxisAngle(up, c.yaw), new THREE.Vector3(k, k, k)));
    });
    this.pathGroup.add(marks);
    this.pathFade = 0; // fade in (see _tick)
  },

  setPicking(on) {
    this.picking = on;
    this.renderer.domElement.style.cursor = on ? 'crosshair' : '';
    if (!on && !this.prediction) this.marker.visible = false;
    this.wake();
  },

  // ------------------------------------------------------------ playing steps
};
