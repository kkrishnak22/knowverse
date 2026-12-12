// The middle column of the AI Knowledge Architect: the conversation with Claude, the typing box,
// and a reply arriving word by word (the draft on the right takes shape as it arrives).

import { findOnPage, switchLook, setHoverText, setLookSetting, putTheCursorIn } from '../shared/browser-words.js';
import { beforeTheNextFrame, theWindowSize } from '../shared/screen-words.js';
import { make, showInside, makeIcon } from '../shared/page-pieces.js';
import { readSettings } from '../shared/saved-in-this-browser.js';
import { currentUniverse } from '../notes/all-notes.js';
import { readNoteFile } from '../notes/note-file.js';
import { markdownToPage } from '../notes/markdown-to-page.js';
import { streamArchitect, offlineArchitect, buildSystemPrompt, toApiMessages, splitReply, modelLabel } from './ask-claude.js';
import { state, redraw, current, persist, draftMarkdown, applyFields, applyNote, pickFields } from './note-writer-state.js';
import { renderPreviewInto } from './draft-pane.js';

const SUGGESTIONS = [
  ['Structure my raw notes', 'Here are my raw notes on this topic. Organise them into a clear, well-structured note:\n\n'],
  ['Propose an outline', 'Propose an outline for this note before we write it. The note is about: '],
  ['Tighten the writing', 'Tighten the writing in the current draft without changing its meaning or dropping any detail.'],
  ['Suggest links', 'Which existing notes in the vault should this draft link to? Add the links where they fit naturally.'],
];

export function renderChat() {
  const pane = findOnPage('#chat-pane', state.root);
  const d = current();
  if (!d) {
    showInside(pane, 
      make('div', { class: 'empty-state' },
        make('div', { class: 'orbit' }),
        make('h2', {}, `AI Knowledge Architect · ${currentUniverse().name}`),
        make('p', {}, 'Tell the Architect what you know. It organises, writes and refines the note with you — and nothing is published until you approve it.'),
        make('ol', { class: 'steps' },
          make('li', {}, make('strong', {}, 'Converse'), ' — paste raw notes, answer questions, ask for rewrites.'),
          make('li', {}, make('strong', {}, 'Review'), ' — read the draft, edit it by hand, run the checks.'),
          make('li', {}, make('strong', {}, 'Approve & publish'), ' — the note joins the graph and, once connected, your GitHub repository.')),
        make('a', { class: 'btn primary', href: '#/architect/new' }, makeIcon('plus'), 'Start a new note')),
    );
    return;
  }

  const input = make('textarea', { class: 'composer-input', rows: 1, placeholder: 'Share what you know, paste raw notes, or ask for changes…', 'aria-label': 'Message the Architect',
    oninput: (e) => autosize(e.target),
    onkeydown: (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        submit();
      }
    } });
  const submit = () => {
    if (state.streaming) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    autosize(input);
    send(text);
  };

  showInside(pane, 
    make('header', { class: 'chat-head' },
      make('div', { class: 'chat-title' }, makeIcon('sparkles'), make('span', {}, 'Knowledge Architect')),
      make('span', { class: 'chat-sub' }, `${currentUniverse().name} Universe · ${readSettings().aiKey ? modelLabel(readSettings().aiModel) : 'Offline demo mode'}`),
    ),
    make('div', { class: 'messages', id: 'messages' }),
    make('div', { class: 'composer' },
      make('div', { class: 'composer-box' }, input,
        make('button', { class: 'send-btn', id: 'send-btn', type: 'button', title: 'Send', 'aria-label': 'Send', onclick: () => (state.streaming ? state.streaming.controller.abort() : submit()) }, makeIcon('send'))),
      make('p', { class: 'composer-hint' }, 'Enter to send · Shift + Enter for a new line · You approve everything before it is published'),
    ),
  );
  renderMessages();
  if (theWindowSize().width > 900) putTheCursorIn(input);
}

function autosize(el) {
  setLookSetting(el, 'height', 'auto');
  setLookSetting(el, 'height', `${Math.min(el.scrollHeight, 220)}px`);
}

