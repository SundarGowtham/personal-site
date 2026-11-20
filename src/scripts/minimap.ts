// The minimap: a slim line on the left edge with one dot per chapter, placed where the chapter sits
// in the article, so the gaps show how long each one is. A bead rides the line at the reader's exact
// position; dots behind it fill in; the current chapter's dot grows and its sections appear as small
// ticks. Hover the map to read every title; click a dot or a tick to go there. Phones get the same
// map laid flat along the top edge.
const root = document.documentElement;
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type Node = { id: string; el: HTMLElement; n: string; title: string; part: string | null; pos: number; dot: HTMLAnchorElement };

const chapters = Array.from(document.querySelectorAll<HTMLElement>('article .chapter'));
if (chapters.length > 1) init();

function init() {
  const map = document.createElement('nav');
  map.className = 'minimap';
  map.setAttribute('aria-label', 'Where you are in the article');
  map.innerHTML = '<div class="mm-track"><i class="mm-fill"></i></div><div class="mm-ticks"></div><span class="mm-bead" aria-hidden="true"></span>';
  document.body.appendChild(map);
  const ticksBox = map.querySelector<HTMLElement>('.mm-ticks')!;

  const nodes: Node[] = chapters.map((el) => {
    const h = el.querySelector('h1, .chapter-head h2');
    const n = el.querySelector('.chapter-head .n')?.textContent?.trim() || (el.id === 'overview' ? '0' : '');
    const title = (h?.textContent || el.id).replace(n, '').trim();
    const partEl = el.parentElement?.classList.contains('part') && el.parentElement.firstElementChild?.nextElementSibling === el ? el.parentElement : null;
    const part = partEl ? partEl.querySelector('.part-title')?.textContent?.trim() || null : null;
    const dot = document.createElement('a');
    dot.className = 'mm-dot' + (part ? ' mm-part' : '');
    dot.href = `#${el.id}`;
    dot.innerHTML = `<span class="mm-label">${part ? `<em>${part}</em>` : ''}<b>${n}</b> ${title}</span>`;
    dot.setAttribute('aria-label', `${n} ${title}`);
    dot.style.setProperty('--i', String(chapters.indexOf(el)));
    map.appendChild(dot);
    return { id: el.id, el, n, title, part, pos: 0, dot };
  });

  let horizontal = false, len = 0, docTop = 0, docLen = 1, current = -1, beadAt = 0, target = 0, raf = 0;

  // Reading: each dot sits where its chapter starts, so gaps show length, and the current chapter is
  // opened up (a fisheye) so its sections fit. Browsing (pointer on the map): dots spread evenly,
  // with a little air before each part, so every title can be read. Dots spring between the two.
  let raw: number[] = [], browsing = false;
  function measure() {
    horizontal = innerWidth < 900;
    map.classList.toggle('mm-h', horizontal);
    const r = map.getBoundingClientRect();
    len = horizontal ? r.width : r.height;
    docTop = chapters[0].getBoundingClientRect().top + scrollY;
    const last = chapters[chapters.length - 1];
    docLen = Math.max(1, last.getBoundingClientRect().bottom + scrollY - innerHeight * 0.6 - docTop);
    raw = nodes.map((nd) => Math.max(0, Math.min(1, (nd.el.getBoundingClientRect().top + scrollY - docTop) / docLen)));
  }
  function positions(cur: number) {
    const n = nodes.length;
    if (browsing && !horizontal) {
      const partGap = 14;
      const parts = nodes.filter((nd, i) => nd.part && i > 0).length;
      const step = (len - parts * partGap) / (n - 1);
      let y = 0;
      return nodes.map((nd, i) => { if (i > 0) y += step + (nd.part ? partGap : 0); return y; });
    }
    // fisheye: give the current chapter at least `open` px, take the room from the others in proportion
    const seg = raw.map((v, i) => (i + 1 < n ? raw[i + 1] : 1) - v);
    const open = horizontal ? 0 : Math.min(len * 0.28, 150);
    const want = Math.max(seg[cur] * len, open);
    const rest = 1 - seg[cur];
    const scale = rest > 0 ? (len - want) / (rest * len) : 1;
    const minGap = horizontal ? 8 : 10;
    const out: number[] = [];
    let y = 0;
    for (let i = 0; i < n; i++) {
      out.push(y);
      y += i === cur ? want : Math.max(minGap, seg[i] * len * scale);
    }
    const k = out[n - 1] > len - minGap ? (len - minGap) / out[n - 1] : 1;
    return out.map((v) => v * k);
  }
  function apply(cur: number) {
    const ps = positions(Math.max(0, cur));
    nodes.forEach((nd, i) => { nd.pos = ps[i]; nd.dot.style.setProperty('--at', `${ps[i]}px`); });
  }
  function layout() {
    measure();
    current = -1;
    onScroll();
  }
  map.addEventListener('pointerenter', (e) => { if ((e as PointerEvent).pointerType === 'mouse' && !horizontal) { browsing = true; map.classList.add('browsing'); apply(current); } });
  map.addEventListener('pointerleave', () => { if (!browsing) return; browsing = false; map.classList.remove('browsing'); apply(current); onScroll(); });

  // the reader's position along the line: between the current dot and the next, by how far through the chapter
  function readerPos(): { i: number; at: number } {
    const y = scrollY + innerHeight * 0.3;
    let i = 0;
    for (let k = 0; k < chapters.length; k++) if (chapters[k].getBoundingClientRect().top + scrollY <= y) i = k;
    const a = chapters[i].getBoundingClientRect().top + scrollY;
    const b = i + 1 < chapters.length ? chapters[i + 1].getBoundingClientRect().top + scrollY : a + chapters[i].offsetHeight;
    const f = Math.max(0, Math.min(1, (y - a) / Math.max(1, b - a)));
    const end = i + 1 < nodes.length ? nodes[i + 1].pos : len;
    return { i, at: nodes[i].pos + (end - nodes[i].pos) * f };
  }

  function setCurrent(i: number) {
    if (i === current) return;
    current = i;
    apply(i);
    nodes.forEach((nd, k) => {
      nd.dot.classList.toggle('past', k < i);
      nd.dot.classList.toggle('now', k === i);
      if (k === i) nd.dot.setAttribute('aria-current', 'location'); else nd.dot.removeAttribute('aria-current');
    });
    // the current chapter's sections, as ticks between its dot and the next
    ticksBox.replaceChildren();
    const ch = chapters[i];
    const a = ch.getBoundingClientRect().top + scrollY, h = Math.max(1, ch.offsetHeight);
    const end = i + 1 < nodes.length ? nodes[i + 1].pos : len;
    const span = end - nodes[i].pos;
    if (span < 26) return;
    ch.querySelectorAll<HTMLElement>('.prose > h3[id]').forEach((h3, k) => {
      if (!h3.getClientRects().length) return;
      const f = (h3.getBoundingClientRect().top + scrollY - a) / h;
      const t = document.createElement('a');
      t.className = 'mm-tick';
      t.href = `#${h3.id}`;
      t.style.setProperty('--at', `${nodes[i].pos + 6 + f * (span - 12)}px`);
      t.style.setProperty('--d', `${k * 35}ms`);
      t.innerHTML = `<span class="mm-label">${h3.textContent?.trim()}</span>`;
      t.setAttribute('aria-label', h3.textContent?.trim() || '');
      ticksBox.appendChild(t);
    });
  }

  function onScroll() {
    let { i } = readerPos();
    setCurrent(i);
    const r = readerPos();
    i = r.i;
    target = browsing ? nodes[current].pos : r.at;
    if (!raf) raf = requestAnimationFrame(step);
  }
  // the bead eases toward the reader's position, so a jump glides instead of teleporting
  function step() {
    raf = 0;
    beadAt = reduce() ? target : beadAt + (target - beadAt) * 0.22;
    if (Math.abs(target - beadAt) < 0.2) beadAt = target;
    map.style.setProperty('--p', `${beadAt}px`);
    if (beadAt !== target) raf = requestAnimationFrame(step);
  }

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(layout));
  addEventListener('modechange', () => requestAnimationFrame(layout));
  document.fonts?.ready.then(layout);
  new ResizeObserver(() => requestAnimationFrame(layout)).observe(document.querySelector('article') || document.body);
  layout();
  beadAt = target;
  map.style.setProperty('--p', `${beadAt}px`);
  map.classList.add('ready');
}
