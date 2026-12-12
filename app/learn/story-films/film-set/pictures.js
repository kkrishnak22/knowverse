// The pictures the "Instructions" film set paints on its shapes, all drawn here with a pen (no
// downloads): Mars seen from space, a soft round glow, clouds, the fade of a light beam, and the
// printer's little screen.

import * as THREE from '../../../../outside-libraries/three.js';
import { newDrawingArea, penFor } from '../../../shared/screen-words.js';
import { sameRandomNumbersEveryTime } from '../../../shared/number-helpers.js';

/** Draw a picture `width` by `height` with `drawing(pen, width, height)`, ready to paint a shape with. */
function drawAPicture(width, height, drawing) {
  const area = newDrawingArea(width, height);
  drawing(penFor(area), width, height);
  const picture = new THREE.CanvasTexture(area);
  picture.colorSpace = THREE.SRGBColorSpace;
  return picture;
}

/** A soft round patch of colour, fading out from its middle. */
function softPatch(pen, x, y, radius, colour) {
  const fade = pen.createRadialGradient(x, y, 0, x, y, radius);
  fade.addColorStop(0, colour);
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  pen.fillStyle = fade;
  pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** Mars: rust red, with darker and paler regions, craters, and a white polar cap. */
export function marsPicture() {
  return drawAPicture(1024, 512, (pen, width, height) => {
    const random = sameRandomNumbersEveryTime(7);
    pen.fillStyle = '#b4532e';
    pen.fillRect(0, 0, width, height);
    for (let region = 0; region < 260; region++) {
      const [x, y, radius] = [random() * width, height * 0.12 + random() * height * 0.76, 20 + random() * 90];
      softPatch(pen, x, y, radius, random() < 0.55 ? 'rgba(70,28,18,0.35)' : 'rgba(232,150,100,0.28)');
    }
    for (let crater = 0; crater < 120; crater++) {
      const [x, y, radius] = [random() * width, height * 0.15 + random() * height * 0.7, 2 + random() ** 2 * 16];
      pen.strokeStyle = 'rgba(255,200,160,0.35)';
      pen.lineWidth = 1.2;
      pen.beginPath();
      pen.arc(x, y, radius, 0, Math.PI * 2);
      pen.stroke();
      pen.fillStyle = 'rgba(60,24,14,0.3)';
      pen.fill();
    }
    const cap = pen.createLinearGradient(0, 0, 0, height * 0.1);
    cap.addColorStop(0, 'rgba(255,245,240,0.95)');
    cap.addColorStop(1, 'rgba(255,245,240,0)');
    pen.fillStyle = cap;
    pen.fillRect(0, 0, width, height * 0.1);
  });
}

/** A soft white glow (a speck of dust in the light). */
export function glowPicture() {
  return drawAPicture(128, 128, (pen) => {
    const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255,255,255,1)');
    fade.addColorStop(0.4, 'rgba(255,255,255,0.4)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 128, 128);
  });
}

/** A bank of cloud: many soft white puffs. */
export function cloudPicture() {
  return drawAPicture(512, 256, (pen, width, height) => {
    const random = sameRandomNumbersEveryTime(3);
    for (let puff = 0; puff < 70; puff++) {
      softPatch(pen, width * 0.12 + random() * width * 0.76, height * 0.3 + random() * height * 0.4, 30 + random() * 70, 'rgba(255,255,255,0.32)');
    }
  });
}

/** A light beam's look: bright at the window, gone at the floor, soft at both sides. */
export function beamPicture() {
  return drawAPicture(64, 256, (pen, width, height) => {
    const down = pen.createLinearGradient(0, 0, 0, height);
    down.addColorStop(0, 'rgba(255,255,255,0.55)');
    down.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = down;
    pen.fillRect(0, 0, width, height);
    const sides = pen.createLinearGradient(0, 0, width, 0);
    sides.addColorStop(0, 'rgba(0,0,0,1)');
    sides.addColorStop(0.2, 'rgba(0,0,0,0)');
    sides.addColorStop(0.8, 'rgba(0,0,0,0)');
    sides.addColorStop(1, 'rgba(0,0,0,1)');
    pen.globalCompositeOperation = 'destination-out'; // rub the sides out
    pen.fillStyle = sides;
    pen.fillRect(0, 0, width, height);
  });
}

/** The printer's screen, showing a glowing word. */
export function screenPicture(word, colour = '#7ef0c0') {
  return drawAPicture(256, 128, (pen, width, height) => {
    pen.fillStyle = '#071a14';
    pen.fillRect(0, 0, width, height);
    pen.font = '700 46px ui-monospace, Consolas, monospace';
    pen.fillStyle = colour;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.shadowColor = colour;
    pen.shadowBlur = 14;
    pen.fillText(word, width / 2, height / 2 + 2);
  });
}
