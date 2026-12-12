// The outdoor part of the "Instructions" film set: a sky dome that travels with the camera (sunset,
// stars, or the black of space), the dunes, two rings of far mountains, boulders, the rock arch the
// rover drives under, the flag on the crater rim, clouds for the way down, Mars seen from space,
// and the glowing tyre tracks that appear as the rover drives. Each piece is added to `set`.
// `build` is the set's builder (./set.js): shape(), group(), paint(), keep(), and the paints.

import * as THREE from '../../../../outside-libraries/three.js';
import { sameRandomNumbersEveryTime } from '../../../shared/number-helpers.js';
import { PLACES, ROVER_TRACKS, heightOfTheGround, distanceFromTheRoad } from './ground.js';
import { marsPicture, cloudPicture } from './pictures.js';

const noShadows = { castsAShadow: false, takesShadows: false };

const SKY_SHADER = {
  vertex: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragment: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; uniform float space;
    varying vec3 vDir;
    void main(){
      vec3 d = normalize(vDir);
      float h = d.y;
      float toSun = max(dot(d, sunDir), 0.0);
      vec3 c = mix(horizon, mid, smoothstep(0.0, 0.22, h + toSun * 0.08));
      c = mix(c, top, smoothstep(0.18, 0.75, h));
      c += horizon * pow(toSun, 6.0) * 0.7 * (1.0 - smoothstep(0.0, 0.5, h));
      c += sunCol * (pow(toSun, 900.0) * 6.0 + pow(toSun, 60.0) * 0.6);
      c = mix(c, horizon * 0.55, smoothstep(0.0, -0.08, h));
      c = mix(c, vec3(0.004, 0.005, 0.012), space);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};
const AIR_GLOW_SHADER = {
  vertex: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
  fragment: 'uniform vec3 col; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(col * f * 1.6, f); }',
};

/** Dots of light, one per [x, y, z]. */
const dotsAt = (places, settings) => {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(places.flat()), 3));
  return new THREE.Points(shape, new THREE.PointsMaterial({ sizeAttenuation: false, fog: false, depthWrite: false, ...settings }));
};

/** The sky: a dome of colour, with stars, and Earth as one blue star low over the crater. */
export function buildTheSky(build, set) {
  set.sky = build.keep(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color('#0d1230') }, mid: { value: new THREE.Color('#5a2f52') }, horizon: { value: new THREE.Color('#f08a5a') },
      sunDir: { value: new THREE.Vector3(0.5, 0.2, -0.85).normalize() }, sunCol: { value: new THREE.Color('#ffc890') }, space: { value: 0 },
    },
    vertexShader: SKY_SHADER.vertex,
    fragmentShader: SKY_SHADER.fragment,
  }));
  set.dome = build.shape(set.root, new THREE.SphereGeometry(140, 48, 24), set.sky, 0, 0, 0, noShadows);
  set.dome.renderOrder = -1;
  const random = sameRandomNumbersEveryTime(11);
  const stars = Array.from({ length: 1600 }, () => {
    const around = random() * Math.PI * 2;
    const up = 0.05 + random() ** 0.7 * 0.95; // more stars high up
    const out = Math.sqrt(1 - up * up);
    return [Math.cos(around) * out * 130, up * 130, Math.sin(around) * out * 130];
  });
  set.stars = dotsAt(stars, { color: '#ffffff', size: 1.6, transparent: true, opacity: 0.8 });
  set.earth = dotsAt([[-30, 22, -125]], { color: '#9fd4ff', size: 5 });
  [set.stars, set.earth].forEach((dots) => (build.keep(dots.material), set.dome.add(dots)));
}

