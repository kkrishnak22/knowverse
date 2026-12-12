// Scenario sweep: plays a page the way a real visitor does and runs the quality audit after every
// step, so basic bugs (a message hidden behind a bar, a note off-screen, a panel that overflows)
// are found by a script instead of by the owner.
//
//   /?sweep#/note/programming/universe   plays the page at every size in SIZES, one after another,
//                                         each in a frame of exactly that size, and shows one report.
//   window.__sweep                        the result: { done, ok, sizes: [{ size, steps, error }] }
//
// Layout bugs only appear at the size where they happen, which is why every size runs. Each size
// runs in a fresh frame (?sweep-child), so one run never leaks state into the next.
//
// A step can state what must be true ("the empty-program note is on screen"). A step fails if an
// expectation fails, the audit reports a "fail", or anything is logged to the console as an error.
// Every bug found by hand becomes a new step or a new audit rule, so it can never come back.
//
// Scenarios live in app/developer-tools/scenarios/, one file per page, listed in SCENARIOS.

import { runAudit, markInteraction, installAudit } from './quality-audit.js';

export const SIZES = [[1920, 1080], [1366, 768], [1083, 622], [375, 812]];
const SIZE_TIMEOUT = 150000; // ms for one size before it counts as stuck

/** Pages that have a scripted visit: hash path → scenario module. */
const SCENARIOS = {
  'programming/universe': () => import('./scenarios/rover-game.js'),
};

