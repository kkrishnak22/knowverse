// Design mockup: adds the film's pieces to the real note pages shown in the frame (see
// film-on-note-pages.html). Category (Scripting): a poster card under the title. Topic: a "watch this
// topic" chip. Subtopic: a "watch this part" chip. Clicking the card or chip grows it into a theatre
// under the site's top bar; Esc or ✕ shrinks it back. Mockup only: plain browser code.
(function placeTheFilmOnTheNotePages() {
  const FILM = '/docs/mockups/v3/';
  const CATEGORY = 'servicenow/scripting/scripting';
  const TOPIC = 'servicenow/scripting/before-you-script';
  const SUBTOPIC = 'servicenow/scripting/avoid-scripting-with-the-condition-builder';
  const site = document.getElementById('site');
  let openWhenReady = false;

  const LOOK = `
    .kvf-card { position:relative; max-width:720px; margin:22px 0 6px; border-radius:16px; overflow:hidden; aspect-ratio:16/9; background:#05060d;
      box-shadow:0 24px 60px -12px rgba(0,0,0,.7), 0 0 0 1px rgba(255,255,255,.13); }
    .kvf-card iframe { position:absolute; inset:0; width:100%; height:100%; border:0; pointer-events:none; }
    .kvf-cover { position:absolute; inset:0; display:flex; align-items:flex-end; gap:16px; padding:22px; border:0; cursor:pointer; text-align:left; color:#e7eaf3;
      background:linear-gradient(180deg, rgba(5,6,13,0) 35%, rgba(5,6,13,.92)); font:inherit; transition:background-color .15s; }
    .kvf-play { flex:none; width:64px; height:64px; border-radius:50%; background:#5eead4; color:#07090f; display:grid; place-items:center; font-size:24px;
      box-shadow:0 0 0 8px rgba(94,234,212,.22); transition:transform .15s var(--ease, ease); }
    .kvf-cover:hover .kvf-play, .kvf-cover:focus-visible .kvf-play { transform:scale(1.08); }
    .kvf-words b { display:block; font-size:20px; font-weight:750; }
    .kvf-words small { color:#a4acc4; font-size:13px; }
    .kvf-lang { position:absolute; top:14px; right:14px; padding:4px 10px; border-radius:999px; background:rgba(5,6,13,.75); color:#e7eaf3; font:600 12px var(--sans, Inter); box-shadow:0 0 0 1px rgba(255,255,255,.13); }
    .kvf-chip { display:inline-flex; align-items:center; gap:10px; margin:16px 0 4px; padding:8px 16px 8px 8px; border-radius:999px; cursor:pointer;
      border:1px solid rgba(94,234,212,.35); background:rgba(94,234,212,.08); color:#e7eaf3; font:600 14px var(--sans, Inter); transition:background-color .15s, border-color .15s; }
    .kvf-chip:hover { background:rgba(94,234,212,.16); border-color:#5eead4; }
    .kvf-chip i { width:30px; height:30px; border-radius:50%; background:#5eead4; color:#07090f; display:grid; place-items:center; font-style:normal; font-size:12px; }
    .kvf-chip small { color:#a4acc4; font-weight:500; }
    .kvf-theatre { position:fixed; z-index:500; display:grid; grid-template-rows:44px 1fr; background:#05060d; border-radius:16px; overflow:hidden;
      box-shadow:0 30px 80px -10px rgba(0,0,0,.85), 0 0 0 1px rgba(255,255,255,.13); transform-origin:0 0; transition:transform .42s cubic-bezier(.22,1,.36,1), border-radius .42s; }
    .kvf-theatre header { display:flex; align-items:center; gap:12px; padding:0 8px 0 16px; border-bottom:1px solid rgba(255,255,255,.07); color:#a4acc4; font:600 13px var(--sans, Inter); }
    .kvf-theatre header b { color:#e7eaf3; }
    .kvf-theatre header button { margin-left:auto; width:32px; height:32px; border-radius:8px; border:0; background:transparent; color:#e7eaf3; font-size:18px; cursor:pointer; }
    .kvf-theatre header button:hover { background:rgba(255,255,255,.08); }
    .kvf-theatre iframe { width:100%; height:100%; border:0; opacity:0; transition:opacity .25s .3s; }
    .kvf-theatre.open iframe { opacity:1; }`;

  const telugu = doc => doc.documentElement.lang === 'te-Latn';
  const words = (doc, en, te) => (telugu(doc) ? te : en);

  function dressThePage() {
    const doc = site.contentDocument, at = site.contentWindow.location.hash.replace('#/note/', '');
    if (!doc || !doc.getElementById('doc-article')) return;
    if (!doc.getElementById('kvf-look')) { const style = doc.createElement('style'); style.id = 'kvf-look'; style.textContent = LOOK; doc.head.append(style); }
    const head = doc.querySelector('#doc-article .article-head');
    if (at === CATEGORY && head && !doc.querySelector('.kvf-card')) head.after(posterCard(doc));
    if (at === TOPIC && head && !doc.querySelector('.kvf-chip')) head.after(partChip(doc, 1));
    if (at === SUBTOPIC && head && !doc.querySelector('.kvf-chip')) head.after(partChip(doc, 13));
    if (openWhenReady && doc.querySelector('.kvf-card')) { openWhenReady = false; setTimeout(() => openTheTheatre(doc, doc.querySelector('.kvf-card'), 1), 400); }
  }

  function posterCard(doc) {
    const card = doc.createElement('figure');
    card.className = 'kvf-card';
    card.innerHTML = `<iframe tabindex="-1" aria-hidden="true" src="${FILM}?poster&from=2&at=17${telugu(doc) ? '&te' : ''}"></iframe>
      <span class="kvf-lang">${telugu(doc) ? 'Telugish' : 'English'} · CC</span>
      <button class="kvf-cover"><span class="kvf-play">▶</span><span class="kvf-words">
        <b>${words(doc, 'Watch first: Before you script', 'Modata chudandi: Script raase mundu')}</b>
        <small>${words(doc, '4 min · why ServiceNow says no code first · voice and moving pictures', '4 min · ServiceNow enduku no code first antundo · voice, moving pictures')}</small></span></button>`;
    card.querySelector('button').onclick = () => openTheTheatre(doc, card, 1);
    return card;
  }

  function partChip(doc, beat) {
    const chip = doc.createElement('button');
    chip.className = 'kvf-chip';
    chip.innerHTML = beat === 1
      ? `<i>▶</i>${words(doc, 'Watch this topic', 'Ee topic chudandi')} · 4 min <small>${words(doc, 'the film on the Scripting page', 'Scripting page lo unna film')}</small>`
      : `<i>▶</i>${words(doc, 'Watch this part', 'Ee part chudandi')} · 0:30 <small>${words(doc, 'from the “Before you script” film', '“Script raase mundu” film nunchi')}</small>`;
    chip.onclick = () => openTheTheatre(doc, chip, beat);
    return chip;
  }

  // The theatre covers everything under the site's top bar: the same player as the mockup (sentences left, film right).
  function openTheTheatre(doc, from, beat) {
    if (doc.querySelector('.kvf-theatre')) return;
    const pane = doc.getElementById('doc-scroll').getBoundingClientRect(), view = doc.documentElement;
    const box = { left: 12, top: pane.top + 12, width: view.clientWidth - 24, height: view.clientHeight - pane.top - 24 };
    const theatre = doc.createElement('div');
    theatre.className = 'kvf-theatre';
    Object.assign(theatre.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' });
    theatre.innerHTML = `<header><b>Before you script</b> · ${beat > 1 ? words(doc, 'from part 13, The Condition Builder', 'part 13 nunchi, Condition Builder') : words(doc, 'played', 'play')} <button title="Close (Esc)">✕</button></header>
      <iframe allow="autoplay" src="${FILM}?embed&play&from=${beat}${telugu(doc) ? '&te' : ''}"></iframe>`;
    const start = from.getBoundingClientRect();
    theatre.style.transform = `translate(${start.left - box.left}px, ${start.top - box.top}px) scale(${start.width / box.width}, ${start.height / box.height})`;
    doc.body.append(theatre);
    theatre.getBoundingClientRect();
    theatre.style.transform = 'none';
    theatre.classList.add('open');
    const close = () => {
      const now = from.getBoundingClientRect();
      theatre.classList.remove('open');
      theatre.querySelector('iframe').remove();
      theatre.style.transform = `translate(${now.left - box.left}px, ${now.top - box.top}px) scale(${now.width / box.width}, ${now.height / box.height})`;
      setTimeout(() => theatre.remove(), 430);
      doc.removeEventListener('keydown', onKey);
    };
    const onKey = e => { if (e.key === 'Escape') close(); };
    theatre.querySelector('header button').onclick = close;
    doc.addEventListener('keydown', onKey);
  }

  // The site draws its pages itself (and again on a language switch), so keep dressing them.
  site.addEventListener('load', () => {
    new site.contentWindow.MutationObserver(dressThePage).observe(site.contentDocument.body, { childList: true, subtree: true });
    dressThePage();
  });

  document.querySelectorAll('[data-go]').forEach(button => button.onclick = () => {
    document.querySelectorAll('[data-go]').forEach(b => b.classList.toggle('on', b === button));
    site.contentDocument.querySelector('.kvf-theatre header button')?.click();
    openWhenReady = !!button.dataset.open;
    site.contentWindow.location.hash = '#/note/' + button.dataset.go;
    setTimeout(dressThePage, 300);
  });
})();
