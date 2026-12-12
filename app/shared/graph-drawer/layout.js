// Where the dots of a graph start, and how they push and pull each other until they settle.
//
// Every dot pushes every other dot away (heavier dots push harder), and every link pulls its two
// dots toward a comfortable length, like a spring. A gentle pull toward the middle keeps the whole
// graph together. `graph.energy` starts at 1 and fades a little every step; the pushing and pulling
// fade with it, so the dots slow down and come to rest. Below SETTLED they have stopped.
//
// A dot here is { x, y, speedX, speedY, type, radius, held, homeX, homeY }; a link is
// { from, to, kind }, where kind is 'tree' (a note and the note it belongs under), 'bridge',
// 'web' (only for show: it does not pull) or a plain link between notes.

const FULL_CIRCLE = Math.PI * 2;
export const SETTLED = 0.004;

const RADIUS = { universe: 30, hub: 15, category: 9.5, topic: 5.5, subtopic: 3.8 };
const WEIGHT = { universe: 6, hub: 9, category: 2.2, topic: 1.2, subtopic: 0.6 };
const PUSH_REACH = 700; // pixels: dots further apart than this do not push each other
const TOP_SPEED = 30; // pixels a step
const SLOWING = 0.8; // each step a dot keeps this share of its speed

/** How big a dot is drawn: by its type, a topic a little bigger for each link. A small graph draws smaller. */
export function radiusOf(dot, small) {
  if (dot.size != null) return dot.size;
  const extraForLinks = dot.type === 'topic' ? Math.min(dot.linkCount, 8) * 0.35 : 0;
  return (RADIUS[dot.type] + extraForLinks) * (small ? 0.8 : 1);
}

/**
 * Lay the dots out in rings around the dots at the top (each note around the note it belongs
 * under), so groups start untangled. A dot that was already on screen keeps its place.
 * Gives back true when most dots are new (a fresh layout rather than an update).
 */
export function placeDotsToStart(graph, placesBefore) {
  const { dots, links, options } = graph;
  const dotsUnder = new Map(dots.map((dot) => [dot.id, []]));
  const belongsUnderAnother = new Set();
  for (const link of links) {
    if (link.kind !== 'tree') continue;
    dotsUnder.get(link.from.id).push(link.to);
    belongsUnderAnother.add(link.to.id);
  }
  const startTight = options.keepDotsNearHome ? 0.6 : options.small ? 0.5 : 0.3; // they spread out from there
  let keptTheirPlace = 0;

  const place = (dot, x, y, direction, spread, depth) => {
    const before = placesBefore.get(dot.id);
    if (before) {
      dot.x = before.x;
      dot.y = before.y;
      keptTheirPlace++;
    } else {
      dot.x = x * startTight + (Math.random() - 0.5) * 4;
      dot.y = y * startTight + (Math.random() - 0.5) * 4;
    }
    const under = dotsUnder.get(dot.id);
    const distance = [230, 120, 60, 40][Math.min(depth, 3)];
    under.forEach((child, number) => {
      const fannedOut = under.length === 1 ? 0 : (number / (under.length - 1) - 0.5) * spread;
      const towards = depth === 0 ? (number / under.length) * FULL_CIRCLE : direction + fannedOut;
      place(child, x + Math.cos(towards) * distance, y + Math.sin(towards) * distance, towards, Math.min(spread, 2.2) * 0.75, depth + 1);
    });
  };

  const topDots = dots.filter((dot) => !belongsUnderAnother.has(dot.id));
  topDots.forEach((top, number) => {
    const inTheMiddle = top.type === 'hub' || topDots.length === 1;
    const direction = (number / Math.max(1, topDots.length)) * FULL_CIRCLE;
    if (top.homeX != null) place(top, top.homeX, top.homeY, direction, 2.4, 1);
    else if (inTheMiddle) place(top, 0, 0, direction, 2.4, 0);
    else place(top, Math.cos(direction) * 420, Math.sin(direction) * 420, direction, 2.4, 1);
  });
  return keptTheirPlace < dots.length / 2;
}