// ---------- helpers for scenarios ----------

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const q = (s) => document.querySelector(s);
export async function waitFor(test, ms = 6000) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    if (test()) return true;
    await sleep(100);
  }
  return false;
}
/** The element is drawn and fully inside the window. */
export function onScreen(el) {
  if (!el || !el.getClientRects().length) return false;
  const r = el.getBoundingClientRect();
  const s = getComputedStyle(el);
  return s.visibility !== 'hidden' && Number(s.opacity) > 0.5 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1;
}
export function press(key) {
  markInteraction();
  (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}
export function click(el) {
  markInteraction();
  el?.click();
}

const pageOf = (hash) => hash.replace(/^#\/(note|learn)\//, '');
/** Whether this page has a scenario. */
export const hasScenario = (hash = location.hash) => pageOf(hash) in SCENARIOS;

// ---------- one size, in this window ----------

/** Play this page's scenario in the current window. Resolves with { size, steps, error }. */
export async function runHere() {
  const result = { page: pageOf(location.hash), size: [innerWidth, innerHeight], steps: [] };
  const load = SCENARIOS[result.page];
  if (!load) return { ...result, error: `No sweep for "${result.page}". Add one to SCENARIOS in app/developer-tools/play-every-scenario.js.` };
  installAudit();
  const findingsNow = () => runAudit({ quiet: true }).findings.filter((f) => !/^perf\./.test(f.rule));

  // Any error logged while a step runs fails that step: code that catches its own crash would
  // otherwise just stop early and look fine.
  const errors = [];
  const origError = console.error;
  console.error = (...a) => {
    errors.push(a.map(String).join(' ').slice(0, 200));
    origError.apply(console, a);
  };
  const onErr = (e) => errors.push(String(e.message || e.reason?.message || e.reason || e).slice(0, 200));
  addEventListener('error', onErr);
  addEventListener('unhandledrejection', onErr);

  // When the window is hidden or covered, or the graphics card is swamped, the browser draws the
  // page rarely or not at all: animations crawl and every timed step would fail for a reason that
  // has nothing to do with the page. Count frames, and when they drop below MIN_FPS say "could not
  // check" instead. (Devtools may watch frames directly, like ./frame-meter.js.)
  const MIN_FPS = 8;
  let frames = 0;
  let watching = true;
  const count = () => watching && (frames++, requestAnimationFrame(count));
  requestAnimationFrame(count);
  let mark = { frames: 0, t: performance.now() };
  const fpsSinceMark = () => ((frames - mark.frames) * 1000) / Math.max(1, performance.now() - mark.t);
  const resetMark = () => (mark = { frames, t: performance.now() });
  /** Frames per second now: since the last step, or (if that was slow) over fresh 1 s windows. */
  async function drawRate() {
    let fps = fpsSinceMark();
    for (let i = 0; fps < MIN_FPS && i < (result.notDrawn ? 1 : 10); i++) {
      resetMark();
      await sleep(1000);
      fps = fpsSinceMark();
    }
    return fps;
  }

  /**
   * Check a step: the audit (once, or repeatedly while `during` holds) plus its expectations.
   * Expectations get `within` ms (default 2 s) to come true, so a slow machine or a cold first
   * load is not reported as a bug; the audit runs once they hold (or the time is up).
   */
  async function step(name, expect, opts = {}) {
    // Look first: a passing expectation is true whatever the frame rate, and some are true only for
    // a moment (a command in flight). Only when the first look fails does a slow frame rate matter.
    // `smooth` steps also fail on any frame that freezes the page for 250 ms or more (a shader
    // recompiling mid-run, say). A covered window draws no frames at all rather than long ones, so
    // this never mistakes the environment for the page.
    const freezes = [];
    const freezeWatch = opts.smooth && new PerformanceObserver((list) => list.getEntries().forEach((e) => e.duration >= 250 && freezes.push(Math.round(e.duration))));
    try {
      freezeWatch?.observe({ type: 'long-animation-frame' });
    } catch {
      /* not supported in this browser */
    }
    const holdsNow = expect && !opts.during && Object.values(expect()).every(Boolean);
    const fps = holdsNow ? Infinity : await drawRate();
    if (fps < MIN_FPS) {
      result.notDrawn = true;
      result.steps.push({ name, ok: false, failed: [`could not check: the browser drew only ${fps.toFixed(1)} frames a second (window hidden or covered, or the graphics card busy). Keep it visible and run again.`], findings: [] });
      return resetMark();
    }
    const seen = new Map();
    const collect = () => findingsNow().forEach((f) => seen.set(`${f.rule}|${f.what}`, f));
    if (opts.during) {
      const end = performance.now() + (opts.for || 9000);
      await sleep(150);
      while (performance.now() < end && opts.during()) {
        collect();
        await sleep(250);
      }
    }
    if (expect) await waitFor(() => Object.values(expect()).every(Boolean), opts.within ?? 2000);
    collect();
    const expectations = expect ? Object.entries(expect()) : [];
    freezeWatch?.disconnect();
    const failed = [
      ...expectations.filter(([, ok]) => !ok).map(([what]) => what),
      ...errors.splice(0).map((e) => `no errors in the console: ${e}`),
      ...freezes.map((ms) => `the game never freezes while the rover drives: one frame took ${ms} ms`),
    ];
    const findings = [...seen.values()];
    result.steps.push({
      name,
      ok: !failed.length && !findings.some((f) => f.level === 'fail'),
      failed,
      findings: findings.map((f) => `${f.level} ${f.rule}: ${f.what}${f.where.length ? ` | ${f.where.join(' · ')}` : ''}`),
    });
    resetMark();
  }

  try {
    const scenario = await load();
    await scenario.run(step);
  } catch (err) {
    result.error = String(err?.stack || err);
  } finally {
    watching = false;
    console.error = origError;
    removeEventListener('error', onErr);
    removeEventListener('unhandledrejection', onErr);
  }
  return result;
}

/** Inside a sweep frame: play, then hand the result to the window that opened the frame. */
export async function runAsChild() {
  const result = await runHere();
  parent.postMessage({ type: 'kv-sweep', result }, location.origin);
}

// ---------- every size, from the top window ----------

export const clean = (r) => !r.error && r.steps.length > 0 && r.steps.every((s) => s.ok && !s.findings.length);

/**
 * Play the page at every size, each in a frame of exactly that size (shown scaled to fit).
 * `onProgress(report)` is called as each size starts and ends; aborting `signal` stops the run.
 */
export async function runAllSizes({ onProgress, signal } = {}) {
  const report = { page: pageOf(location.hash), done: false, ok: false, sizes: [] };
  window.__sweep = report;
  const stage = document.createElement('div');
  stage.className = 'dev-stage';
  stage.dataset.devtools = '';
  const label = document.createElement('div');
  label.className = 'dev-stage-label';
  stage.append(label);
  document.body.append(stage);
  try {
    for (const [i, [w, hgt]] of SIZES.entries()) {
      if (signal?.aborted) break;
      const entry = { size: [w, hgt], steps: [], running: true };
      report.sizes.push(entry);
      onProgress?.(report);
      label.textContent = `Sweep ${i + 1}/${SIZES.length} · ${w}×${hgt}`;
      Object.assign(entry, await playInFrame(stage, w, hgt, signal), { running: false });
      onProgress?.(report);
    }
  } finally {
    stage.remove();
  }
  report.stopped = Boolean(signal?.aborted);
  report.ok = !report.stopped && report.sizes.every(clean);
  report.done = true;
  onProgress?.(report);
  return report;
}

function playInFrame(stage, w, hgt, signal) {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    const scale = Math.min(1, (innerWidth - 32) / w, (innerHeight - 72) / hgt);
    Object.assign(frame.style, { width: `${w}px`, height: `${hgt}px`, transform: `translate(-50%, -50%) scale(${scale})` });
    frame.title = `Sweep at ${w}×${hgt}`;
    const url = new URL(location.href);
    url.search = '?sweep-child';
    frame.src = url.href;
    let timer = 0;
    const finish = (result) => {
      clearTimeout(timer);
      removeEventListener('message', onMessage);
      signal?.removeEventListener('abort', onAbort);
      // Unload the page first so its 3D view is released before the next size starts (a removed
      // frame can hold the graphics card for a while and slow the next one down).
      frame.src = 'about:blank';
      setTimeout(() => (frame.remove(), resolve(result)), 600);
    };
    const onMessage = (e) => {
      if (e.source === frame.contentWindow && e.data?.type === 'kv-sweep') finish(e.data.result);
    };
    const onAbort = () => finish({ size: [w, hgt], steps: [], error: 'Stopped.' });
    signal?.addEventListener('abort', onAbort);
    addEventListener('message', onMessage);
    timer = setTimeout(() => finish({ size: [w, hgt], steps: [], error: `Stuck: no result after ${SIZE_TIMEOUT / 1000} s.` }), SIZE_TIMEOUT);
    stage.append(frame);
  });
}

/** The report as plain text (for the clipboard or a bug report). */
export function reportText(report) {
  const lines = [`Sweep ${report.page} · ${report.stopped ? 'stopped' : report.ok ? 'all clean' : 'problems found'}`];
  for (const s of report.sizes) {
    const bad = s.steps.filter((x) => !x.ok || x.findings.length);
    lines.push(`${s.size.join('×')}: ${s.steps.length - bad.length}/${s.steps.length} clean${s.notDrawn ? ' · NOT CHECKED: the page was not being drawn' : ''}${s.error ? ` · ERROR ${s.error.split('\n')[0]}` : ''}`);
    for (const b of bad) lines.push(`  ✗ ${b.name}`, ...b.failed.map((f) => `      expected: ${f}`), ...b.findings.map((f) => `      ${f}`));
  }
  return lines.join('\n');
}
