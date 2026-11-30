// A level: one lesson, played like a guided episode instead of a page of tabs.
//
//   mountLevel(el, note, { t, course }) → cleanup
//
// Rover levels (`level: rover`) open Mission Control on their mission in level mode: Explain plays,
// the player drives the rover, answers the checkpoint and finishes the level.
// Every other lesson plays chapter by chapter (the idea → try it → remember → explain it → exam,
// from its ## sections): one chapter on screen at a time, one big Next, the recorded voice where
// there is one, and the next chapter comes by itself after the voice when there is nothing to do.
// Stars: the idea (first chapter), trying it (the Play chapter or the game), the last chapter (or
// the game's checkpoint). Finishing shows "Level complete" and offers the next level.

import { h, fill, icon } from '../../core/ui.js';
import { inLang, colorOf, setUi } from '../../core/store.js';
import { renderMarkdown } from '../../core/markdown.js';
import { splitSections, speechText, textKey } from '../../core/lesson.js';
import { getLang } from '../../core/i18n.js';
import { loadProgress, markPart, setDone, starsFor, setLast } from '../../core/progress.js';
import { hydrate } from '../blocks.js';
import { termifyProse } from '../../overlays/words.js';
import { frameLoop, ACTIVE, IDLE } from '../../engine/loop.js';

const AUTO_NEXT_MS = 3200; // after the voice ends, the next chapter comes by itself (unless the learner acts)
const NEXT_LEVEL_MS = 6000; // on "Level complete", the next level starts by itself (unless the learner acts)

/** The chapters of a lesson, in order, from its sections (the intro belongs to the idea). */
function chaptersOf(view, t) {
  const parts = splitSections(view.body);
  const list = [
    { key: 'see', star: 'idea', title: t('chIdea'), md: [parts.intro, parts.see].filter(Boolean).join('\n\n') },
    { key: 'play', star: 'try', title: t('chTry'), md: parts.play },
    { key: 'remember', title: t('chRemember'), md: parts.remember },
    { key: 'explain', title: t('chExplain'), md: parts.explain },
    { key: 'exam', title: t('chExam'), md: parts.exam },
  ].filter((c) => c.md && c.md.trim());
  if (list.length) list[list.length - 1].star ??= 'quiz';
  return { list, parts };
}

/**
 * A countdown on a button: fills a ring for `ms`, then calls `done`. Any key, click or wheel on
 * the page cancels it. Returns cancel().
 */
