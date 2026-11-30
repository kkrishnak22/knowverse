// Earth and Mars in 3D for mission 4's "idea" (see ./ideas.js): two lit planets, a starfield and a
// radio signal that travels along an arc from one to the other, with HTML labels kept on the
// planets. It draws only when asked (render()), so it costs nothing between frames of a tween,
// and three.js is loaded only when this mission is explained.

/** A seeded random number generator, so the planets look the same every time. */
function random(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** A planet's surface painted on a 2D canvas: a base colour with soft patches. */
function surface(base, patches, seed, bands = false) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  const r = random(seed);
  for (let i = 0; i < 140; i++) {
    const [color, alpha] = patches[i % patches.length];
    g.fillStyle = color;
    g.globalAlpha = alpha * (0.4 + r() * 0.6);
    g.beginPath();
    g.ellipse(r() * c.width, (bands ? 0.15 + r() * 0.7 : r()) * c.height, 10 + r() * 60, 6 + r() * 30, r() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  return c;
}

/** A soft round glow, for the signal. */
function glow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(127,216,255,0.9)');
  grad.addColorStop(1, 'rgba(127,216,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return c;
}

export async function createSpace(host) {
  const THREE = await import('../../../vendor/three.js');
  const canvas = document.createElement('canvas');
  canvas.className = 'kvx-idea-canvas';
  const labelLayer = document.createElement('div');
  labelLayer.className = 'kvx-idea-labels';
  const tag = (cls) => {
    const el = document.createElement('div');
    el.className = `kvx-idea-label ${cls}`;
    labelLayer.append(el);
    return el;
  };
  const earthLabel = tag('planet');
  const marsLabel = tag('planet');
  const signalTag = tag('signal');
  const clock = tag('clock');
  host.append(canvas, labelLayer);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 200);
  camera.position.set(0, 1.4, 10.5);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
  sun.position.set(-6, 3, 6);
  scene.add(sun);

  const disposables = [];
  const keep = (x) => (disposables.push(x), x);
  const planet = (radius, canvasMap, x) => {
    const tex = keep(new THREE.CanvasTexture(canvasMap));
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(keep(new THREE.SphereGeometry(radius, 64, 40)), keep(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 })));
    mesh.position.set(x, 0, 0);
    mesh.rotation.z = 0.25;
    scene.add(mesh);
    return mesh;
  };
  const earth = planet(1.15, surface('#1d5fb8', [['#2f8f4e', 0.9], ['#3fa560', 0.8], ['#ffffff', 0.35], ['#c9b37a', 0.5]], 7), -3.6);
  const mars = planet(0.68, surface('#b8532c', [['#8a3a1e', 0.7], ['#d6773f', 0.6], ['#5e2a17', 0.5]], 11, true), 3.8);

  // Stars on a far sphere.
  const r = random(3);
  const pts = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const u = r() * 2 - 1;
    const a = r() * Math.PI * 2;
    const rad = 60 + r() * 20;
    pts.set([Math.sqrt(1 - u * u) * Math.cos(a) * rad, u * rad, Math.sqrt(1 - u * u) * Math.sin(a) * rad - 30], i * 3);
  }
  const starGeo = keep(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  scene.add(new THREE.Points(starGeo, keep(new THREE.PointsMaterial({ color: 0xcfd6e6, size: 0.12, sizeAttenuation: true }))));

  // The radio path: an arc from Earth to Mars, dashed, and the signal that travels along it.
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-2.4, 0.3, 0), new THREE.Vector3(0, 2.2, 0.5), new THREE.Vector3(3.1, 0.2, 0));
  const pathGeo = keep(new THREE.BufferGeometry().setFromPoints(curve.getPoints(80)));
  const path = new THREE.Line(pathGeo, keep(new THREE.LineDashedMaterial({ color: 0x7fd8ff, dashSize: 0.14, gapSize: 0.1, transparent: true, opacity: 0.55 })));
  path.computeLineDistances();
  scene.add(path);
  const glowTex = keep(new THREE.CanvasTexture(glow()));
  const signal = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex, depthWrite: false, transparent: true })));
  signal.scale.set(0.7, 0.7, 0.7);
  scene.add(signal);

  let signalAt = null;
  const v = new THREE.Vector3();
  function project(obj, dy = 0) {
    v.copy(obj.position);
    v.y += dy;
    v.project(camera);
    return { x: (v.x * 0.5 + 0.5) * canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * canvas.clientHeight };
  }
  const place = (el, p) => (el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`);

  function resize() {
    const w = host.clientWidth || 800;
    const h = host.clientHeight || 450;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // A narrow (phone) stage: pull back so both planets stay in view.
      camera.position.z = w / h < 1.2 ? 17 : 10.5;
      camera.updateProjectionMatrix();
    }
  }

  return {
    labels(a, b) {
      earthLabel.textContent = a;
      marsLabel.textContent = b;
    },
    setSignal(k) {
      signalAt = k;
      signal.visible = k != null;
      signalTag.hidden = clock.hidden = k == null;
      if (k != null) signal.position.copy(curve.getPoint(Math.max(0, Math.min(1, k))));
    },
    setTag(text) {
      signalTag.textContent = text;
      signalTag.classList.toggle('empty', !text);
    },
    setClock(text) {
      clock.textContent = text;
    },
    spin(k) {
      earth.rotation.y = k * 0.6;
      mars.rotation.y = -k * 0.4;
    },
    render() {
      resize();
      renderer.render(scene, camera);
      place(earthLabel, project(earth, -1.6));
      place(marsLabel, project(mars, -1.1));
      if (signalAt != null) {
        place(signalTag, project(signal, 0.55));
        place(clock, project({ position: new THREE.Vector3(0, 3.1, 0) })); // above the arc, clear of the inset below
      }
    },
    dispose() {
      for (const d of disposables) d.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
      labelLayer.remove();
    },
  };
}
