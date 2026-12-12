// Developer tools, in one panel: the frame meter, the live quality audit and the scenario sweep.
//
// Open any page with a flag before the # (e.g. /?dev#/learn):
//   ?dev     the panel, with the audit running
//   ?perf    the panel with the frame meter running
//   ?audit   the panel with the audit running (same as ?dev)
//   ?sweep   the panel, and the sweep starts at once at every size (pages that have a scenario)
// Nothing here loads for visitors: ../start-the-app.js imports this file only when a flag is in the URL.
// Everything in the panel is marked data-devtools, so the audit never reports the panel itself.

import { make } from '../shared/page-pieces.js';
import { startPerfMeter } from './frame-meter.js';
import { runAudit, onAudit, installAudit } from './quality-audit.js';
import { runAllSizes, runAsChild, hasScenario, clean, reportText, SIZES } from './play-every-scenario.js';

const FOLD_KEY = 'kv-dev-folded';
const remembered = () => {
  try {
    return localStorage.getItem(FOLD_KEY) === '1';
  } catch {
    return false;
  }
};
const remember = (folded) => {
  try {
    localStorage.setItem(FOLD_KEY, folded ? '1' : '0');
  } catch {
    /* private window: the panel just opens unfolded next time */
  }
};

/** @param {URLSearchParams} params */
export function installDevtools(params) {
  // A sweep frame plays its scenario and reports to the window that opened it; no panel.
  if (params.has('sweep-child')) {
    whenSettled().then(runAsChild);
    return;
  }
  if (document.querySelector('.dev-panel')) return;
  addStyle();
  installAudit();

  const panel = make('aside', { class: 'dev-panel', 'data-devtools': '', 'aria-label': 'Developer tools' });
  if (remembered()) panel.classList.add('folded');
  const fold = make('button', { type: 'button', class: 'dev-fold', title: 'Fold', 'aria-label': 'Fold the developer tools', onclick: () => remember(panel.classList.toggle('folded')) }, '–');
  const head = make('header', {}, make('b', {}, 'Dev tools'), fold);

  // Frame meter
  let stopMeter = null;
  const meterBox = make('div');
  const meterBtn = make('button', { type: 'button', onclick: () => toggleMeter() });
  const toggleMeter = (on = !stopMeter) => {
    if (on && !stopMeter) stopMeter = startPerfMeter(meterBox);
    if (!on && stopMeter) (stopMeter(), (stopMeter = null));
    meterBtn.textContent = stopMeter ? 'Stop' : 'Start';
  };
  const meter = make('section', {}, make('h4', {}, 'Frame meter', meterBtn), meterBox);

  // Audit
  const auditTitle = make('span', {}, 'Audit');
  const auditList = make('ol');
  const audit = make('section', {}, make('h4', {}, auditTitle, make('button', { type: 'button', onclick: () => runAudit() }, 'Run again')), auditList);
  onAudit((result) => {
    const fails = result.findings.filter((f) => f.level === 'fail').length;
    auditTitle.textContent = result.findings.length ? `Audit · ${fails} fail · ${result.findings.length - fails} warn` : 'Audit · nothing found';
    auditList.replaceChildren(...result.findings.map((f) => make('li', { class: f.level }, make('b', {}, f.rule), make('span', {}, f.what), f.where.length ? make('small', {}, f.where.join('  ·  ')) : null)));
  });

  // Sweep
  let sweeping = null; // AbortController while a sweep runs
  let lastReport = null;
  const sweepList = make('ol');
  const sweepBtn = make('button', { type: 'button', onclick: () => (sweeping ? sweeping.abort() : startSweep()) });
  const copyBtn = make('button', { type: 'button', hidden: true, onclick: () => copy(copyBtn, reportText(lastReport)) }, 'Copy report');
  const sweepNote = make('p', { class: 'dev-note' });
  const sweep = make('section', {}, make('h4', {}, 'Sweep', sweepBtn, copyBtn), sweepNote, sweepList);
  const syncSweep = () => {
    const can = hasScenario();
    sweepBtn.textContent = sweeping ? 'Stop' : `Run at ${SIZES.length} sizes`;
    sweepBtn.disabled = !can && !sweeping;
    sweepNote.textContent = can ? '' : 'This page has no scripted visit (see SCENARIOS in app/developer-tools/play-every-scenario.js).';
  };
  const drawSweep = (report) => {
    lastReport = report;
    copyBtn.hidden = !report.done;
    sweepList.replaceChildren(...report.sizes.map((s) => {
      const bad = s.steps.filter((x) => !x.ok || x.findings.length);
      const state = s.running ? 'run' : clean(s) ? 'ok' : bad.some((x) => !x.ok) || s.error ? 'fail' : 'warn';
      const summary = s.running ? 'playing…' : `${s.steps.length - bad.length}/${s.steps.length} steps clean`;
      return make('li', { class: state },
        make('b', {}, `${s.size.join('×')} · ${summary}`),
        s.notDrawn ? make('small', {}, 'Some steps could not be checked: the browser stopped drawing the frame (window hidden or covered). Keep it visible and run again.') : null,
        s.error ? make('small', {}, s.error.split('\n')[0]) : null,
        ...bad.map((x) => make('small', {}, `✗ ${x.name}: ${[...x.failed.map((f) => `expected ${f}`), ...x.findings].join('; ')}`)));
    }));
  };
  async function startSweep() {
    sweeping = new AbortController();
    syncSweep();
    try {
      await runAllSizes({ onProgress: drawSweep, signal: sweeping.signal });
    } finally {
      sweeping = null;
      syncSweep();
    }
  }

  panel.append(head, make('div', { class: 'dev-body' }, meter, audit, sweep));
  document.body.append(panel);
  toggleMeter(params.has('perf'));
  syncSweep();

  // The audit re-runs once each page has settled (its first paint, its lazy parts).
  const audit_ = () => whenSettled().then(() => runAudit());
  audit_();
  addEventListener('hashchange', () => (audit_(), syncSweep()));
  if (params.has('sweep') && hasScenario()) whenSettled().then(startSweep);
}