/** Every pair of dots that are near each other pushes apart. */
function pushDotsApart(graph) {
  const { dots, energy } = graph;
  const strength = graph.options.small ? 700 : 900;
  for (let first = 0; first < dots.length; first++) {
    const one = dots[first];
    for (let second = first + 1; second < dots.length; second++) {
      const other = dots[second];
      let across = other.x - one.x;
      let down = other.y - one.y;
      let distanceSquared = across * across + down * down;
      if (distanceSquared > PUSH_REACH * PUSH_REACH) continue;
      if (distanceSquared < 1) {
        across = Math.random() - 0.5; // on top of each other: push in any direction
        down = Math.random() - 0.5;
        distanceSquared = 1;
      }
      const distance = Math.sqrt(distanceSquared);
      const push = (energy * strength * WEIGHT[one.type] * WEIGHT[other.type]) / distanceSquared;
      const pushAcross = (across / distance) * push;
      const pushDown = (down / distance) * push;
      one.speedX -= pushAcross;
      one.speedY -= pushDown;
      other.speedX += pushAcross;
      other.speedY += pushDown;
    }
  }
}

/** How long a link likes to be, and how hard it pulls toward that length. */
function springOf(link) {
  if (link.kind === 'web') return { length: 150, pull: 0 };
  if (link.kind === 'bridge') return { length: 300, pull: 0.03 };
  if (link.kind !== 'tree') return { length: 150, pull: 0.006 };
  const fromTheTop = link.from.type === 'hub' || link.to.type === 'hub';
  const toTheBottom = link.from.type === 'subtopic' || link.to.type === 'subtopic';
  return { length: fromTheTop ? 190 : toTheBottom ? 48 : 105, pull: fromTheTop ? 0.16 : 0.14 };
}

/** Every link pulls (or pushes) its two dots toward its favourite length. */
function pullLinkedDotsTogether(graph) {
  for (const link of graph.links) {
    const across = link.to.x - link.from.x;
    const down = link.to.y - link.from.y;
    const distance = Math.sqrt(across * across + down * down) || 1;
    const spring = springOf(link);
    const length = graph.options.small ? spring.length * 0.75 : spring.length;
    const pull = ((distance - length) / distance) * spring.pull * graph.energy;
    link.from.speedX += across * pull;
    link.from.speedY += down * pull;
    link.to.speedX -= across * pull;
    link.to.speedY -= down * pull;
  }
}

/** Every dot is drawn toward its place, slows down a little, and moves. */
function moveEachDot(graph) {
  for (const dot of graph.dots) {
    if (graph.options.keepDotsNearHome && dot.homeX != null) {
      // Not faded with the energy, so every dot reaches its home before the graph settles.
      dot.speedX += (dot.homeX - dot.x) * 0.05;
      dot.speedY += (dot.homeY - dot.y) * 0.05;
    } else {
      const towardTheMiddle = dot.type === 'hub' ? 0.08 : 0.004;
      dot.speedX -= dot.x * towardTheMiddle * graph.energy;
      dot.speedY -= dot.y * towardTheMiddle * graph.energy;
    }
    if (dot.held) {
      dot.speedX = dot.speedY = 0; // the user is dragging it
      continue;
    }
    dot.speedX *= SLOWING;
    dot.speedY *= SLOWING;
    const speed = Math.hypot(dot.speedX, dot.speedY);
    if (speed > TOP_SPEED) {
      dot.speedX *= TOP_SPEED / speed;
      dot.speedY *= TOP_SPEED / speed;
    }
    dot.x += dot.speedX;
    dot.y += dot.speedY;
  }
}

/** One step of pushing and pulling (the steps are made for 60 a second). */
export function moveDotsOneStep(graph) {
  if (graph.energy < SETTLED) return;
  if (!graph.options.keepDotsNearHome) pushDotsApart(graph);
  pullLinkedDotsTogether(graph);
  moveEachDot(graph);
  graph.energy *= 0.986;
}
