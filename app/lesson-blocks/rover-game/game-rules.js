// The rules of the Mars rover game, with no DOM or graphics.
//
// The grid is n × n tiles. x grows to the right, y grows downwards. A rover state is
// { x, y, d } where d is the way it faces: 0 north (up), 1 east, 2 south, 3 west.
// Everything here is pure, so tests/rover-game.test.js can check every rule.
//
// Text: each mission keeps its Telugish next to the English (`te`), and report() / parseProgram()
// take a language. Telugish status: draft, to be reviewed by the owner.

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const COMMANDS = ['forward', 'left', 'right'];

// The missions themselves (maps, words, checkpoint questions) are in missions.js.

// Messages from the rules: the report and the code checker's errors.
const MSG = {
  en: {
    noNumber: (c) => `${c}() does not take a number. Write it once for each turn.`,
    range: 'Use a number from 1 to 20.',
    only: 'The rover only understands forward(), left() and right().',
    exact: 'Close. Computers are exact: capital letters and spaces count.',
    brackets: (w) => `Almost. Commands need brackets: ${w}()`,
    syntax: (n, raw) => `SyntaxError on line ${n}: "${raw}"`,
    reached: 'Reached the flag',
    sample: 'Collected the rock sample',
    firstRun: 'Right on the first run',
    runs: (n) => `Took ${n} runs (aim: the first run)`,
    lines: (n, best) => `Wrote ${n} line${n === 1 ? '' : 's'} of code (shortest: ${best})`,
    cmds: (n, best) => `Used ${n} commands (shortest: ${best})`,
  },
  te: {
    noNumber: (c) => `${c}() ki number ivvakoodadu. Prathi turn ki okkasari raayi.`,
    range: '1 nunchi 20 varaku number vaadu.',
    only: 'Rover ki forward(), left(), right() matrame ardham avutayi.',
    exact: 'Daadapu correct. Computers exact ga untayi: capital letters, spaces kuda lekka.',
    brackets: (w) => `Daadapu. Commands ki brackets kaavaali: ${w}()`,
    syntax: (n, raw) => `Line ${n} lo SyntaxError: "${raw}"`,
    reached: 'Flag daaka cherindi',
    sample: 'Rock sample teeskundi',
    firstRun: 'First run lone correct',
    runs: (n) => `${n} runs pattindi (target: first run)`,
    lines: (n, best) => `${n} line${n === 1 ? '' : 's'} code raasav (shortest: ${best})`,
    cmds: (n, best) => `${n} commands vaadav (shortest: ${best})`,
  },
};
const msg = (lang) => MSG[lang] || MSG.en;

const same = (a, b) => a[0] === b[0] && a[1] === b[1];

/** True when (x, y) is off the map or has a rock on it. */
export function blocked(m, x, y) {
  return x < 0 || y < 0 || x >= m.n || y >= m.n || m.rocks.some((r) => r[0] === x && r[1] === y);
}

/**
 * Run a program on a mission without animating it. Returns every step and how it ended.
 * Steps stop at the first crash, exactly as the rover would.
 * @param {string[]} cmds e.g. ['forward', 'left']
 */
export function simulate(m, cmds) {
  let s = { x: m.start[0], y: m.start[1], d: m.start[2] };
  let gotSample = false;
  const steps = [];
  for (const cmd of cmds) {
    const from = { ...s };
    if (cmd === 'left' || cmd === 'right') {
      s = { ...s, d: (s.d + (cmd === 'left' ? 3 : 1)) % 4 };
      steps.push({ cmd, from, to: { ...s }, event: 'turn' });
      continue;
    }
    const [dx, dy] = DIRS[s.d];
    const nx = s.x + dx;
    const ny = s.y + dy;
    if (blocked(m, nx, ny)) {
      const offMap = nx < 0 || ny < 0 || nx >= m.n || ny >= m.n;
      steps.push({ cmd, from, to: from, event: offMap ? 'offmap' : 'crash', hit: [nx, ny] });
      return { steps, end: from, reached: false, gotSample, crashed: true };
    }
    s = { ...s, x: nx, y: ny };
    const sample = !gotSample && same([nx, ny], m.sample);
    if (sample) gotSample = true;
    steps.push({ cmd, from, to: { ...s }, event: 'move', sample });
  }
  return { steps, end: s, reached: same([s.x, s.y], m.goal), gotSample, crashed: false };
}

/**
 * The route a program would take, for drawing it on the map before it runs.
 * legs: each move, tile to tile; end: where it stops and which way it faces;
 * blocked: the move that fails ({ from, at, offMap }) or null; reached / gotSample as in simulate().
 */
