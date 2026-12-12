// Where a graph's camera should be, and which dot is where.
//
// The camera is { x, y, zoom } (see app/shared/motion/map-camera.js). `graph.roomOnTheRight` is the width
// covered by a side panel: the graph centres itself in the space left of it.

import { keepBetween, mapPointUnder } from '../motion/map-camera.js';

export const LEAST_ZOOM = 0.15;

/** Is this dot shown, or is its category hidden? */
export const isShown = (graph, dot) => !graph.hiddenCategories.has(dot.category || '');

/** The width of the space the graph has, left of any side panel. */
const roomLeft = (graph) => Math.max(120, graph.width - graph.roomOnTheRight);

/** The camera that shows every dot that is shown, with room around them. */
export function cameraThatShowsEveryDot(graph) {
  const shown = graph.dots.filter((dot) => isShown(graph, dot));
  if (!shown.length) return { x: graph.width / 2, y: graph.height / 2, zoom: 1 };
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const dot of shown) {
    left = Math.min(left, dot.x);
    right = Math.max(right, dot.x);
    top = Math.min(top, dot.y);
    bottom = Math.max(bottom, dot.y);
  }
  const small = graph.options.small;
  const margin = small ? 36 : Math.max(90, ...shown.map((dot) => (dot.sprite ? dot.radius * 3.8 : 0))); // a galaxy is wider than its dot
  const width = roomLeft(graph);
  const zoom = keepBetween(Math.min(width / (right - left + margin * 2), graph.height / (bottom - top + margin * 2)), LEAST_ZOOM, small ? 1.5 : 1.35);
  return { zoom, x: width / 2 - ((left + right) / 2) * zoom, y: graph.height / 2 - ((top + bottom) / 2) * zoom };
}

/** The camera with this dot in the middle of the space, at this zoom. */
export function cameraOnDot(graph, dot, zoom) {
  return { zoom, x: (graph.width - graph.roomOnTheRight) / 2 - dot.x * zoom, y: graph.height / 2 - dot.y * zoom };
}

/** The shown dot nearest a point on the map, if one is closer than `reach` (map pixels). */
function nearestDot(graph, point, reach, reachOf = () => reach) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const dot of graph.dots) {
    if (!isShown(graph, dot)) continue;
    const distance = Math.hypot(dot.x - point.x, dot.y - point.y);
    if (distance < reachOf(dot) && distance < nearestDistance) {
      nearest = dot;
      nearestDistance = distance;
    }
  }
  return nearest;
}

/** The shown dot nearest the middle of the space, if one is within `reach` screen pixels of it. */
export function dotNearestTheMiddle(graph, reach = 220) {
  const middle = mapPointUnder(graph.camera, (graph.width - graph.roomOnTheRight) / 2, graph.height / 2);
  return nearestDot(graph, middle, reach / graph.camera.zoom);
}

/** The dot under a screen point. Small dots can be pointed at from a little way off. */
export function dotUnder(graph, x, y) {
  const { zoom } = graph.camera;
  const reachOf = (dot) => Math.max(dot.radius * (dot.sprite ? 2.2 : 1) + 3, 9 / zoom);
  return nearestDot(graph, mapPointUnder(graph.camera, x, y), Infinity, reachOf);
}
