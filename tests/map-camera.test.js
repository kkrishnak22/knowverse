import test from 'node:test';
import assert from 'node:assert/strict';
import { keepBetween, shareOfTheWayThisFrame, zoomAroundAPoint, mapPointUnder, glideCameraToward, cameraThatShowsTheBox, Glide } from '../app/shared/motion/map-camera.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test('keepBetween keeps a value inside its range', () => {
  assert.equal(keepBetween(5, 0, 3), 3);
  assert.equal(keepBetween(-1, 0, 3), 0);
  assert.equal(keepBetween(2, 0, 3), 2);
});

test('zooming around a point keeps the map point under the pointer', () => {
  const camera = { x: 40, y: -20, zoom: 1.5 };
  const before = mapPointUnder(camera, 300, 200);
  const after = mapPointUnder(zoomAroundAPoint(camera, 300, 200, 3), 300, 200);
  near(before.x, after.x);
  near(before.y, after.y);
});

test('easing is frame-rate independent: two half steps equal one full step', () => {
  const one = shareOfTheWayThisFrame(32, 110);
  const half = shareOfTheWayThisFrame(16, 110);
  near(1 - one, (1 - half) * (1 - half));
});

test('glideCameraToward reaches the target and reports arrival', () => {
  const camera = { x: 0, y: 0, zoom: 1 };
  const target = { x: 200, y: -80, zoom: 2 };
  let done = false;
  for (let i = 0; i < 200 && !done; i++) done = glideCameraToward(camera, target, 16.7);
  assert.ok(done, 'arrives within 200 frames');
  assert.deepEqual(camera, target);
});

test('glideCameraToward covers the same ground at 60 Hz and 120 Hz', () => {
  const a = { x: 0, y: 0, zoom: 1 };
  const b = { x: 0, y: 0, zoom: 1 };
  const target = { x: 300, y: 0, zoom: 1 };
  for (let i = 0; i < 6; i++) glideCameraToward(a, target, 16);
  for (let i = 0; i < 12; i++) glideCameraToward(b, target, 8);
  near(a.x, b.x, 1e-6);
});

test('cameraThatShowsTheBox centres the box and respects the margin and zoom limits', () => {
  const camera = cameraThatShowsTheBox({ left: -100, top: -50, right: 100, bottom: 50 }, { width: 800, height: 600 }, { margin: 50, mostZoom: 2 });
  near(camera.zoom, 2); // 800 / 300 = 2.67 and 600 / 200 = 3, capped at mostZoom
  near(camera.x, 400);
  near(camera.y, 300);
  const tight = cameraThatShowsTheBox({ left: 0, top: 0, right: 4000, bottom: 100 }, { width: 800, height: 600 });
  near(tight.zoom, 0.2);
});

test('a flick glides, slows down and stops', () => {
  const glide = new Glide();
  for (let t = 0; t <= 60; t += 10) glide.followThePointer(t * 2, 0, t); // 2 px/ms to the right
  assert.ok(glide.letGo(60));
  let travelled = 0;
  let frames = 0;
  while (glide.isGliding && frames < 1000) {
    travelled += glide.moveFor(16.7).across;
    frames++;
  }
  assert.ok(!glide.isGliding, 'comes to rest');
  assert.ok(travelled > 100, `glides a useful distance (${travelled.toFixed(0)}px)`);
  assert.ok(travelled < 2 * 240 + 1, "never exceeds velocity × friction");
});

test('no glide when the pointer was held still before release', () => {
  const glide = new Glide();
  glide.followThePointer(0, 0, 0);
  glide.followThePointer(100, 0, 20);
  assert.equal(glide.letGo(400), false);
  assert.deepEqual(glide.moveFor(16), { across: 0, down: 0 });
});

test('glide distance does not depend on frame rate', () => {
  const run = (dt) => {
    const glide = new Glide();
    glide.followThePointer(0, 0, 0);
    glide.followThePointer(60, 30, 40);
    glide.letGo(40);
    let x = 0;
    for (let t = 0; t < 4000 && glide.isGliding; t += dt) x += glide.moveFor(dt).across;
    return x;
  };
  near(run(16), run(8), 3);
});
