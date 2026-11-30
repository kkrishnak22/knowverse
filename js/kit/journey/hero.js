// ```kv-journey``` — the journey's front door, for any page (the Programming Universe page uses it):
// the course, its stars and progress, and one big button to the next level, plus a way to the map.
// One click from the page into the right level; nothing heavy loads (no map, no game).

import { h, fill, icon } from '../../core/ui.js';
import { inLang } from '../../core/store.js';
import { translator } from '../../core/i18n.js';
import { courses, levelIds } from '../../core/course.js';
import { loadProgress, nextInOrder, chapterState } from '../../core/progress.js';

const t = translator({
  en: {
    kicker: 'Your journey',
    stats: (done, total, stars, max) => `${done} of ${total} levels · ★ ${stars} of ${max}`,
    start: (title) => `Start: ${title}`,
    continue: (title) => `Continue: ${title}`,
    done: 'Every level done!',
    map: 'Open the map',
    none: 'The journey for this universe is on its way.',
  },
  te: {
    kicker: 'Nee journey',
    stats: (done, total, stars, max) => `${total} lo ${done} levels · ★ ${max} lo ${stars}`,
    start: (title) => `Start: ${title}`,
    continue: (title) => `Continue: ${title}`,
    done: 'Anni levels aipoyayi!',
    map: 'Map open cheyyi',
    none: 'Ee universe journey twaralo vastundi.',
  },
});

export function mountHero(el) {
  const draw = () => {
    const course = courses()[0];
    if (!course) return fill(el, h('p', { class: 'kv-journey-none' }, t('none')));
    const ids = levelIds(course);
    const p = loadProgress();
    const st = chapterState(p, ids);
    const next = nextInOrder(p, ids);
    const nextNote = next && course.lessons.find((l) => l.id === next);
    const view = inLang(course.course);
    fill(el, h('section', { class: 'kv-journey' },
      h('div', { class: 'kv-journey-art', 'aria-hidden': 'true' }, h('i', { class: 'planet mars' }), h('i', { class: 'planet earth' }), h('i', { class: 'trail' })),
      h('div', { class: 'kv-journey-body' },
        h('span', { class: 'kv-journey-kicker' }, t('kicker')),
        h('h2', {}, view.title),
        view.description && h('p', {}, view.description),
        h('div', { class: 'kv-journey-stats' },
          h('span', { class: 'kv-journey-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': st.total, 'aria-valuenow': st.done }, h('i', { style: { width: `${(st.done / Math.max(1, st.total)) * 100}%` } })),
          h('span', {}, t('stats', st.done, st.total, st.stars, st.maxStars))),
        h('div', { class: 'kv-journey-actions' },
          h('a', { class: 'btn primary', href: next ? `#/learn/${next}` : `#/learn/${course.course.id}` }, icon('play'), next ? t(st.done ? 'continue' : 'start', inLang(nextNote).title) : t('done')),
          h('a', { class: 'btn', href: `#/learn/${course.course.id}` }, icon('graph'), t('map'))))));
  };
  draw();
  document.addEventListener('kv-progress-changed', draw);
  return () => document.removeEventListener('kv-progress-changed', draw);
}
