// Home: the multiverse. Every universe is a galaxy node on the same canvas graph engine
// that draws each universe's own knowledge graph (app/shared/graph-drawer/graph.js), so panning, zooming,
// dragging and focus animations behave identically at both levels.

import { findOnPage, changeTheAddress, whenKeyPressed } from '../shared/browser-words.js';
import { make, makeIcon, howMany } from '../shared/page-pieces.js';
import { library } from '../notes/all-notes.js';
import { universeSummary } from '../notes/search-the-notes.js';
import { NoteGraph } from '../shared/graph-drawer/graph.js';
import { makeTheUniverseCard } from './universe-card.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

/**
 * Pre-render a spiral galaxy in the universe's colours. It is drawn once at high resolution and
 * then halved repeatedly into a mip chain; the graph engine draws whichever copy matches the
 * on-screen size, so galaxies stay smooth and cheap at every zoom level.
 */
function galaxySprite(u) {
  const size = 1024;
  const R = size / 2 - 24;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.translate(size / 2, size / 2);
  g.globalCompositeOperation = 'lighter'; // stars add up where they overlap, like real light
  const core = rgb(u.core);
  const accent = rgb(u.accent);
  const dust = rgb(u.secondary);
  const dot = (x, y, radius, [cr, cg, cb], alpha) => {
    g.fillStyle = `rgba(${cr},${cg},${cb},${alpha})`;
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fill();
  };
  const armPoint = (spreadScale) => {
    const r = Math.pow(Math.random(), 2) * R;
    const arm = Math.random() < 0.5 ? 0 : Math.PI;
    const angle = arm + (r / R) * 4.6;
    const spread = () => (Math.random() - 0.5) * 2 * Math.pow(Math.random(), 2.2) * spreadScale * (r + 20);
    return { x: Math.cos(angle) * r + spread(), y: Math.sin(angle) * r + spread(), r };
  };

  // Soft haze under everything
  const haze = g.createRadialGradient(0, 0, 0, 0, 0, R);
  // Baked-in halo: the soft colour glow around each galaxy (drawn here once, not every frame).
  haze.addColorStop(0, `rgba(${accent.join(',')},0.42)`);
  haze.addColorStop(0.3, `rgba(${accent.join(',')},0.2)`);
  haze.addColorStop(0.65, `rgba(${accent.join(',')},0.06)`);
  haze.addColorStop(1, `rgba(${accent.join(',')},0)`);
  g.fillStyle = haze;
  g.fillRect(-size / 2, -size / 2, size, size);

  // Nebula: many faint, wider specks that blend into glowing arms when shrunk
  for (let i = 0; i < 5000; i++) {
    const p = armPoint(0.5);
    dot(p.x, p.y, 3 + Math.random() * 5, mix(accent, dust, Math.random()), 0.035);
  }
  // Stars: small and crisp, warm-white near the core, the universe's colour further out
  for (let i = 0; i < 6000; i++) {
    const p = armPoint(0.38);
    const color = mix(core, i % 3 === 0 ? dust : accent, Math.min(1, p.r / R + 0.1));
    dot(p.x, p.y, 0.7 + Math.pow(Math.random(), 4) * 2.4, color, 0.5 + Math.random() * 0.5);
  }
  // A few bright foreground stars with small halos
  for (let i = 0; i < 70; i++) {
    const r = Math.sqrt(Math.random()) * R * 0.95;
    const a = Math.random() * Math.PI * 2;
    dot(Math.cos(a) * r, Math.sin(a) * r, 6, [255, 255, 255], 0.06);
    dot(Math.cos(a) * r, Math.sin(a) * r, 1.6 + Math.random() * 1.4, [255, 255, 255], 0.95);
  }
  // Bright core
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.5);
  glow.addColorStop(0, 'rgba(255,253,247,1)');
  glow.addColorStop(0.15, `rgba(${core.join(',')},0.75)`);
  glow.addColorStop(0.45, `rgba(${accent.join(',')},0.25)`);
  glow.addColorStop(1, `rgba(${accent.join(',')},0)`);
  g.fillStyle = glow;
  g.beginPath();
  g.arc(0, 0, R * 0.5, 0, Math.PI * 2);
  g.fill();

  // Mip chain: halve step by step (each step averages neighbouring pixels) down to 64px.
  const levels = [c];
  while (levels.at(-1).width > 64) {
    const prev = levels.at(-1);
    const next = document.createElement('canvas');
    next.width = next.height = prev.width / 2;
    const ng = next.getContext('2d');
    ng.imageSmoothingQuality = 'high';
    ng.drawImage(prev, 0, 0, next.width, next.height);
    levels.push(next);
  }
  return levels;
}

