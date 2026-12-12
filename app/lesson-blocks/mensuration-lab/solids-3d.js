// Three.js 3D solid & net builders + mensuration formula calculators.

import * as THREE from '../../../outside-libraries/three.js';

const PI = Math.PI;
const round2 = (n) => Math.round(n * 100) / 100;

function makeFaceMesh(width, height, color, opacity = 0.76) {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, height);
  const mat = new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    roughness: 0.45,
    metalness: 0.08,
  });
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.85 }),
  );
  group.add(new THREE.Mesh(geo, mat), edges);
  return group;
}

function buildBoxNet(l, b, h, unfold) {
  const root = new THREE.Group();
  const angle = unfold * (PI / 2);

  const bottom = makeFaceMesh(l, b, 0x38bdf8);
  bottom.rotation.x = -PI / 2;
  root.add(bottom);

  const frontPivot = new THREE.Group();
  frontPivot.position.set(0, 0, b / 2);
  const front = makeFaceMesh(l, h, 0x2dd4bf);
  front.position.set(0, h / 2, 0);
  frontPivot.add(front);
  frontPivot.rotation.x = angle;
  root.add(frontPivot);

  const backPivot = new THREE.Group();
  backPivot.position.set(0, 0, -b / 2);
  const back = makeFaceMesh(l, h, 0x2dd4bf);
  back.position.set(0, h / 2, 0);
  backPivot.add(back);
  backPivot.rotation.x = -angle;
  root.add(backPivot);

  const topPivot = new THREE.Group();
  topPivot.position.set(0, h, 0);
  const top = makeFaceMesh(l, b, 0x818cf8);
  top.position.set(0, b / 2, 0);
  topPivot.add(top);
  topPivot.rotation.x = PI / 2 - angle;
  backPivot.add(topPivot);

  const leftPivot = new THREE.Group();
  leftPivot.position.set(-l / 2, 0, 0);
  const left = makeFaceMesh(b, h, 0xfbbf24);
  left.rotation.y = PI / 2;
  left.position.set(0, h / 2, 0);
  leftPivot.add(left);
  leftPivot.rotation.z = angle;
  root.add(leftPivot);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(l / 2, 0, 0);
  const right = makeFaceMesh(b, h, 0xfbbf24);
  right.rotation.y = PI / 2;
  right.position.set(0, h / 2, 0);
  rightPivot.add(right);
  rightPivot.rotation.z = -angle;
  root.add(rightPivot);

  root.position.y = -h * 0.25 * (1 - unfold);
  return root;
}

function buildCylinderNet(r, h, unfold) {
  const root = new THREE.Group();
  const segs = 36;
  const thetaMax = 2 * PI * (1 - unfold * 0.999);

  if (unfold < 0.98) {
    const cylGeo = new THREE.CylinderGeometry(r, r, h, segs, 1, true, 0, Math.max(0.05, thetaMax));
    const cylMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.76 * (1 - unfold * 0.7),
      side: THREE.DoubleSide,
      roughness: 0.45,
    });
    const cyl = new THREE.Mesh(cylGeo, cylMat);
    cyl.position.y = h / 2;
    root.add(cyl);
  }

  if (unfold > 0.02) {
    const rect = makeFaceMesh(2 * PI * r * unfold, h, 0x2dd4bf, 0.76 * unfold);
    rect.position.set(0, (h / 2) * (1 - unfold) + 0.01, 0);
    rect.rotation.x = -unfold * (PI / 2);
    root.add(rect);
  }

  const capGeo = new THREE.CircleGeometry(r, segs);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    roughness: 0.45,
  });

  const bottomCap = new THREE.Mesh(capGeo, capMat);
  bottomCap.rotation.x = -PI / 2;
  bottomCap.position.set(0, 0.02, unfold * (h / 2 + r + 0.35));

  const topCap = new THREE.Mesh(capGeo, capMat);
  topCap.rotation.x = -PI / 2;
  topCap.position.set(0, h * (1 - unfold) + 0.02, -unfold * (h / 2 + r + 0.35));

  root.add(bottomCap, topCap);
  root.position.y = -h * 0.35 * (1 - unfold);
  return root;
}

