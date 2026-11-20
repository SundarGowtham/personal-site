// Mounts a figure when it is on screen and its layer is visible in the current mode.
// Tears it down when the mode hides it. Asks it to redraw when the theme changes.
import { registry } from '../figures/registry';
import type { FigureInstance } from '../figures/core';

type Slot = { el: HTMLElement; stage: HTMLElement; name: string; onScreen: boolean; inst: FigureInstance | null; loading: boolean };
const slots: Slot[] = [];
const shown = (el: HTMLElement) => el.offsetParent !== null;

async function update(s: Slot) {
  const visible = shown(s.el);
  if (!visible && s.inst) {
    try { s.inst.destroy(); } catch (e) { console.error(e); }
    s.inst = null;
    s.el.classList.remove('mounted');
    return;
  }
  if (visible && s.onScreen && !s.inst && !s.loading) {
    const load = registry[s.name];
    if (!load) { s.stage.textContent = `Figure "${s.name}" is not registered.`; console.error(`Figure "${s.name}" is not registered`); return; }
    s.loading = true;
    try {
      const mod = await load();
      if (shown(s.el)) { s.inst = mod.mount(s.stage); s.el.classList.add('mounted'); }
    } catch (e) { console.error(`Figure "${s.name}" failed to mount`, e); }
    s.loading = false;
  } else if (s.inst) {
    if (s.onScreen) s.inst.resume?.(); else s.inst.pause?.();
  }
}

function init() {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const s = slots.find((x) => x.el === e.target);
      if (s) { s.onScreen = e.isIntersecting; update(s); }
    }
  }, { rootMargin: '300px 0px' });
  document.querySelectorAll<HTMLElement>('figure[data-fig]').forEach((el) => {
    const stage = el.querySelector<HTMLElement>('.fig-stage');
    if (!stage) return;
    const s: Slot = { el, stage, name: el.dataset.fig!, onScreen: false, inst: null, loading: false };
    slots.push(s);
    io.observe(el);
  });
  window.addEventListener('modechange', () => slots.forEach(update));
  window.addEventListener('themechange', () => slots.forEach((s) => { try { s.inst?.redraw(); } catch (e) { console.error(e); } }));
  (window as any).__figs = slots;
}
init();