// The universes are laid out in 3D (x, y, z in multiverse.json) and seen through a fixed
// camera, as in the original prototype: nearer universes appear larger and lower, farther
// ones smaller and higher. Projecting once gives the 2D map its depth without a 3D engine.
const CAMERA = { yaw: 0.05, pitch: 0.22, distance: 28, fov: 48 };
const WORLD = { x: 18, y: 14, z: 1.5 };
const MAP_HALF_HEIGHT = 330; // map units for half the camera's view height
const MAP_STRETCH_X = 1.25; // a little wider than the camera saw, so neighbouring labels don't collide

function project(u) {
  const { yaw, pitch, distance, fov } = CAMERA;
  const cam = [distance * Math.cos(pitch) * Math.sin(yaw), distance * Math.sin(pitch), distance * Math.cos(pitch) * Math.cos(yaw)];
  const len = Math.hypot(...cam);
  const f = cam.map((c) => -c / len); // looking at the origin
  const right = [f[2], 0, -f[0]].map((c, _, r) => c / Math.hypot(...r)); // forward × up
  const up = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]];
  const v = [u.x * WORLD.x - cam[0], u.y * WORLD.y - cam[1], u.z * WORLD.z - cam[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const depth = dot(v, f);
  const k = MAP_HALF_HEIGHT / (depth * Math.tan(((fov / 2) * Math.PI) / 180));
  return {
    x: -dot(v, right) * k * MAP_STRETCH_X,
    y: dot(v, up) * k, // `right` and `up` both point the opposite way, which suits canvas y-down
    // The prototype's galaxies have a 3.6 × scale world radius; most stars sit in the inner 70%.
    size: (3.6 * (u.scale || 1) * k * 0.7) / 3.4,
    depth,
  };
}

/** Stable pseudo-random bend for a connection, so the curves don't change between visits. */
function bendFor(a, b) {
  let hsh = 0;
  for (const ch of a + b) hsh = (hsh * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(hsh) % 1000) / 1000 - 0.5) * 70;
}

export function open(el) {
  el.className = 'graph-view mv-view';
  const summaries = new Map(library.universes.map((u) => [u.id, universeSummary(u.id)]));
  const universeWithId = (id) => library.universes.find((u) => u.id === id) || null;
  const enter = (id) => changeTheAddress(`#/u/${id}`); // a universe opens on its knowledge graph

  const canvas = make('canvas', { 'aria-label': 'Multiverse map' });
  let graph = null;
  const card = makeTheUniverseCard({
    summaryOf: (id) => summaries.get(id),
    placeOf: (id) => graph.placeOnScreenOf(id),
    enter,
  });
  const closeTheCard = () => {
    card.close();
    graph.choose(null);
  };
  el.append(
    make('div', { class: 'graph-canvas' }, canvas),
    theTitleAndSearch(() => graph, (id) => keepTheCardOpenFor(id)),
    theZoomButtons(() => graph, closeTheCard),
    make('div', { class: 'hud hint' }, 'Point at a universe to see it · click to keep it open · double-click to open its knowledge graph'),
    card.piece,
  );

  graph = new NoteGraph(canvas, {
    sparksAlongLinks: true,
    keepDotsNearHome: true,
    mostZoom: 2.4,
    whenPointedAt: (dot) => card.pointedAt(dot && universeWithId(dot.id)),
    whenChosen: (dot) => (dot ? keepTheCardOpenFor(dot.id) : closeTheCard()),
    whenOpened: (dot) => enter(dot.id),
    whenTheMapMoves: closeTheCard, // the card would no longer sit beside its galaxy
  });
  showTheUniverses(graph, summaries);
  graph.start();

  function keepTheCardOpenFor(id) {
    graph.choose(id);
    card.keepOpenFor(universeWithId(id));
  }

  const stopListeningForKeys = whenKeyPressed((key) => {
    const universe = card.universeShown();
    if (findOnPage('.backdrop') || !universe) return;
    if (key.name === 'Escape') closeTheCard();
    else if (key.name === 'Enter' && !key.cameFrom('input, button, a')) enter(universe.id);
  });

  return () => {
    stopListeningForKeys();
    card.close();
    graph.close();
  };
}