export function statsFor(state) {
  const { shape, l, b, h, r } = state;
  if (shape === 'cube') {
    const lsa = 4 * l * l;
    const tsa = 6 * l * l;
    const vol = l * l * l;
    return {
      lsaLabel: 'Lateral Surface Area (4 walls)',
      lsaFormula: `4a² = 4 × ${l}²`,
      lsaVal: `${round2(lsa)} cm²`,
      tsaFormula: `6a² = 6 × ${l}²`,
      tsaVal: `${round2(tsa)} cm²`,
      tsaNum: round2(tsa),
      volFormula: `a³ = ${l}³`,
      volVal: `${round2(vol)} cm³`,
    };
  }
  if (shape === 'cuboid') {
    const lsa = 2 * h * (l + b);
    const tsa = 2 * (l * b + b * h + h * l);
    const vol = l * b * h;
    return {
      lsaLabel: 'Lateral Surface Area (4 walls)',
      lsaFormula: `2h(l + b) = 2×${h}×(${l} + ${b})`,
      lsaVal: `${round2(lsa)} cm²`,
      tsaFormula: `2(lb + bh + hl) = 2(${l * b} + ${b * h} + ${h * l})`,
      tsaVal: `${round2(tsa)} cm²`,
      tsaNum: round2(tsa),
      volFormula: `l × b × h = ${l} × ${b} × ${h}`,
      volVal: `${round2(vol)} cm³`,
    };
  }
  const csa = 2 * PI * r * h;
  const tsa = 2 * PI * r * (r + h);
  const vol = PI * r * r * h;
  return {
    lsaLabel: 'Curved Surface Area (CSA)',
    lsaFormula: `2πrh = 2 × π × ${r} × ${h}`,
    lsaVal: `${round2(csa)} cm²`,
    tsaFormula: `2πr(r + h) = 2 × π × ${r} × (${r} + ${h})`,
    tsaVal: `${round2(tsa)} cm²`,
    tsaNum: round2(tsa),
    volFormula: `πr²h = π × ${r}² × ${h}`,
    volVal: `${round2(vol)} cm³`,
  };
}

export function mountThreeStage(canvasBox, state) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  canvasBox.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
  dirLight.position.set(6, 10, 7);
  const grid = new THREE.GridHelper(24, 24, 0x38bdf8, 0x334155);
  grid.position.y = -2.2;
  scene.add(new THREE.AmbientLight(0xffffff, 0.85), dirLight, grid);

  let solidGroup = new THREE.Group();
  scene.add(solidGroup);

  function draw() {
    const dist = 13 + state.unfold * 4;
    camera.position.set(
      dist * Math.cos(state.pitch) * Math.sin(state.yaw),
      dist * Math.sin(state.pitch) + 1.2,
      dist * Math.cos(state.pitch) * Math.cos(state.yaw),
    );
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }

  // The old solid's shapes and colours stay in the graphics card's memory until told to go.
  function throwAwayTheOldSolid() {
    scene.remove(solidGroup);
    solidGroup.traverse((part) => { part.geometry?.dispose(); part.material?.dispose(); });
  }

  function rebuild() {
    throwAwayTheOldSolid();
    if (state.shape === 'cube') solidGroup = buildBoxNet(state.l, state.l, state.l, state.unfold);
    else if (state.shape === 'cuboid') solidGroup = buildBoxNet(state.l, state.b, state.h, state.unfold);
    else solidGroup = buildCylinderNet(state.r, state.h, state.unfold);
    scene.add(solidGroup);
    draw();
  }

  function resize() {
    const w = Math.max(240, canvasBox.clientWidth);
    const h = Math.max(240, canvasBox.clientHeight);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  }

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  const onDown = (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; };
  const onMove = (e) => {
    if (!dragging) return;
    state.yaw -= (e.clientX - lastX) * 0.01;
    state.pitch = Math.max(-0.2, Math.min(1.35, state.pitch + (e.clientY - lastY) * 0.01));
    lastX = e.clientX;
    lastY = e.clientY;
    draw();
  };
  const onUp = () => { dragging = false; };
  canvasBox.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  const resizeObs = new ResizeObserver(resize);
  resizeObs.observe(canvasBox);
  resize();

  return {
    rebuild,
    dispose() {
      resizeObs.disconnect();
      canvasBox.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      throwAwayTheOldSolid();
      renderer.dispose();
    },
  };
}
