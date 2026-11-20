// The page chrome: reading progress, the top bar's hairline, the contents rail (scroll spy on wide screens, a drawer on narrow ones).
const root = document.documentElement;
const bar = document.querySelector<HTMLElement>('.topbar');
const progress = document.querySelector<HTMLElement>('.progress');

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const max = root.scrollHeight - innerHeight;
    progress?.style.setProperty('--p', String(max > 0 ? Math.min(1, scrollY / max) : 0));
    bar?.classList.toggle('scrolled', scrollY > 8);
    ticking = false;
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();

// contents rail
const toc = document.getElementById('toc');
const tocBtn = document.getElementById('toc-btn');
function setToc(open: boolean) {
  toc?.classList.toggle('open', open);
  tocBtn?.setAttribute('aria-expanded', String(open));
}
tocBtn?.addEventListener('click', () => setToc(!toc?.classList.contains('open')));
toc?.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) setToc(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setToc(false); });

const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.toc a[href^="#"]'));
const targets = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean) as HTMLElement[];
if (targets.length) {
  let current = '';
  const spy = () => {
    const y = 120;
    let id = targets[0].id;
    for (const t of targets) { if (t.getBoundingClientRect().top - y <= 0) id = t.id; else break; }
    if (id !== current) {
      current = id;
      links.forEach((a) => a.classList.toggle('active', a.hash === `#${id}`));
    }
  };
  let raf = 0;
  addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(spy); }, { passive: true });
  addEventListener('modechange', () => requestAnimationFrame(spy));
  spy();
}


// In-page links land exactly. Figures mount and fonts settle as the page fills in, which can move
// a target after the jump; for a moment after each jump, keep the target where it landed.
// Any scroll by the reader ends the correction at once.
let settling = 0;
function settle(id: string) {
  const el = id ? document.getElementById(decodeURIComponent(id)) : null;
  if (!el) return;
  cancelAnimationFrame(settling);
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const until = performance.now() + 1500;
  const stop = () => { cancelAnimationFrame(settling); off(); };
  const off = () => ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => removeEventListener(t, stop));
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => addEventListener(t, stop, { passive: true }));
  const fix = () => {
    const d = el.getBoundingClientRect().top - margin;
    if (Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' as ScrollBehavior });
    if (performance.now() < until) settling = requestAnimationFrame(fix); else off();
  };
  settling = requestAnimationFrame(fix);
}
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
  if (a && a.hash.length > 1) setTimeout(() => settle(a.hash.slice(1)), 0);
});
addEventListener('hashchange', () => settle(location.hash.slice(1)));
if (location.hash.length > 1) settle(location.hash.slice(1));
