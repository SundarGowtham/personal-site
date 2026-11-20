// Reading modes, theme, keyboard shortcuts, and links to layers a mode hides.
const MODES = ['paper', 'balanced', 'learner'] as const;
type Mode = (typeof MODES)[number];
const root = document.documentElement;
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const shown = (el: Element) => (el as HTMLElement).offsetParent !== null;
const barH = () => (document.querySelector('.topbar') as HTMLElement | null)?.offsetHeight ?? 0;

function toast(msg: string) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  window.clearTimeout((toast as any)._id);
  (toast as any)._id = window.setTimeout(() => t.classList.remove('on'), 4200);
}

function paintButtons() {
  const m = root.dataset.mode;
  document.querySelectorAll<HTMLButtonElement>('[data-mode-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modeBtn === m)));
  const dark = root.dataset.theme === 'dark';
  const tb = document.getElementById('theme-btn');
  const tl = document.getElementById('theme-label');
  if (tb) { tb.setAttribute('aria-pressed', String(dark)); tb.setAttribute('aria-label', dark ? 'Dark theme on; switch to light' : 'Light theme on; switch to dark'); }
  if (tl) tl.textContent = dark ? 'Light' : 'Dark';
}

// The element the reader is looking at that survives the switch: it must be visible in both modes.
function pickAnchor(from: Mode, to: Mode): HTMLElement | null {
  const top = barH() + 6;
  const els = document.querySelectorAll<HTMLElement>(`main h1, main h2, main h3, main .layer.m-${from}.m-${to}, main .prose > p, main .prose > ul, main .prose > table`);
  for (const el of els) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom > top) return el;
  }
  return null;
}

// A heading whose section has nothing visible in the current reading mode is hidden too,
// so no mode ever shows a heading with no text under it. Layers on their way out count as gone.
export function tidyHeadings() {
  const hs = document.querySelectorAll<HTMLElement>('.prose > h3, .prose > h4');
  hs.forEach((h) => h.classList.remove('empty-in-mode'));
  hs.forEach((h) => {
    let n = h.nextElementSibling as HTMLElement | null, any = false;
    while (n && !/^H[1-4]$/.test(n.tagName)) {
      if (!n.classList.contains('leaving') && n.getClientRects().length) { any = true; break; }
      n = n.nextElementSibling as HTMLElement | null;
    }
    if (!any) h.classList.add('empty-in-mode');
  });
}

