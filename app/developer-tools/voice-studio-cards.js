// The cards of the voice studio (voice-studio.js): the header, the numbers along the top, what is
// being recorded now, every clip with its state, and the event log. Each is drawn from `board`, the
// studio's state (see installVoiceBoard), and drawn again on every check.

import { make, makeIcon } from '../shared/page-pieces.js';
import { STATE, RUN_STATE, RUN_EXPLAIN, EXPLAIN, LANG, clock, time, plainError, info } from './voice-studio-words.js';
import { teluguToLatin } from './telugu-to-english-letters.js';
import { peaksOf } from './voice-studio-pictures.js';

export function header(board) {
  const { run } = board;
  const key = board.runKey();
  const st = RUN_STATE[key];
  return make('div', { class: 'vs-top' },
    make('h1', {}, 'Voice studio'),
    make('span', { class: `vs-pill${st.live ? ' live' : ''}`, style: { '--c': st.color }, role: 'status', title: RUN_EXPLAIN[key] }, make('i', {}), st.label),
    run && make('span', { class: 'sub' }, `${run.model} · ${run.voice} · started ${time(run.startedAt)}`),
    make('span', { class: 'vs-spacer' }),
    make('span', { class: 'sub', 'data-checked': '' }, `Checked ${time(Date.now())}`),
    make('button', { class: 'vs-btn', type: 'button', onclick: board.toggleCompact }, makeIcon(board.compact ? 'unfold' : 'fold'), board.compact ? 'Expand' : 'Compact'),
    make('button', { class: 'vs-btn', type: 'button', 'aria-label': 'Close voice studio', onclick: board.close }, makeIcon('x'), 'Close'));
}

export function kpis(board) {
  const { run, sets } = board;
  const finished = run?.finished || [];
  const live = board.isLive();
  const cur = run?.current;
  const within = cur ? (cur.sentence - 1) / cur.sentences : 0;
  const doneish = (run?.done || 0) + (live ? within : 0);
  const took = finished.reduce((a, f) => a + f.took, 0);
  const spoken = finished.reduce((a, f) => a + f.seconds, 0);
  const end = live ? Date.now() : run?.finishedAt || run?.updatedAt;
  const eta = live ? board.timeLeft() : null;
  const all = sets.flatMap((s) => s.clips);
  const ready = all.filter((c) => c.state === 'ready').length;
  const kpi = (k, v, n, why, attrs = {}) => make('div', { class: 'vs-kpi', title: why }, make('div', { class: 'k' }, k, info(why)), make('div', { class: 'v', ...attrs }, v), make('div', { class: 'n' }, n));
  return make('div', { class: 'vs-kpis' },
    kpi('This run', run ? `${run.done || 0} / ${run.total}` : '–', run ? `${Math.round((doneish / (run.total || 1)) * 100)}% done` : 'no run yet', EXPLAIN.run),
    kpi('Elapsed', run ? clock(end - run.startedAt) : '–', run ? `since ${time(run.startedAt)}` : '', EXPLAIN.elapsed, live ? { 'data-elapsed': '' } : {}),
    kpi('Time left', live ? (eta ? `~${clock(eta.ms)}` : 'estimating') : run ? 'done' : '–', live ? (eta?.note || 'after the first sentences') : 'estimated from the sentences so far', EXPLAIN.left),
    kpi('Speed', took ? `${(took / spoken).toFixed(1)}×` : '–', 'seconds of work per second of speech', EXPLAIN.speed),
    kpi('Clips ready', `${ready} / ${all.length}`, 'across every set the site plays', EXPLAIN.ready));
}

