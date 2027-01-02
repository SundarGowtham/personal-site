// Links to any piece of the article, like a line link on GitHub.
//  - Every paragraph, list, equation, table, figure and section heading has a stable address.
//    Paragraph addresses come from their own words (a short hash), so they survive edits elsewhere;
//    if a paragraph itself changes, an old link still lands on its section.
//  - Hover a block: a small link mark appears in the margin; click it to copy the link.
//  - A linked block is highlighted when you arrive, the way GitHub highlights a linked line.
//  - The address bar follows you as you read (#chapter-section), so a reload returns to your place,
//    and the last place you read is offered back the next time you open the page.
//  - [ and ] jump to the previous and next chapter.
const KEY = location.pathname.startsWith('/mira/dev') ? 'mira-dev-place' : 'mira-place';
const article = document.querySelector<HTMLElement>('article.article');
if (article) init(article);

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36).slice(0, 5);
}

function toast(msg: string, action?: { label: string; run: () => void }) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.replaceChildren(document.createTextNode(msg));
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'toast-act';
    b.textContent = action.label;
    b.addEventListener('click', () => { t.classList.remove('on'); action.run(); });
    t.appendChild(b);
  }
  t.classList.add('on');
  clearTimeout((toast as any).id);
  (toast as any).id = setTimeout(() => t.classList.remove('on'), action ? 9000 : 2200);
}

function init(article: HTMLElement) {
  const blocks: HTMLElement[] = [];
  const seen = new Set<string>();
  article.querySelectorAll<HTMLElement>('.chapter').forEach((ch) => {
    // Blocks are the direct children of the prose and of each layer, so they read as paragraphs.
    const els = ch.querySelectorAll<HTMLElement>('.prose > p, .prose > ul, .prose > ol, .prose > .katex-display, .prose > table, .prose > figure, .prose > blockquote, .layer > p, .layer > ul, .layer > ol, .layer > .katex-display, .layer > table, .layer > blockquote, .prose > h3[id]');
    els.forEach((el) => {
      if (!el.id) {
        const text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160);
        let id = `${ch.id}~${hash(text || el.tagName)}`;
        while (seen.has(id)) id += 'x';
        el.id = id;
      }
      seen.add(el.id);
      el.classList.add('linkable');
      blocks.push(el);
    });
  });

  // one floating link mark, moved to whichever block the pointer is over
  const mark = document.createElement('button');
  mark.type = 'button';
  mark.className = 'link-mark';
  mark.setAttribute('aria-label', 'Copy a link to this paragraph');
  mark.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.6 9.4a2.6 2.6 0 0 0 3.7 0l2.2-2.2a2.6 2.6 0 0 0-3.7-3.7l-.8.8M9.4 6.6a2.6 2.6 0 0 0-3.7 0L3.5 8.8a2.6 2.6 0 0 0 3.7 3.7l.8-.8"/></svg>';
  // not on the draft: there, hovering and selecting text stay fully native
  const draft = location.pathname.startsWith('/mira/dev');
  if (!draft) document.body.appendChild(mark);
  let over: HTMLElement | null = null;
  const place = () => {
    if (!over) return;
    const r = over.getBoundingClientRect();
    const isHeading = over.tagName === 'H3';
    mark.style.translate = `${r.left - 34 + scrollX}px ${r.top + scrollY + (isHeading ? r.height / 2 - 11 : 4)}px`;
  };
  if (!draft) article.addEventListener('pointerover', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.linkable');
    if (!b || b === over) return;
    over = b; place(); mark.classList.add('on');
  });
  if (!draft) article.addEventListener('pointerleave', () => { mark.classList.remove('on'); over = null; });
  mark.addEventListener('pointerenter', () => mark.classList.add('on'));
  mark.addEventListener('click', async () => {
    if (!over) return;
    const url = `${location.origin}${location.pathname}#${over.id}`;
    history.replaceState(null, '', `#${over.id}`);
    flash(over);
    try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { toast('Link is in the address bar'); }
  });

  // arriving at a link: highlight the block, or fall back to its section if the paragraph has changed
  function flash(el: HTMLElement) {
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 2600);
  }
  function arrive() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return false;
    let el = document.getElementById(id);
    if (!el && id.includes('~')) {
      el = document.getElementById(id.split('~')[0]);
      if (el) { history.replaceState(null, '', `#${el.id}`); toast('That paragraph has changed since the link was made; here is its chapter.'); }
    }
    if (!el) return false;
    // positioning is done by the page chrome (it keeps the target in place while figures load)
    if (el.id !== id) { const target = el; setTimeout(() => dispatchEvent(new HashChangeEvent('hashchange')), 0); return !!target; }
    if (el.classList.contains('linkable')) flash(el);
    return true;
  }
  addEventListener('hashchange', arrive);
  const linked = arrive();

  // the address bar and the saved place follow the reader
  const sections = Array.from(article.querySelectorAll<HTMLElement>('.chapter, .prose > h3[id]'));
  let last = '', tid = 0;
  function track() {
    clearTimeout(tid);
    tid = window.setTimeout(() => {
      const y = innerHeight * 0.25;
      let cur: HTMLElement | null = null;
      for (const s of sections) { if (!s.getClientRects().length) continue; if (s.getBoundingClientRect().top <= y) cur = s; else break; }
      // the block at the top of the screen, for an exact resume
      let at: HTMLElement | null = null;
      for (const b of blocks) { const r = b.getBoundingClientRect(); if (r.height && r.top >= 60) { at = b; break; } }
      const id = cur && scrollY > 200 ? cur.id : '';
      if (id !== last) {
        last = id;
        const keep = location.hash.slice(1);
        // do not overwrite a paragraph link the reader is still looking at
        const kept = keep && keep.includes('~') && document.getElementById(keep)?.getBoundingClientRect().bottom! > 0;
        if (!kept) history.replaceState(null, '', id ? `#${id}` : location.pathname);
      }
      try {
        if (at && scrollY > 400) {
          const title = at.closest('.chapter')?.querySelector('.chapter-head h2, h1')?.textContent?.trim() || '';
          localStorage.setItem(KEY, JSON.stringify({ id: at.id, title, t: Date.now() }));
        }
      } catch {}
    }, 160);
  }
  addEventListener('scroll', track, { passive: true });

  // coming back: offer the saved place instead of jumping there unasked
  if (!linked && scrollY < 50) {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      const el = saved && document.getElementById(saved.id);
      if (el && Date.now() - saved.t < 1000 * 60 * 60 * 24 * 60) {
        setTimeout(() => toast(`Pick up where you left off: ${saved.title.replace(/^[\dA.]+\s*/, '')}`, { label: 'Resume', run: () => { location.hash = el.id; } }), 900);
      }
    } catch {}
  }

  // [ and ] move between chapters
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key !== '[' && e.key !== ']') return;
    const chs = Array.from(article.querySelectorAll<HTMLElement>('.chapter'));
    const y = 100;
    let i = 0;
    chs.forEach((c, k) => { if (c.getBoundingClientRect().top <= y) i = k; });
    const next = chs[Math.max(0, Math.min(chs.length - 1, i + (e.key === ']' ? 1 : -1)))];
    if (e.key === '[' && chs[i].getBoundingClientRect().top < y - 20) { chs[i].scrollIntoView({ block: 'start' }); }
    else next.scrollIntoView({ block: 'start' });
    e.preventDefault();
  });
}