/** Resolves once the page has loaded and gone a moment without layout changes. */
function whenSettled(quietMs = 800, maxMs = 6000) {
  return new Promise((resolve) => {
    const begin = () => {
      const t0 = performance.now();
      let timer = setTimeout(done, quietMs);
      const mo = new MutationObserver((records) => {
        if (records.every((r) => r.target.closest?.('[data-devtools]'))) return; // the panel's own updates
        clearTimeout(timer);
        timer = setTimeout(done, performance.now() - t0 > maxMs ? 0 : quietMs);
      });
      mo.observe(document.body, { childList: true, subtree: true });
      function done() {
        mo.disconnect();
        resolve();
      }
    };
    if (document.readyState === 'complete') begin();
    else addEventListener('load', begin, { once: true });
  });
}

function copy(btn, text) {
  navigator.clipboard?.writeText(text).then(() => (btn.textContent = 'Copied'), () => (btn.textContent = 'Copy failed'));
  setTimeout(() => (btn.textContent = 'Copy report'), 1500);
}

function addStyle() {
  const style = make('style', { id: 'dev-style' });
  style.textContent = `
.dev-panel{position:fixed;left:12px;bottom:12px;z-index:10000;width:min(460px,calc(100vw - 24px));max-height:min(60vh,560px);display:flex;flex-direction:column;border-radius:12px;border:1px solid #39415a;background:#0e1220;color:#e6e9f2;font:12px/1.45 system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.6);transition:transform .2s ease,opacity .2s ease}
.dev-panel header{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#151b2e;border-radius:12px 12px 0 0}
.dev-panel.folded header{border-radius:12px}
.dev-body{overflow:auto;padding:2px 10px 10px}
.dev-panel.folded .dev-body{display:none}
.dev-panel h4{display:flex;align-items:center;gap:6px;margin:10px 0 4px;font-size:12px}
.dev-panel h4 span{margin-right:auto}.dev-panel h4 > button:first-of-type{margin-left:auto}
.dev-panel button{min-height:28px;font:inherit;font-weight:600;color:#cfd6ea;background:#232b44;border:0;border-radius:6px;padding:3px 10px;cursor:pointer}
.dev-panel button:hover{background:#2e3858}.dev-panel button:disabled{opacity:.45;cursor:default}
.dev-fold{margin-left:auto;min-width:28px}
.dev-panel ol{margin:0;padding:0 0 0 18px}.dev-panel li{margin:6px 0}
.dev-panel li b{display:block;font:600 11px ui-monospace,monospace}
.dev-panel li.fail b{color:#ff7a8a}.dev-panel li.warn b{color:#ffd27a}.dev-panel li.ok b{color:#7be0a5}.dev-panel li.run b{color:#9fb4ff}
.dev-panel small,.dev-note{display:block;margin:2px 0 0;color:#8f98b3;word-break:break-word}
.dev-meter pre{margin:0;font:11px/1.45 ui-monospace,Consolas,monospace;color:#d7defa;white-space:pre-wrap}
.dev-meter button{margin-top:6px}
.dev-stage{position:fixed;inset:0;z-index:9999;background:rgba(5,7,12,.82)}
.dev-stage iframe{box-sizing:content-box;position:absolute;left:50%;top:50%;border:1px solid #39415a;border-radius:6px;background:#000;transform-origin:center;pointer-events:none}
.dev-stage-label{position:absolute;top:12px;left:50%;transform:translateX(-50%);padding:4px 12px;border-radius:999px;background:#151b2e;color:#e6e9f2;font:600 12px system-ui,sans-serif}
`;
  document.head.append(style);
}
