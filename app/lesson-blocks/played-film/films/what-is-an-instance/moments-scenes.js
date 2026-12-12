// The pictures of the look-closer moments (moments-english.js says what they say), and which glowing
// things open which moment. Each moment starts where the film waits; coming back puts every piece and
// the camera back exactly (film-moment.js), so a moment may change anything it shows.
//
//   office      the screens in the office at the end of shot 7 (scenes-part-1-office-wait.js)
//   asha        Asha's screen: the catalogue item, Order Now, and her manager's yes
//   asha-more   from Asha's page, "All items": what else people ask for
//   it …        the IT person's screen: moments-scenes-it.js
//   manager     the manager's screen: moments-scenes-manager.js
//   article …   the help article: moments-scenes-article.js
//   hr          the HR person's screen: moments-scenes-hr.js
//   priya       Priya's to-dos: moments-scenes-priya.js
//   changes     the change calendar: moments-scenes-changes.js
//   game-servers  the end of part 2, Priya's unit in the game company's rack: moments-scenes-game.js

import { pop, show, hide, go, cam, scene } from '../../film-cue-makers.js';
import { press } from './scenes-office-life.js';
import { closeOnTheScreenOf, breathing, hideTheOfficeHints } from './moments-scenes-kit.js';
import { IT_SPOTS, IT_SCENES } from './moments-scenes-it.js';
import { MANAGER_SCENES } from './moments-scenes-manager.js';
import { ARTICLE_SPOTS, ARTICLE_SCENES } from './moments-scenes-article.js';
import { HR_SCENES } from './moments-scenes-hr.js';
import { PRIYA_SCENES } from './moments-scenes-priya.js';
import { CHANGES_SCENES } from './moments-scenes-changes.js';
import { GAME_SPOTS, GAME_SCENES } from './moments-scenes-game.js';

export const LOOK_CLOSER = {
  office: [
    { piece: 'c1-app', moment: 'it', label: { en: "The IT person's screen", te: 'IT person screen' } },
    { piece: 'c2-app', moment: 'hr', label: { en: "The HR person's screen", te: 'HR person screen' } },
    { piece: 'c3-app', moment: 'article', label: { en: 'The help article', te: 'Help article' } },
    { piece: 'p-app', moment: 'priya', label: { en: "Priya's screen", te: 'Priya screen' } },
    { piece: 'c6-app', moment: 'asha', label: { en: "Asha's screen", te: 'Asha screen' } },
    { piece: 'c7-app', moment: 'manager', label: { en: "The manager's screen", te: 'Manager screen' } },
    { piece: 'c4-app', moment: 'changes', label: { en: 'The change calendar', te: 'Change calendar' } },
  ],
  ...IT_SPOTS,
  ...ARTICLE_SPOTS,
  ...GAME_SPOTS,
  'asha-more': [{ piece: 'c6-browse', moment: 'asha-more', label: { en: 'All items', te: 'All items' } }],
};

export const MOMENT_SCENES = {
  asha: scene(.8,
    cam(0, ...closeOnTheScreenOf('c6'), 1.0, 'inout'), hideTheOfficeHints(),
    [0, 'c6-done', { o: 0 }, 0, 'linear'], [0, 'c6-stage-approved', { s: 0, o: 0 }, 0, 'linear'], [0, 'c6-stage-line', { o: 0 }, 0, 'linear'],
    [0, 'c6-order', { o: 1 }, 0, 'linear'], [0, 'c6-cursor', { x: 72, y: 88 }, 0, 'linear'],
    go('picks', 'c6-cursor', 124, 64, .7, 'inout'),
    press('presses', 'c6-arms', 3), ['presses', 'c6-cursor', { s: .8 }, .07, 'out'], ['presses+0.08', 'c6-cursor', { s: 1 }, .15, 'out'],
    hide('presses+0.1', 'c6-order', .08), show('presses+0.1', 'c6-ordered', .08), pop('presses+0.15', 'c6-stage-waiting', .35),
    hide('yes', 'c6-ordered', .1), show('yes', 'c6-done', .1), hide('yes', 'c6-stage-waiting', .1), pop('yes', 'c6-stage-approved', .35), show('yes+0.1', 'c6-stage-line', .25),
    ['end-0.3', 'wait', { spots: 'asha-more' }],
    breathing('end-0.3', 'c6-browse-hint')),
  'asha-more': scene(.8,
    hide(0, 'c6-browse-hint', .2), hide(0, 'c6-cursor', .2),
    show('Laptops-0.2', 'c6-items', .35)),
  ...IT_SCENES,
  ...MANAGER_SCENES,
  ...ARTICLE_SCENES,
  ...HR_SCENES,
  ...PRIYA_SCENES,
  ...CHANGES_SCENES,
  ...GAME_SCENES,
};
