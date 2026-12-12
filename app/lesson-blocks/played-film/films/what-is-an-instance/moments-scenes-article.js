// The pictures of the help-article look-closer moments (moments-english.js says what they say), on the
// article page of app-pages-article.js:
//   article        the colleague scrolls the article; a plain search page shows the same idea from daily
//                  life (typing "how to reset password"); back on the article a badge says Acme's own IT
//                  team wrote it; then "Was this article helpful?" glows: one way to look deeper
//   article-more   "When do I need a ticket?": Yes lights for a quick answer, then No, and "Report a
//                  problem" takes its place, for when the article did not fix it

import { pop, show, hide, go, cam, type, scene } from '../../film-cue-makers.js';
import { closeOnTheScreenOf, breathing, hideTheOfficeHints } from './moments-scenes-kit.js';

export const ARTICLE_SPOTS = {
  'article-more': [{ piece: 'c3-moment-bottom', moment: 'article-more', label: { en: 'When do I need a ticket?', te: 'Ticket eppudu kaavali?' } }],
};

export const ARTICLE_SCENES = {
  article: scene(.8,
    hideTheOfficeHints(), [0, 'c3-scroll', { y: 0 }, 0, 'linear'], cam(0, ...closeOnTheScreenOf('c3'), 1.0, 'inout'),
    go('reads', 'c3-scroll', 0, -16, 1.2, 'inout'),
    show('Google-0.3', 'c3-search', .25), type('Google', 'c3-search-words', 'how to reset password', 1.1),
    hide('company-0.4', 'c3-search', .25), pop('company', 'c3-by-acme', .4),
    show('end-0.6', 'c3-moment-bottom', .3),
    ['end-0.3', 'wait', { spots: 'article-more' }],
    breathing('end-0.3', 'c3-helpful-hint')),
  'article-more': scene(.8,
    hide(0, 'c3-helpful-hint', .2),
    pop('quick', 'c3-helpful-yes', .35),
    hide('needed-0.3', 'c3-helpful-yes', .2), pop('needed-0.2', 'c3-helpful-no', .35),
    hide('fix-0.2', 'c3-helpful', .2), hide('fix-0.2', 'c3-helpful-no', .2), show('fix-0.1', 'c3-report', .3)),
};
