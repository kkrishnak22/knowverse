// The lesson's line of time, the way video players show it (YouTube's chapters): the whole chapter
// as one bar made of its parts, with small gaps between parts and the student's turns marked; the
// played share filled in, a round handle at "now", and the time as "0:42 / 3:37". Pointing at the bar
// shows the moment and that part's first words above it; pressing or dragging goes there. With the
// bar picked, ← and → go 5 seconds back or on, Home and End to the start and the end.

import { make } from '../../shared/page-pieces.js';
import { setText, setSetting, setLookSetting, switchLook, whenKeyPressed } from '../../shared/browser-words.js';
import { whenPointed, sizeOf } from '../../shared/screen-words.js';
import { asAClock } from './lesson-timeline.js';

const STEP = 5; // seconds an arrow key moves
const LABEL_WORDS = 7; // words of a part's line shown when pointing at it

const shortLabel = (words) => {
  const all = words.split(/\s+/);
  return all.length > LABEL_WORDS ? `${all.slice(0, LABEL_WORDS).join(' ')}…` : words;
};

/**
 * Make the bar for `chapterLine` (lesson-timeline.js). `whenSeeking(place, seconds)` is told where to
 * go. Gives back { bar, time, showMoment(place, seconds), stop }.
 */
export function makeTheProgressBar({ t, chapterLine, whenSeeking }) {
  const { parts, total } = chapterLine;
  const fills = parts.map(() => make('span', { class: 'kvc-scrub-fill' }));
  const pieces = parts.map((part, place) => make('span', {
    class: `kvc-scrub-part ${part.isAStop ? 'is-a-stop' : ''}`, style: `flex-grow: ${Math.max(part.length, 0.5)}`,
  }, fills[place]));
  const handle = make('span', { class: 'kvc-scrub-handle' });
  const previewTime = make('strong', {});
  const previewWords = make('span', {});
  const preview = make('span', { class: 'kvc-scrub-preview', 'aria-hidden': 'true' }, previewTime, previewWords);
  const bar = make('div', { class: 'kvc-scrub', role: 'slider', tabindex: '0', 'aria-label': t('progress'), 'aria-valuemin': '0', 'aria-valuemax': String(Math.round(total)) },
    make('span', { class: 'kvc-scrub-parts' }, pieces), handle, preview);
  const time = make('span', { class: 'kvc-lesson-time' });
  let now = 0;
  let dragging = false;

  const momentAt = (x) => (Math.max(0, Math.min(x / (sizeOf(bar).width || 1), 1))) * total;

  /** Fill every part up to `moment`, and put the handle there. */
  function drawUpTo(moment) {
    const at = chapterLine.partAt(moment);
    fills.forEach((fill, place) => setLookSetting(fill, '--played', String(place < at.place ? 1 : place > at.place ? 0 : at.seconds / (parts[place].length || 1))));
    setLookSetting(handle, '--at', `${(moment / (total || 1)) * 100}%`);
  }

  function showPreview(moment) {
    const at = chapterLine.partAt(moment);
    setText(previewTime, asAClock(moment));
    setText(previewWords, shortLabel(parts[at.place].label || ''));
    setLookSetting(preview, '--at', `${(moment / (total || 1)) * 100}%`);
    switchLook(bar, 'is-pointed', true);
  }

  function goTo(moment) {
    const at = chapterLine.partAt(moment);
    now = moment;
    drawUpTo(moment);
    whenSeeking(at.place, at.seconds);
  }

  const stops = [
    whenPointed(bar, {
      press: (point) => { dragging = true; switchLook(bar, 'is-dragging', true); drawUpTo(momentAt(point.x)); showPreview(momentAt(point.x)); },
      move: (point) => { showPreview(momentAt(point.x)); if (dragging) drawUpTo(momentAt(point.x)); },
      lift: (point) => {
        if (!dragging) return;
        dragging = false;
        switchLook(bar, 'is-dragging', false);
        if (point.isALift) goTo(momentAt(point.x));
        if (!point.isAMouse) switchLook(bar, 'is-pointed', false);
      },
      leave: () => !dragging && switchLook(bar, 'is-pointed', false),
    }),
    whenKeyPressed((key) => {
      const to = { ArrowLeft: now - STEP, ArrowRight: now + STEP, Home: 0, End: total - 0.1 }[key.name];
      if (to === undefined) return;
      key.stopTheUsualAction();
      goTo(Math.max(0, Math.min(to, total)));
    }, { on: bar }),
  ];

  return {
    bar,
    time,
    /** Show where the lesson is now: part `place`, `seconds` into its line. */
    showMoment(place, seconds) {
      const moment = chapterLine.momentOf(place, seconds);
      if (dragging || Math.abs(moment - now) < 0.05 && moment !== 0) return;
      now = moment;
      drawUpTo(moment);
      setText(time, `${asAClock(moment)} / ${asAClock(total)}`);
      setSetting(bar, 'aria-valuenow', String(Math.round(moment)));
      setSetting(bar, 'aria-valuetext', t('timeOf', asAClock(moment), asAClock(total)));
    },
    stop: () => stops.forEach((stop) => stop()),
  };
}