export function nowCard(board) {
  const { run, lookup, play, playingFile } = board;
  const live = board.isLive();
  const cur = run?.current;
  const finished = run?.finished || [];
  const last = finished.at(-1);
  let content;
  if (live && run.phase === 'loading') content = make('p', { class: 'vs-empty' }, 'Loading the voice model into memory (3.8 GB). Recording starts in a minute or two.');
  else if (live && cur) {
    const found = lookup(cur.file);
    const pct = ((cur.sentence - 1) / cur.sentences) * 100;
    const te = /[ఀ-౿]/.test(cur.text);
    content = [
      make('div', { class: 'vs-now-head' }, make('strong', {}, found ? found.clip.label : cur.file.split('/').at(-1)),
        make('span', { class: 'sub', style: { color: 'var(--text3)' } }, found ? `${found.set.title} · ${LANG[found.set.lang]}` : ''),
        make('span', { class: 'vs-spacer' }), make('span', { style: { color: 'var(--text2)' }, title: EXPLAIN.sentence }, `Sentence ${cur.sentence} of ${cur.sentences}`)),
      make('div', { class: 'vs-bar', role: 'progressbar', 'aria-valuenow': Math.round(pct), 'aria-valuemin': 0, 'aria-valuemax': 100 }, make('i', { style: { width: `${pct}%` } })),
      make('dl', { class: 'vs-rows' },
        te && [make('dt', {}, 'Spoken (Telugu)', info(EXPLAIN.spoken)), make('dd', { class: 'te', lang: 'te' }, cur.text)],
        te && [make('dt', {}, 'In English letters', info(EXPLAIN.letters)), make('dd', {}, teluguToLatin(cur.text))],
        !te && [make('dt', {}, 'Spoken'), make('dd', {}, cur.text)],
        found?.clip.meaning && [make('dt', {}, found.set.group === 'parts' ? 'This part in English' : 'Meaning in English', info(found.set.group === 'parts' ? EXPLAIN.partMeaning : EXPLAIN.meaning)),make('dd', { class: found.set.group === 'parts' ? 'clamp' : '' }, found.clip.meaning)]),
    ];
  } else if (board.runKey() === 'failed' || board.runKey() === 'stalled') {
    const failed = board.runKey() === 'failed';
    content = make('div', { class: 'vs-error', role: 'alert' },
      make('strong', {}, failed ? `The last run stopped with an error at ${time(run.finishedAt || run.updatedAt)}` : 'The last run stopped reporting'),
      make('p', {}, failed ? plainError(run.error) : 'Nothing has been heard from it for a few minutes. The terminal may have been closed, or the computer went to sleep.'),
      run.error && make('code', {}, run.error),
      make('p', { class: 'what' }, 'What to do: run the same command again. Clips the site already plays are kept; the ones from this run are recorded again.'));
  } else {
    content = make('p', { class: 'vs-empty' }, run ? `Nothing is recording. The last run ${board.runKey() === 'done' ? 'finished' : 'ended'} at ${time(run.finishedAt || run.updatedAt)}.` : 'Nothing is recording. Start a run in a terminal, for example: npm run voice -- programming/python/what-is-a-program --te');
  }
  board.waveCanvas = null;
  let lastRow = null;
  if (last) {
    board.waveFile = last.file;
    board.waveCanvas = make('canvas', { onclick: () => play(last.file), title: EXPLAIN.wave });
    const playing = playingFile === last.file;
    lastRow = make('div', { class: 'vs-last' },
      make('button', { class: 'vs-play', type: 'button', 'aria-label': playing ? 'Pause' : 'Play the last recorded clip', onclick: () => play(last.file) }, makeIcon(playing ? 'pause' : 'play')),
      board.waveCanvas,
      make('div', { style: { flex: 'none', textAlign: 'right' } }, make('div', {}, make('strong', {}, lookup(last.file)?.clip.label || last.file.split('/').at(-1))), make('div', { style: { color: 'var(--text3)', fontSize: '12px' } }, `last recorded · ${last.seconds} s`)));
    const url = last.file;
    peaksOf(url, 120).then((p) => {
      if (board.closed || board.waveFile !== url) return;
      board.wavePeaks = p;
      board.paintWave();
    });
  }
  return make('div', { class: 'vs-card' }, make('h2', {}, 'Now recording', info(EXPLAIN.now)), content, lastRow);
}