/** The dunes: fine near the road, coarse far away, coloured by height. */
export function buildTheGround(build, set) {
  const shape = new THREE.PlaneGeometry(2, 2, 220, 220).rotateX(-Math.PI / 2);
  const corners = shape.attributes.position;
  const colours = new Float32Array(corners.count * 3);
  const stretchOut = (along) => Math.sign(along) * (0.22 * Math.abs(along) + 0.78 * Math.abs(along) ** 2.6) * 135; // close corners near the middle
  const [sand, crest, hollow, colour] = [new THREE.Color('#c27a55'), new THREE.Color('#e6a77c'), new THREE.Color('#7c4a36'), new THREE.Color()];
  for (let corner = 0; corner < corners.count; corner++) {
    const [x, z] = [stretchOut(corners.getX(corner)), stretchOut(corners.getZ(corner)) - 6];
    const height = heightOfTheGround(x, z);
    corners.setXYZ(corner, x, height, z);
    const highOrLow = Math.max(-1, Math.min(1, height / 1.6));
    colour.copy(sand).lerp(highOrLow > 0 ? crest : hollow, Math.abs(highOrLow) * 0.7);
    const grain = Math.sin(x * 1.7) * Math.sin(z * 1.3) * 0.04;
    colours.set([colour.r + grain, colour.g + grain, colour.b + grain], corner * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  shape.computeVertexNormals();
  set.ground = build.shape(set.root, shape, build.paint('#ffffff', { vertexColors: true, roughness: 0.96 }), 0, 0, 0, { castsAShadow: false });
}

/** Two rings of jagged mountain outlines against the sky. */
export function buildTheMountains(build, set) {
  for (const [radius, height, colour, seed] of [[92, 9, '#5b3446', 3], [122, 17, '#432a40', 5]]) {
    const shape = new THREE.CylinderGeometry(radius, radius, height, 220, 1, true);
    const corners = shape.attributes.position;
    const random = sameRandomNumbersEveryTime(seed);
    const peaks = Array.from({ length: 9 }, () => [random() * Math.PI * 2, 0.3 + random() * 0.7]);
    for (let corner = 0; corner < corners.count; corner++) {
      if (corners.getY(corner) < 0) continue;
      const around = Math.atan2(corners.getZ(corner), corners.getX(corner));
      let tall = 0.35 + Math.sin(around * 13) * 0.08 + Math.sin(around * 31) * 0.04;
      for (const [peakAt, peakHeight] of peaks) tall += peakHeight * Math.exp(-((Math.atan2(Math.sin(around - peakAt), Math.cos(around - peakAt)) / 0.12) ** 2));
      corners.setY(corner, -height / 2 + height * tall);
    }
    shape.computeVertexNormals();
    build.shape(set.root, shape, build.keep(new THREE.MeshBasicMaterial({ color: colour, fog: false, side: THREE.DoubleSide })), 0, height / 2 - 3, -6, noShadows);
  }
}

/** Boulders scattered in a spiral (drawn all at once), clear of the road, and a few big dark ones by it. */
export function buildTheRocks(build, set) {
  const shape = new THREE.IcosahedronGeometry(1, 1);
  const corners = shape.attributes.position;
  const random = sameRandomNumbersEveryTime(5);
  for (let corner = 0; corner < corners.count; corner++) corners.setXYZ(corner, corners.getX(corner) * (0.85 + random() * 0.3), corners.getY(corner) * (0.85 + random() * 0.3), corners.getZ(corner) * (0.85 + random() * 0.3));
  shape.computeVertexNormals();
  const most = 170;
  const rocks = new THREE.InstancedMesh(shape, build.paints.rock, most);
  const turned = new THREE.Quaternion();
  let placed = 0;
  for (let number = 0; placed < most && number < 4000; number++) {
    const [around, out] = [number * 2.399963, 3 + Math.sqrt(number) * 3.1];
    const [x, z] = [Math.cos(around) * out, Math.sin(around) * out - 6];
    if (distanceFromTheRoad(x, z, { from: [-13, 0], hangarRoom: [5.5, 4] }) < 2.2 || out > 80) continue;
    const size = 0.12 + random() ** 3 * (out > 25 ? 1.6 : 0.8);
    turned.setFromEuler(new THREE.Euler(random() * 3, random() * 3, random() * 3));
    rocks.setMatrixAt(placed++, new THREE.Matrix4().compose(new THREE.Vector3(x, heightOfTheGround(x, z) + size * 0.25, z), turned, new THREE.Vector3(size * 1.3, size * 0.8, size)));
  }
  rocks.count = placed;
  rocks.castShadow = rocks.receiveShadow = true;
  set.root.add(rocks);
  // Big dark boulders by the road: the low shots' foreground.
  [[-1.5, 2.6, 0.55], [2.4, -1.9, 0.7], [7.4, 1.6, 0.6], [3.2, -7.5, 0.5], [7.3, -8.2, 0.65], [0.6, 3.4, 0.35]].forEach(([x, z, size], number) => {
    build.shape(set.root, shape, build.paints.rockDark, x, heightOfTheGround(x, z) + size * 0.3, z, { turned: [number, number * 1.7, number * 0.6], stretched: [size * 1.4, size * 0.85, size] });
  });
}

/** The rock arch the rover drives under: a lumpy half ring on two boulders. */
export function buildTheArch(build, set) {
  const shape = new THREE.TorusGeometry(2.7, 0.62, 10, 30, Math.PI);
  const corners = shape.attributes.position;
  for (let corner = 0; corner < corners.count; corner++) {
    const [x, y, z] = [corners.getX(corner), corners.getY(corner), corners.getZ(corner)];
    const lumpy = 1 + Math.sin(x * 3.1 + y * 2.3) * 0.12 + Math.sin(z * 5 + x) * 0.08;
    corners.setXYZ(corner, x * (1 + (lumpy - 1) * 0.3), y * lumpy * 0.96, z * (lumpy + 0.25));
  }
  shape.computeVertexNormals();
  const [x, z] = PLACES.arch;
  build.shape(set.root, shape, build.paints.rock, x, heightOfTheGround(x, z) - 0.2, z);
  for (const [aside, size] of [[-2.7, 0.9], [2.7, 1.0]]) build.shape(set.root, new THREE.DodecahedronGeometry(size, 0), build.paints.rock, x + aside, heightOfTheGround(x + aside, z) + 0.2, z, { stretched: [1, 0.8, 1.2] });
}

/** The goal: a flag on the crater rim (its cloth remembers its resting shape, to ripple from). */
export function buildTheFlag(build, set) {
  const [x, z] = PLACES.flag;
  const ground = heightOfTheGround(x, z);
  build.shape(set.root, new THREE.CylinderGeometry(0.035, 0.04, 2.2, 8), build.paints.metal, x, ground + 1.1, z);
  build.shape(set.root, new THREE.SphereGeometry(0.07, 10, 8), build.paints.paint, x, ground + 2.22, z);
  const cloth = new THREE.PlaneGeometry(0.85, 0.52, 14, 6).translate(0.425, 0, 0);
  set.flag = build.shape(set.root, cloth, build.paint('#22b86c', { side: THREE.DoubleSide, roughness: 0.55, emissive: '#0d5f37', emissiveIntensity: 0.25 }), x, ground + 1.9, z, { turned: [0, -0.5, 0] });
  set.flag.userData.rest = Float32Array.from(cloth.attributes.position.array);
}

/** Clouds, seen only on the way down from space. */
export function buildTheClouds(build, set) {
  const look = build.keep(new THREE.MeshBasicMaterial({ map: build.keep(cloudPicture()), color: '#f2c2b0', transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  set.clouds = build.group(set.root);
  [[-6, 24, 6, 34], [4, 21, -8, 40], [-14, 18, -4, 30], [8, 27, 12, 28], [-2, 30, -14, 44], [-20, 22, 10, 32]].forEach(([x, y, z, size], number) => {
    build.shape(set.clouds, new THREE.PlaneGeometry(size, size / 2).rotateX(-Math.PI / 2), look, x, y, z, { ...noShadows, turned: [0, number * 0.9, 0] });
  });
  set.clouds.visible = false;
}

/** Mars from space: the planet and the glow of its air, far above the set. */
export function buildMarsFromSpace(build, set) {
  const [spaceX, spaceY, spaceZ] = PLACES.space;
  const [x, y, z, radius] = PLACES.planet;
  set.space = build.group(set.root, spaceX, spaceY, spaceZ);
  const surface = build.keep(marsPicture());
  surface.anisotropy = 4;
  set.planet = build.shape(set.space, new THREE.SphereGeometry(radius, 96, 64), build.keep(new THREE.MeshStandardMaterial({ map: surface, roughness: 0.95, fog: false })), x - spaceX, y - spaceY, z - spaceZ, { ...noShadows, turned: [0.25, -1.2, 0.1] });
  const airGlow = build.keep(new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { col: { value: new THREE.Color('#ff9a6a') } },
    vertexShader: AIR_GLOW_SHADER.vertex,
    fragmentShader: AIR_GLOW_SHADER.fragment,
  }));
  build.shape(set.space, new THREE.SphereGeometry(radius * 1.06, 64, 48), airGlow, x - spaceX, y - spaceY, z - spaceZ, noShadows);
  set.space.visible = false;
}

/** One glowing track: two thin strips (left and right wheels), their triangles taking turns step by step. */
function trackShape(from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const steps = Math.max(2, Math.ceil(length / 0.2));
  const [alongX, alongZ] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const corners = [];
  const strips = [[], []];
  [-0.42, 0.42].forEach((side, strip) => {
    const first = corners.length / 3;
    for (let step = 0; step <= steps; step++) {
      for (const edge of [-0.06, 0.06]) {
        const x = from[0] + (to[0] - from[0]) * (step / steps) - alongZ * (side + edge);
        const z = from[1] + (to[1] - from[1]) * (step / steps) + alongX * (side + edge);
        corners.push(x, heightOfTheGround(x, z) + 0.03, z);
      }
      const corner = first + (step - 1) * 2;
      if (step) strips[strip].push(corner, corner + 1, corner + 2, corner + 1, corner + 3, corner + 2);
    }
  });
  // Both strips' triangles step by step, so showing the first part shows both together.
  const triangles = [];
  for (let at = 0; at < strips[0].length; at += 6) triangles.push(...strips[0].slice(at, at + 6), ...strips[1].slice(at, at + 6));
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  shape.setIndex(triangles);
  shape.computeVertexNormals();
  shape.setDrawRange(0, 0);
  return { shape, count: triangles.length };
}

/** The glowing tyre tracks, one per leg, shown bit by bit as the rover drives (set.reveal). */
export function buildTheTracks(build, set) {
  const glow = build.keep(new THREE.MeshStandardMaterial({ color: '#0c2236', emissive: '#69d2ff', emissiveIntensity: 2.4, roughness: 0.5 }));
  set.tracks = ROVER_TRACKS.map(([from, to]) => {
    if (!Math.hypot(to[0] - from[0], to[1] - from[1])) return null;
    const { shape, count } = trackShape(from, to);
    const track = build.shape(set.root, shape, glow, 0, 0, 0, { castsAShadow: false });
    track.userData.count = count;
    return track;
  });
  /** Show `share` (0–1) of leg `leg`'s track. */
  set.reveal = (leg, share) => {
    const track = set.tracks[leg];
    if (track) track.geometry.setDrawRange(0, Math.floor((track.userData.count * Math.max(0, Math.min(1, share))) / 12) * 12);
  };
}
