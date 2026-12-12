// Priya's friend group in the game of part 2 of "What is an instance": the same four people, with the
// same faces and shirt colours, on her phone, in the crowd of lakhs of players, on their own world and
// inside the game company's computers. Priya's shirt is the blue she wears in the office. Also where the
// part 2 places sit in the film's one big world, far below the office and the night-sky worlds.

import { COLOUR, player } from './game-world-kit.js';

export const PRIYAS_GROUP = [
  { name: 'Priya', shirt: '#5b8def', skin: '#e9b48f', hairColour: '#1d1d24', hair: 'ponytail' },
  { name: 'Meena', shirt: '#e85d75', skin: '#c98b62', hairColour: '#3b2418', hair: 'long' },
  { name: 'Arjun', shirt: '#f2c14e', skin: '#b97a52', hairColour: '#111827', hair: 'short' },
  { name: 'Sana', shirt: '#6cc0a8', skin: '#d9a07a', hairColour: '#5b3a29', hair: 'long' },
];

/** Priya's colour in the game: her world's sign, the ring round her group, her glow in the racks. */
export const PRIYAS_COLOUR = COLOUR.priya;

/** The middle of each part 2 place (what the camera looks at). */
export const THE_CROWD = { x: 0, y: 1500 };
export const HER_WORLD = { x: 0, y: 960 };
export const THE_GAME_SERVERS = { x: 1500, y: 1500 };

/** One of the group as a game player, standing on (0, 0). */
export const playerOf = (person, face = 'smile') => player(person.shirt, { face, hair: person.hair, hairColour: person.hairColour, skin: person.skin });

/** One of the group as a round picture (a face in a circle, radius 20), as games show friends. */
export function roundPictureOf(person, ringColour = '#fff') {
  return `<circle r="20" fill="${person.shirt}" opacity=".25"/>
    <g clip-path="url(#round-picture)"><g transform="translate(0 34) scale(.82)">${playerOf(person)}</g></g>
    <circle r="20" fill="none" stroke="${ringColour}" stroke-width="3"/>`;
}

/** The circle every round picture is cut to; drawn once in the world. */
export const ROUND_PICTURE_SHAPE = '<defs><clipPath id="round-picture"><circle r="20"/></clipPath></defs>';
