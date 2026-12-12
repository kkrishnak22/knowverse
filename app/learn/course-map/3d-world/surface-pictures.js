// Pictures painted once on a small drawing area and laid over the 3D world's surfaces (the
// "textures"): paving slabs, soft shadows, fades, painted level numbers, sand grain, drifts of
// sand, and the soft sky the world's light comes from. Nothing downloads: each is drawn in code.

import * as THREE from '../../../../outside-libraries/three.js';
import { newDrawingArea, penFor } from '../../../shared/screen-words.js';
import { rng } from '../../../shared/landscape-noise.js';

/** Turn a drawing area into a texture. `repeats` tiles it; `sharp` keeps it crisp at a slant. */
function asTexture(area, { repeats = false, colourful = false, sharp = 0 } = {}) {
  const texture = new THREE.CanvasTexture(area);
  if (repeats) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  if (colourful) texture.colorSpace = THREE.SRGBColorSpace;
  if (sharp) texture.anisotropy = sharp;
  return texture;
}

/** Paving stones: staggered slabs with soft joints. */
export function pavingTexture() {
  const area = newDrawingArea(256, 256);
  const pen = penFor(area);
  const random = rng(7);
  pen.fillStyle = '#968878';
  pen.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) {
    const shift = row % 2 ? 64 : 0;
    for (let slab = -1; slab < 2; slab++) {
      const shade = 200 + Math.round(random() * 16);
      pen.fillStyle = `rgb(${shade + 6},${shade},${shade - 8})`;
      pen.fillRect(slab * 128 + shift + 3, row * 64 + 3, 122, 58);
    }
  }
  return asTexture(area, { repeats: true, colourful: true, sharp: 4 });
}

/** A soft round shadow (dark in the middle, fading out), laid under things so they sit on the ground. */
export function softShadowTexture(rgb = '0,0,0') {
  const area = newDrawingArea(128, 128);
  const pen = penFor(area);
  const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, `rgba(${rgb},1)`);
  fade.addColorStop(0.45, `rgba(${rgb},0.55)`);
  fade.addColorStop(1, `rgba(${rgb},0)`);
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  return asTexture(area);
}

/** A fade from solid to clear across a strip, for soft edge shadows and worn tracks. */
export function fadeTexture() {
  const area = newDrawingArea(64, 4);
  const pen = penFor(area);
  const fade = pen.createLinearGradient(0, 0, 64, 0);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 64, 4);
  const texture = asTexture(area);
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** A level's number, painted on its pad. */
export function numberTexture(number) {
  const area = newDrawingArea(128, 128);
  const pen = penFor(area);
  pen.fillStyle = '#353b47';
  pen.font = '800 64px system-ui, -apple-system, Segoe UI, sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(String(number).padStart(2, '0'), 64, 68);
  return asTexture(area, { colourful: true, sharp: 4 });
}

/** Sand grain: speckles and soft wind ripples, light grey so it only shades the ground's colours. */
export function sandTexture() {
  const area = newDrawingArea(256, 256);
  const pen = penFor(area);
  const picture = pen.createImageData(256, 256);
  const random = rng(21);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      // Ripples run across the wind (whole waves per tile, so it repeats without a seam), with grain on top.
      const ripple = Math.sin(((x + y) / 256) * Math.PI * 2 * 9 + Math.sin((x / 256) * Math.PI * 2 * 2) * 1.4);
      const brightness = 236 + ripple * 7 + (random() - 0.5) * 22 + (random() < 0.012 ? -40 : 0);
      const place = (y * 256 + x) * 4;
      picture.data[place] = picture.data[place + 1] = picture.data[place + 2] = Math.max(0, Math.min(255, brightness));
      picture.data[place + 3] = 255;
    }
  }
  pen.putImageData(picture, 0, 0);
  return asTexture(area, { repeats: true, colourful: true, sharp: 8 });
}

/** Patchy drifts of sand along a strip (across, then along): how see-through each spot is. */
export function driftTexture() {
  const area = newDrawingArea(16, 256);
  const pen = penFor(area);
  const random = rng(33);
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, 16, 256);
  for (let drift = 0; drift < 26; drift++) {
    const y = random() * 256;
    const length = 8 + random() * 30;
    const fade = pen.createLinearGradient(0, 0, 16, 0);
    fade.addColorStop(0, 'rgba(255,255,255,0)');
    fade.addColorStop(0.6, `rgba(255,255,255,${0.4 + random() * 0.5})`);
    fade.addColorStop(1, 'rgba(255,255,255,0.9)');
    pen.fillStyle = fade;
    pen.beginPath();
    pen.ellipse(10, y, 7, length / 2, 0, 0, Math.PI * 2);
    pen.fill();
  }
  const texture = asTexture(area);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Light from a soft warm sky all around, so white walls and glass pick up gentle reflections. */
export function skyLight(renderer) {
  const sky = new THREE.Scene();
  const ball = new THREE.SphereGeometry(10, 32, 16);
  const colours = [];
  const top = new THREE.Color('#fffaf3');
  const middle = new THREE.Color('#f3e6d6');
  const low = new THREE.Color('#c9a888');
  const corners = ball.attributes.position;
  for (let corner = 0; corner < corners.count; corner++) {
    const height = corners.getY(corner) / 10;
    const colour = height > 0 ? middle.clone().lerp(top, height) : middle.clone().lerp(low, Math.min(1, -height * 2));
    colours.push(colour.r, colour.g, colour.b);
  }
  ball.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  sky.add(new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const blurrer = new THREE.PMREMGenerator(renderer);
  const light = blurrer.fromScene(sky, 0.04).texture;
  blurrer.dispose();
  ball.dispose();
  return light;
}
