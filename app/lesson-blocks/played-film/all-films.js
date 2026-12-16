// Every played film, by the name a note's ```kv-film block uses, with its title (so a card or chip
// can show it before anything loads). A film's pictures and scenes load only when a page shows it.

export const FILMS = {
  'before-you-script': {
    title: { en: 'Before you script', te: 'Script raase mundu' },
    load: () => import('./films/before-you-script/film.js').then((code) => code.FILM),
  },
  'what-is-an-instance': {
    title: { en: 'What is an instance', te: 'Instance ante enti' },
    load: () => import('./films/what-is-an-instance/film.js').then((code) => code.FILM),
  },
  'surface-area-of-a-cuboid': {
    title: { en: 'Surface area of a cuboid', te: 'Cuboid surface area' },
    load: () => import('./films/surface-area-of-a-cuboid/film.js').then((code) => code.FILM),
  },
};