export function route(m, cmds) {
  const sim = simulate(m, cmds);
  const legs = sim.steps.filter((s) => s.event === 'move').map((s) => ({ from: [s.from.x, s.from.y], to: [s.to.x, s.to.y] }));
  const last = sim.steps.at(-1);
  const blocked = sim.crashed ? { from: [last.from.x, last.from.y], at: last.hit, offMap: last.event === 'offmap' } : null;
  return { legs, end: sim.end, blocked, reached: sim.reached, gotSample: sim.gotSample };
}

/**
 * Parse the rover's language: one command per line, forward(n) allowed, # comments.
 * Returns { ok: true, cmds, lines } or { ok: false, error: { line, raw, message, hint, plainEnglish } }.
 */
export function parseProgram(src, lang = 'en') {
  const t = msg(lang);
  const cmds = [];
  let lines = 0;
  const all = String(src).split('\n');
  for (let i = 0; i < all.length; i++) {
    const raw = all[i].trim();
    if (!raw || raw.startsWith('#')) continue;
    lines++;
    const m = raw.match(/^(forward|left|right)\((\d*)\)$/);
    if (m) {
      if (m[2] && m[1] !== 'forward') return fail(t, i, raw, t.noNumber(m[1]));
      const k = m[2] ? Number(m[2]) : 1;
      if (k < 1 || k > 20) return fail(t, i, raw, t.range);
      for (let j = 0; j < k; j++) cmds.push({ cmd: m[1], line: i });
      continue;
    }
    const low = raw.toLowerCase().replace(/\s+/g, '');
    let hint = t.only;
    if (/^(forward|left|right)\(\d*\)$/.test(low)) hint = t.exact;
    else if (/^(forward|left|right)$/.test(low)) hint = t.brackets(low);
    return fail(t, i, raw, hint, /\s/.test(raw) && raw.split(/\s+/).length > 1);
  }
  return { ok: true, cmds, lines };
}

function fail(t, line, raw, hint, plainEnglish = false) {
  return { ok: false, error: { line, raw, message: t.syntax(line + 1, raw), hint, plainEnglish } };
}

/** The shortest program that collects the sample and reaches the flag (empty if impossible). */
export function shortestRoute(m) {
  const key = (s) => `${s.x},${s.y},${s.d},${s.k}`;
  const first = { x: m.start[0], y: m.start[1], d: m.start[2], k: 0, path: [] };
  const queue = [first];
  const seen = new Set([key(first)]);
  while (queue.length) {
    const s = queue.shift();
    if (s.k && same([s.x, s.y], m.goal)) return s.path;
    for (const cmd of COMMANDS) {
      let { x, y, d } = s;
      if (cmd === 'left') d = (d + 3) % 4;
      else if (cmd === 'right') d = (d + 1) % 4;
      else {
        x += DIRS[d][0];
        y += DIRS[d][1];
        if (blocked(m, x, y)) continue;
      }
      const next = { x, y, d, k: s.k || (same([x, y], m.sample) ? 1 : 0), path: [...s.path, cmd] };
      if (seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push(next);
    }
  }
  return [];
}

/** Collapse repeats: ['forward','forward','left'] → [['forward', 2], ['left', 1]]. */
export function groups(cmds) {
  const out = [];
  for (const c of cmds) {
    if (out.length && out.at(-1)[0] === c) out.at(-1)[1]++;
    else out.push([c, 1]);
  }
  return out;
}

/** Lines of code a program needs when forward(n) is used for runs of forward. */
export const lineCount = (cmds) => groups(cmds).reduce((n, [c, k]) => n + (c === 'forward' ? 1 : k), 0);

/** The player's program written as Python. */
export function toPython(cmds, title = 'reach the flag on Mars') {
  const out = ['from rover import forward, left, right', '', `# ${title}`];
  for (const [c, k] of groups(cmds)) {
    if (c === 'forward') out.push(k > 1 ? `forward(${k})` : 'forward()');
    else for (let i = 0; i < k; i++) out.push(`${c}()`);
  }
  return out.join('\n');
}

/**
 * The mission report: what went well, as plain checks (no points or stars).
 * @param {{ cmds: string[], runs: number, lines: number }} run
 */
export function report(m, result, run, lang = 'en') {
  const t = msg(lang);
  const best = shortestRoute(m);
  const items = [
    { ok: result.reached, text: t.reached },
    { ok: result.gotSample, text: t.sample },
  ];
  if (m.mode === 'order') items.push({ ok: run.runs === 1, text: run.runs === 1 ? t.firstRun : t.runs(run.runs) });
  else if (m.mode === 'code') items.push({ ok: run.lines <= lineCount(best), text: t.lines(run.lines, lineCount(best)) });
  else items.push({ ok: run.cmds.length <= best.length, text: t.cmds(run.cmds.length, best.length) });
  return items;
}