export function setsCard(board) {
  const { run, sets, filter, play, playingFile, draw } = board;
  const recording = board.isLive() ? run?.current?.file : null;
  const rows = sets.flatMap((s) => s.clips.map((c) => ({ s, c, state: c.file === recording ? 'recording' : c.state })));
  const shown = rows.filter(({ s, c, state }) =>
    (filter.set === 'all' || filter.set === s.title) && (filter.lang === 'all' || filter.lang === s.lang) && (filter.state === 'all' || filter.state === state)
    && (!filter.q || `${c.label} ${c.meaning} ${c.telugish}`.toLowerCase().includes(filter.q.toLowerCase())));
  const titles = [...new Set(sets.map((s) => s.title))];
  const sel = (key, options) => make('select', { 'aria-label': key, onchange: (e) => ((filter[key] = e.target.value), draw()) },
    options.map(([v, label]) => make('option', { value: v, selected: filter[key] === v ? '' : null }, label)));
  const summary = make('div', { class: 'vs-sets' }, sets.map((s) => {
    const n = { ready: 0, waiting: 0, missing: 0 };
    for (const c of s.clips) n[c.state]++;
    return make('div', { class: 'vs-set', title: EXPLAIN.set },
      make('div', { class: 't' }, `${s.title} · ${LANG[s.lang]}`),
      make('div', { class: 'vs-stack', role: 'img', 'aria-label': `${n.ready} ready, ${n.waiting} waiting, ${n.missing} missing` },
        ['ready', 'waiting'].map((k) => n[k] && make('i', { style: { width: `${(n[k] / s.clips.length) * 100}%`, background: STATE[k].color } }))),
      make('div', { class: 'c' }, `${n.ready} ready · ${n.waiting} waiting · ${n.missing} missing${s.engine ? ` · ${s.engine}` : ''}`));
  }));
  return make('div', { class: 'vs-card vs-hide-compact', style: { marginBottom: '16px' } },
    make('h2', {}, 'All clips', info(EXPLAIN.clips), make('span', { class: 'hint' }, `${shown.length} of ${rows.length} shown`)),
    summary,
    make('div', { class: 'vs-filters' },
      sel('set', [['all', 'All sets'], ...titles.map((t) => [t, t])]),
      sel('lang', [['all', 'All languages'], ['en', 'English'], ['te', 'Telugu']]),
      sel('state', [['all', 'Any state'], ...Object.entries(STATE).map(([k, v]) => [k, v.label])]),
      make('input', { type: 'search', placeholder: 'Search clips or meanings…', 'aria-label': 'Search clips', value: filter.q, oninput: (e) => ((filter.q = e.target.value), draw(true)) })),
    make('div', { class: 'vs-scroll' }, make('table', { class: 'vs-table' },
      make('thead', {}, make('tr', {},
        make('th', {}, 'State', info(EXPLAIN.state)), make('th', {}, 'Clip'), make('th', {}, 'Set'), make('th', {}, 'Language'),
        make('th', {}, 'Meaning (English)'), make('th', {}, 'Length', info(EXPLAIN.length)), make('th', {}, ''))),
      make('tbody', {}, shown.map(({ s, c, state }) => {
        const st = STATE[state];
        return make('tr', {},
          make('td', {}, make('span', { class: 'vs-state', style: { '--c': st.color }, title: EXPLAIN.state }, st.label)),
          make('td', {}, c.label),
          make('td', {}, s.title),
          make('td', {}, LANG[s.lang]),
          make('td', { class: 'meaning' }, c.meaning, c.telugish && make('div', { class: 'tel', title: EXPLAIN.telugish }, `Telugish: ${c.telugish}`)),
          make('td', { class: 'num' }, c.seconds ? `${c.seconds} s` : '–'),
          make('td', {}, make('button', { class: 'vs-mini', type: 'button', disabled: state === 'missing' || state === 'recording' ? '' : null, 'aria-label': `Play ${c.label}`, title: 'Play', onclick: () => play(c.file) }, makeIcon(playingFile === c.file ? 'pause' : 'play'))));
      })))));
}

export function logCard({ log }) {
  return make('div', { class: 'vs-card vs-hide-compact' }, make('h2', {}, 'Event log', info(EXPLAIN.log)),
    log.length ? make('div', { class: 'vs-log', role: 'log' }, log.map((e) => make('div', {}, make('span', {}, time(e.at)), make('span', {}, e.text)))) : make('p', { class: 'vs-empty' }, 'Events appear here as a run goes.'));
}