export function setMode(to: Mode, animate = true) {
  const from = root.dataset.mode as Mode;
  if (from === to) return;
  const layers = Array.from(document.querySelectorAll<HTMLElement>('main .layer'));
  const was = new Map(layers.map((l) => [l, shown(l)]));
  const anchor = pickAnchor(from, to);
  const before = anchor ? anchor.getBoundingClientRect().top : 0;
  const anchorY = anchor ? before : 0;
  const vh = window.innerHeight;
  const anim = animate && !reduce();

  document.querySelectorAll('.layer.revealed').forEach((l) => l.classList.remove('revealed'));
  // Layers that are about to disappear below the reader's place get a short collapse.
  const leaving: HTMLElement[] = [];
  if (anim) {
    for (const l of layers) {
      if (!was.get(l) || l.classList.contains(`m-${to}`)) continue;
      const r = l.getBoundingClientRect();
      if (r.top > anchorY && r.top < vh * 1.2) leaving.push(l);
    }
    leaving.forEach((l) => l.classList.add('leaving'));
  }

  root.dataset.mode = to;
  try { localStorage.setItem('mira-mode', to); } catch (e) {}
  paintButtons();
  tidyHeadings();

  if (anchor) {
    const after = anchor.getBoundingClientRect().top;
    if (Math.abs(after - before) > 0.5) window.scrollBy({ top: after - before, behavior: 'instant' as ScrollBehavior });
  }

  if (anim) {
    for (const l of leaving) {
      const h = l.offsetHeight;
      l.style.overflow = 'hidden';
      const a = l.animate([{ maxHeight: h + 'px', opacity: 1 }, { maxHeight: '0px', opacity: 0, marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' }], { duration: 260, easing: 'ease-in' });
      a.onfinish = a.oncancel = () => { l.classList.remove('leaving'); l.style.overflow = ''; };
    }
    for (const l of layers) {
      if (was.get(l) || !shown(l)) continue;
      const r = l.getBoundingClientRect();
      if (r.top < anchorY - 4 || r.top > vh * 1.5) continue; // above the reader (already compensated) or far below
      const h = l.offsetHeight;
      l.style.overflow = 'hidden';
      const a = l.animate([{ maxHeight: '0px', opacity: 0 }, { maxHeight: h + 'px', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' });
      a.onfinish = a.oncancel = () => { l.style.overflow = ''; };
    }
  }
  window.dispatchEvent(new CustomEvent('modechange', { detail: { mode: to } }));
}

let themeTransition: any = null;
export function setTheme(t: 'light' | 'dark', store = true) {
  if (root.dataset.theme === t) return;
  if (store) { try { localStorage.setItem('mira-theme', t); } catch (e) {} }
  const apply = () => {
    root.dataset.theme = t;
    paintButtons();
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: t } }));
  };
  // A soft cross-fade where the browser supports view transitions; a direct switch otherwise,
  // or when a cross-fade is already running (fast repeated presses).
  const vt = (document as any).startViewTransition;
  if (!store || !vt || reduce() || themeTransition) { apply(); return; }
  themeTransition = vt.call(document, apply);
  const done = () => { themeTransition = null; };
  themeTransition.ready.catch(() => {});
  themeTransition.updateCallbackDone.catch(() => {});
  themeTransition.finished.then(done, done);
}

// A link to a layer the current mode hides: show that one layer, say so, leave the mode alone.
function revealHash(scroll: boolean) {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const el = document.getElementById(id);
  if (!el) return;
  const layer = el.closest<HTMLElement>('.layer');
  if (layer && !shown(layer)) {
    layer.classList.add('revealed');
    tidyHeadings();
    const need = MODES.find((m) => layer.classList.contains(`m-${m}`)) || 'learner';
    toast(`“${layer.dataset.label}” belongs to ${need[0].toUpperCase() + need.slice(1)} mode. It is shown here; your reading mode has not changed.`);
    window.dispatchEvent(new CustomEvent('modechange', { detail: { mode: root.dataset.mode } }));
  }
  if (scroll) el.scrollIntoView({ block: 'start' });
}

function init() {
  paintButtons();
  tidyHeadings();
  document.querySelectorAll<HTMLButtonElement>('[data-mode-btn]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.modeBtn as Mode)));
  document.getElementById('theme-btn')?.addEventListener('click', () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light'));
  const dlg = document.getElementById('keys') as HTMLDialogElement | null;
  document.getElementById('keys-btn')?.addEventListener('click', () => dlg?.showModal());

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const hasModes = !!document.querySelector('[data-mode-btn]');
    const k = e.key;
    if (hasModes && (k === 'm' || k === 'M')) setMode(MODES[(MODES.indexOf(root.dataset.mode as Mode) + 1) % 3]);
    else if (hasModes && k === '1') setMode('paper');
    else if (hasModes && k === '2') setMode('balanced');
    else if (hasModes && k === '3') setMode('learner');
    else if (k === 't' || k === 'T') setTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
    else if (k === 'l' || k === 'L') setTheme('light');
    else if (k === 'd' || k === 'D') setTheme('dark');
    else if (k === '?') { if (dlg && !dlg.open) dlg.showModal(); }
    else return;
    e.preventDefault();
  });

  window.addEventListener('hashchange', () => revealHash(true));
  revealHash(true);
}

init();
(window as any).__mira = { setMode, setTheme };