/** The title in the top-left corner, with a box that lights up universes by name. */
function theTitleAndSearch(theGraph, keepTheCardOpenFor) {
  return make('div', { class: 'hud hud-tl' },
    make('span', { class: 'mv-eyebrow' }, library.tagline),
    make('h1', {}, 'Explore knowledge across universes'),
    make('p', { class: 'hud-stats' }, `${howMany(library.universes.length, 'universe')} · ${howMany(library.allNotes.length, 'note')}`),
    make('div', { class: 'hud-filter-wrap' }, makeIcon('search'), make('input', { class: 'hud-filter', type: 'text', placeholder: 'Highlight universes…', spellcheck: 'false', 'aria-label': 'Highlight universes',
      oninput: (typing) => {
        const words = typing.target.value.trim().toLowerCase();
        theGraph().markMatches(words ? new Set(library.universes.filter((u) => u.name.toLowerCase().includes(words)).map((u) => u.id)) : null);
      },
      onkeydown: (press) => {
        const graph = theGraph();
        if (press.key === 'Enter' && graph.matches?.size) keepTheCardOpenFor([...graph.matches][0]);
        if (press.key === 'Escape') {
          press.target.value = '';
          graph.markMatches(null);
        }
      } })));
}

/** Zoom in, zoom out, and fit every universe on screen. */
function theZoomButtons(theGraph, closeTheCard) {
  const button = (icon, words, whenPressed) => make('button', { class: 'icon-btn', title: words, 'aria-label': words, onclick: whenPressed }, makeIcon(icon));
  return make('div', { class: 'hud controls' },
    button('plus', 'Zoom in', () => theGraph().zoomBy(1.4)),
    button('minus', 'Zoom out', () => theGraph().zoomBy(1 / 1.4)),
    button('fit', 'Fit to screen', () => {
      closeTheCard();
      theGraph().fitOnScreen();
    }));
}

/** Put every universe on the map as a galaxy, with the links between universes. */
function showTheUniverses(graph, summaries) {
  const placed = library.universes
    .map((u) => ({ u, p: project(u) }))
    .sort((a, b) => b.p.depth - a.p.depth); // far first, so nearer galaxies draw on top
  graph.show(
    placed.map(({ u, p }) => ({
      id: u.id,
      title: u.name,
      sub: summaries.get(u.id).notes ? howMany(summaries.get(u.id).notes, 'note') : 'Universe',
      type: 'universe',
      category: '',
      color: u.accent,
      sprite: galaxySprite(u),
      tilt: u.tilt?.[2] || 0,
      spin: (u.speed || 0.4) / 0.4,
      size: p.size,
      homeX: p.x,
      homeY: p.y,
    })),
    library.universeLinks.map(([source, target]) => ({ source, target, kind: 'web', bend: bendFor(source, target) })),
  );
}