function countdown(btn, ms, done) {
  btn.classList.add('counting');
  let elapsed = 0;
  const cancel = () => {
    ticker.remove();
    btn.classList.remove('counting');
    btn.style.removeProperty('--k');
    for (const ev of ['pointerdown', 'keydown', 'wheel']) document.removeEventListener(ev, cancel, true);
  };
  const ticker = frameLoop.add((dt) => {
    elapsed += dt;
    const k = Math.min(1, elapsed / ms);
    btn.style.setProperty('--k', k.toFixed(3));
    if (k < 1) return ACTIVE;
    cancel();
    done();
    return IDLE;
  });
  for (const ev of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(ev, cancel, true);
  return cancel;
}

export function mountLevel(el, note, { t, course }) {
  const view = inLang(note);
  const lessons = course.lessons.filter((l) => !l.placeholder);
  const at = lessons.indexOf(note);
  const next = lessons[at + 1] || null;
  const mapHref = `#/learn/${course.course.id}`;
  const chapterNote = course.modules.find((m) => m.lessons.includes(note))?.module;
  const kicker = `${t('levelN', at + 1)} · ${inLang(chapterNote)?.title || ''}`;
  setLast(note.id);
  setUi({ lastLesson: note.id });
  document.title = `${view.title} · ${inLang(course.course).title}`;
  let cleanups = [];
  let finished = false;

  // ---------- Level complete ----------
  function complete() {
    if (finished) return;
    finished = true;
    setDone(note.id, true);
    const stars = starsFor(loadProgress().levels[note.id]);
    const nextBtn = next && h('a', { class: 'btn primary lv-next', href: `#/learn/${next.id}` }, icon('play'), t('nextLevel', inLang(next).title));
    const done = h('div', { class: 'lv-done', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('levelComplete') },
      h('div', { class: 'lv-done-card', style: { '--c': colorOf(note) } },
        h('span', { class: 'lv-done-kicker' }, kicker),
        h('h2', {}, t('levelComplete')),
        h('div', { class: 'lv-done-stars', 'aria-label': t('starsOf', stars) }, [0, 1, 2].map((k) => h('span', { class: `lv-star ${k < stars ? 'on' : ''}`, style: { '--i': k } }, icon('star')))),
        h('p', { class: 'lv-done-title' }, view.title),
        h('div', { class: 'lv-done-actions' },
          nextBtn || h('a', { class: 'btn primary', href: mapHref }, icon('star'), t('allDone')),
          h('a', { class: 'btn', href: mapHref }, icon('graph'), t('backToMap')))));
    document.body.append(done);
    cleanups.push(() => done.remove());
    (nextBtn || done.querySelector('.btn.primary'))?.focus({ preventScroll: true });
    if (nextBtn) cleanups.push(countdown(nextBtn, NEXT_LEVEL_MS, () => (location.hash = `#/learn/${next.id}`)));
  }

  // ---------- Rover levels: the game in level mode ----------
  if (note.level === 'rover' && note.mission) {
    fill(el, h('div', { class: 'lv-loading' }, h('div', { class: 'orbit' }), h('p', {}, view.title)));
    const host = h('div', { class: 'lv-rover' });
    el.append(host);
    let cleanup = null;
    import('../rover.js').then(({ mountRover }) => {
      if (finished === null) return;
      cleanup = mountRover(host, '', {
        mission: note.mission - 1,
        onProgress: (part) => {
          markPart(note.id, part);
          if (part === 'try') setDone(note.id, true); // the mission is done; the checkpoint earns the third star
        },
        onFinish: complete,
        onExit: () => (location.hash = mapHref),
      });
    });
    return () => {
      finished = null;
      cleanup?.();
      for (const c of cleanups) c();
    };
  }

  // ---------- Every other lesson: chapter by chapter ----------
  const { list } = chaptersOf(view, t);
  const untranslated = getLang() === 'te' && !note.te;
  const voice = getLang() === 'te' ? note.voiceTe : note.voice;
  let index = 0;
  let narration = null;
  let cancelAuto = null;
  let unhydrate = null;

  const dots = h('ol', { class: 'lv-dots', 'aria-label': t('chapters') });
  const stage = h('div', { class: 'lv-stage' });
  const backBtn = h('button', { class: 'btn lv-back', type: 'button', onclick: () => go(index - 1) }, icon('chevronLeft'), t('prevChapter'));
  const nextBtn = h('button', { class: 'btn primary lv-continue', type: 'button', onclick: () => advance() });
  const shell = h('div', { class: 'lv', style: { '--c': colorOf(note) } },
    h('header', { class: 'lv-top' },
      h('a', { class: 'icon-btn lv-close', href: mapHref, title: t('backToMap'), 'aria-label': t('backToMap') }, icon('x')),
      h('div', { class: 'lv-titles' }, h('span', { class: 'lv-kicker' }, kicker), h('strong', {}, view.title)),
      dots,
      h('a', { class: 'btn ghost lv-notes', href: `#/note/${note.id}`, title: t('docViewTitle') }, icon('book'), h('span', {}, t('docView')))),
    untranslated && h('p', { class: 'lv-lang' }, icon('globe'), t('noTelugish')),
    stage,
    h('footer', { class: 'lv-bottom' }, backBtn, nextBtn));
  fill(el, shell);

  function stopVoice() {
    narration?.pause();
    narration = null;
    cancelAuto?.();
    cancelAuto = null;
  }

  /** A Listen button for this chapter, when a recording says exactly its text (as on the old page). */
  function listen(chapter) {
    const keyOf = chapter.key === 'see' ? ['intro', 'see'] : [chapter.key];
    const clips = keyOf.map((k) => [k, voice?.parts?.[k]]).filter(([k, c]) => c && c.key === textKey(speechText(k === 'intro' ? splitSections(view.body).intro : splitSections(view.body)[k] || '')));
    if (!clips.length) return null;
    const src = (c) => `content/${voice.dir ? `${voice.dir}/` : ''}${c.file}`;
    const btn = h('button', { class: 'btn small lv-listen', type: 'button', 'aria-pressed': 'false' });
    const draw = (on) => (btn.setAttribute('aria-pressed', String(on)), fill(btn, icon(on ? 'pause' : 'play'), on ? t('listenPause') : t('listen')));
    draw(false);
    let i = 0;
    const playFrom = () => {
      narration = new Audio(src(clips[i][1]));
      narration.addEventListener('ended', () => {
        if (++i < clips.length) return playFrom();
        draw(false);
        narration = null;
        // Nothing to do in this chapter? Then the next one comes by itself, like an episode.
        if (!stage.querySelector('.kv-block')) cancelAuto = countdown(nextBtn, AUTO_NEXT_MS, () => advance());
      });
      narration.play().catch(() => draw(false));
      draw(true);
    };
    btn.addEventListener('click', () => {
      if (narration && !narration.paused) return (narration.pause(), draw(false));
      if (narration) return (narration.play().catch(() => {}), draw(true));
      i = 0;
      playFrom();
    });
    return btn;
  }

  function drawDots() {
    fill(dots, list.map((c, i) => h('li', { class: i < index ? 'done' : i === index ? 'now' : '' },
      h('button', { type: 'button', onclick: () => go(i), 'aria-current': i === index ? 'step' : null }, h('b', {}, i < index ? icon('check') : String(i + 1)), h('span', {}, c.title)))));
  }

  function go(i) {
    if (i < 0 || i >= list.length) return;
    stopVoice();
    unhydrate?.();
    index = i;
    const chapter = list[i];
    const prose = h('div', { class: 'prose lv-prose', html: renderMarkdown(chapter.md).html });
    fill(stage, h('section', { class: 'lv-chapter', 'aria-labelledby': 'lv-ch-title' },
      h('div', { class: 'lv-chapter-head' }, h('span', { class: 'lv-chapter-n' }, t('chapterOf', i + 1, list.length)), h('h2', { id: 'lv-ch-title' }, chapter.title), listen(chapter)),
      prose));
    termifyProse(prose, new Set());
    unhydrate = hydrate(stage);
    backBtn.disabled = i === 0;
    const last = i === list.length - 1;
    fill(nextBtn, last ? [icon('star'), t('finishLevel')] : [t('nextChapter', list[i + 1].title), icon('arrowRight')]);
    drawDots();
    stage.scrollTop = 0;
    el.scrollTop = 0;
  }

  /** Next: the chapter just finished earns its star; after the last one, the level is complete. */
  function advance() {
    const chapter = list[index];
    if (chapter?.star) markPart(note.id, chapter.star);
    if (index >= list.length - 1) return complete();
    go(index + 1);
  }

  const onKey = (e) => {
    if (finished || e.target.closest?.('input, textarea, [contenteditable]')) return;
    if (e.key === 'ArrowRight' && !e.ctrlKey && !e.metaKey) (e.preventDefault(), advance());
    if (e.key === 'ArrowLeft' && !e.ctrlKey && !e.metaKey) (e.preventDefault(), go(index - 1));
  };
  document.addEventListener('keydown', onKey);
  if (list.length) go(0);
  else fill(stage, h('div', { class: 'soon-panel big' }, icon('lock'), h('p', {}, t('building'))));

  return () => {
    finished = null;
    stopVoice();
    unhydrate?.();
    document.removeEventListener('keydown', onKey);
    for (const c of cleanups) c();
  };
}