function bubble(m) {
  if (m.role === 'user') return make('div', { class: 'msg user' }, make('div', { class: 'msg-body' }, m.content));
  const { chat, note, complete } = splitReply(m.content);
  return make('div', { class: `msg assistant ${m.error ? 'error' : ''}` },
    make('div', { class: 'avatar' }, makeIcon(m.error ? 'info' : 'sparkles')),
    make('div', { class: 'msg-body' },
      chat && make('div', { class: 'prose compact', html: markdownToPage(chat).html }),
      note != null && make('div', { class: `draft-chip ${m.streaming && !complete ? 'writing' : ''}` }, makeIcon(m.streaming && !complete ? 'edit' : 'check'), m.streaming && !complete ? 'Writing the draft…' : 'Draft updated — review it on the right'),
      m.streaming && !chat && note == null && make('div', { class: 'typing' }, make('i'), make('i'), make('i')),
      m.truncated && make('p', { class: 'muted small' }, 'The reply hit the length limit, so the draft was not replaced. Ask the Architect to continue or to split the note.'),
    ));
}

export function renderMessages() {
  const box = findOnPage('#messages', state.root);
  const d = current();
  if (!box || !d) return;
  const pinned = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  const items = d.messages.map(bubble);
  if (state.streaming) items.push(bubble({ role: 'assistant', content: state.streaming.text, streaming: true }));
  if (!items.length) {
    const putInTheTypingBox = (text) => {
      const input = findOnPage('.composer-input', state.root);
      input.value = text;
      autosize(input);
      input.focus();
      input.setSelectionRange(text.length, text.length);
    };
    items.push(make('div', { class: 'chat-welcome' },
      make('div', { class: 'orbit small' }),
      make('h3', {}, 'What should this note capture?'),
      make('p', {}, 'Give me whatever you have — rough bullets, a pasted explanation, a half-formed idea. I’ll help you organise it into a structured note you can review and approve.'),
      make('div', { class: 'suggestions' }, SUGGESTIONS.map(([label, text]) => make('button', { class: 'chip', type: 'button', onclick: () => putInTheTypingBox(text) }, label)))));
  }
  showInside(box, ...items);
  if (pinned || state.streaming) box.scrollTop = box.scrollHeight;
  const btn = findOnPage('#send-btn', state.root);
  if (btn) {
    showInside(btn, makeIcon(state.streaming ? 'stop' : 'send'));
    switchLook(btn, 'stop', Boolean(state.streaming));
    setHoverText(btn, state.streaming ? 'Stop' : 'Send');
  }
}

async function send(text) {
  const d = current();
  if (!d || state.streaming) return;
  d.messages.push({ role: 'user', content: text });
  d.updated = Date.now();
  persist();
  const settings = readSettings();

  if (!settings.aiKey) {
    const { reply, fields } = offlineArchitect(d, text);
    applyFields(d, fields);
    d.messages.push({ role: 'assistant', content: reply, offline: true });
    persist();
    redraw.all();
    return;
  }

  state.streaming = { text: '', controller: new AbortController(), draftId: d.id };
  renderMessages();
  try {
    const { text: full, truncated } = await streamArchitect({
      settings,
      system: buildSystemPrompt(d, draftMarkdown(d)),
      messages: toApiMessages(d.messages),
      signal: state.streaming.controller.signal,
      onText: (delta) => {
        if (!state.streaming) return;
        state.streaming.text += delta;
        if (!state.streamRaf) state.streamRaf = beforeTheNextFrame(streamTick);
      },
    });
    const { note, complete } = splitReply(full);
    if (note && complete && !truncated) applyNote(d, note);
    d.messages.push({ role: 'assistant', content: full, truncated: truncated && note != null });
  } catch (err) {
    const partial = state.streaming?.text.trim();
    if (err.aborted) {
      if (partial) d.messages.push({ role: 'assistant', content: splitReply(partial).chat || '_Stopped before finishing._', error: false });
    } else {
      d.messages.push({ role: 'assistant', content: err.message || 'Something went wrong.', error: true });
    }
  }
  state.streaming = null;
  d.updated = Date.now();
  persist();
  if (state.currentId === d.id) redraw.all();
  else redraw.list();
}

function streamTick() {
  state.streamRaf = 0;
  if (!state.streaming || state.streaming.draftId !== state.currentId) return;
  renderMessages();
  // Show the note taking shape live in the preview.
  const { note } = splitReply(state.streaming.text);
  if (note && state.tab === 'preview') {
    const closed = /^---\n[\s\S]*?\n---/.test(note);
    if (closed || !note.startsWith('---')) {
      const { data, body } = readNoteFile(note);
      renderPreviewInto(findOnPage('#doc-body', state.root), { ...current(), ...pickFields(data), body }, true);
    }
  }
}
