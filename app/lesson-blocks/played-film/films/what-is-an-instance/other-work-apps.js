// The other apps people use at work, drawn small for the office screens of part 1 (168 × 98, top-left
// at (0, 0)): mail, team chat and a spreadsheet. They are there so the film does not say "an office is
// only ServiceNow": people work in these all day and open ServiceNow when they need something (Asha
// switches from chat to ServiceNow when she asks for a laptop). Plain drawings told apart by shape and
// colour, with no product's name or logo: a list of letters, chat bubbles, a green grid.

import { line, label } from './app-pages.js';

/** The top bar every one of them has, in the app's own colour, with its plain name. */
function topBar(colour, name) {
  return `<rect width="168" height="98" fill="#f8fafc"/><rect width="168" height="14" fill="${colour}"/>
    <text x="7" y="10" font-size="7.5" font-weight="800" fill="#fff">${name}</text>`;
}

/** Mail: folders on the left, a list of letters (the newest unread, in bold), one letter open. */
function mail() {
  const letter = (i) => `<rect x="34" y="${18 + i * 15}" width="54" height="13" rx="2" fill="${i ? '#fff' : '#dbeafe'}"/>
    ${line(37, 21 + i * 15, [30, 36, 26, 32, 28][i], i ? '#94a3b8' : '#1e40af', 2.4)}${line(37, 26.5 + i * 15, [44, 38, 46, 34, 40][i], '#cbd5e1', 2)}`;
  return `${topBar('#2563eb', 'Mail')}<rect y="14" width="30" height="84" fill="#e2e8f0"/>
    ${[0, 1, 2, 3].map((i) => line(5, 22 + i * 10, [18, 14, 16, 12][i], i ? '#94a3b8' : '#2563eb', 3)).join('')}
    ${[0, 1, 2, 3, 4].map(letter).join('')}
    <rect x="92" y="18" width="72" height="76" rx="2" fill="#fff"/>${label(96, 26, 'Team lunch on Friday', 4, '#1f2937', 'font-weight="800"')}
    ${[0, 1, 2, 3, 4].map((i) => line(96, 32 + i * 7, [62, 58, 64, 50, 40][i], '#cbd5e1', 2.4)).join('')}`;
}

/** Team chat: a list of people on the left, a conversation of bubbles, and a box to type in. */
function chat() {
  const person = (i) => `<circle cx="9" cy="${24 + i * 13}" r="4.5" fill="${['#f5b544', '#5ad18a', '#e46a6a', '#9b7bd8', '#5b8def'][i]}"/>${line(16, 23 + i * 13, 10, '#c4b5fd', 2.2)}`;
  const bubble = (y, mine, width) => `<rect x="${mine ? 160 - width : 36}" y="${y}" width="${width}" height="10" rx="5" fill="${mine ? '#7c6fd6' : '#fff'}"/>
    ${line(mine ? 164 - width : 40, y + 3.8, width - 10, mine ? '#e0dcff' : '#cbd5e1', 2.2)}`;
  return `${topBar('#5b4fc4', 'Chat')}<rect y="14" width="30" height="84" fill="#3e3592"/>${[0, 1, 2, 3, 4].map(person).join('')}
    ${bubble(20, false, 60)}${bubble(34, true, 46)}${bubble(48, false, 70)}${bubble(62, true, 38)}
    <rect x="34" y="82" width="128" height="11" rx="5.5" fill="#fff" stroke="#c4b5fd" stroke-width=".8"/>${line(39, 86.5, 40, '#cbd5e1', 2)}`;
}

/** A spreadsheet: column letters, row numbers, a grid of numbers, and one small bar chart. */
function spreadsheet() {
  const columns = ['A', 'B', 'C', 'D', 'E'].map((letter, i) => `<text x="${24 + i * 22}" y="23.5" font-size="3.6" fill="#64748b" text-anchor="middle">${letter}</text>`).join('');
  const rows = Array.from({ length: 8 }, (_, r) => `<text x="7" y="${32 + r * 8}" font-size="3.4" fill="#64748b" text-anchor="middle">${r + 1}</text>
    ${[0, 1, 2, 3, 4].map((c) => line(16 + c * 22, 29.5 + r * 8, [12, 16, 10, 14, 8][(r + c) % 5], r ? '#94a3b8' : '#166534', 2)).join('')}`).join('');
  const grid = Array.from({ length: 6 }, (_, c) => `<rect x="${13 + c * 22}" y="19" width=".4" height="75" fill="#d1d5db"/>`).join('')
    + Array.from({ length: 10 }, (_, r) => `<rect x="0" y="${26 + r * 8}" width="124" height=".4" fill="#d1d5db"/>`).join('');
  const bars = [22, 34, 28, 44].map((height, i) => `<rect x="${134 + i * 7}" y="${88 - height}" width="5" height="${height}" rx="1" fill="#22a05b"/>`).join('');
  return `${topBar('#1f7a46', 'Sheet')}<rect y="14" width="168" height="5" fill="#e7f3ec"/><rect y="19" width="124" height="7" fill="#f1f5f9"/>
    <rect y="19" width="13" height="79" fill="#f1f5f9"/>${grid}${columns}${rows}<rect x="128" y="22" width="38" height="70" rx="2" fill="#fff"/>${bars}`;
}

export const OTHER_WORK_APPS = { mail, chat, spreadsheet };
