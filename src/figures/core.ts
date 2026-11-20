// The figure kit. Every figure module exports mount(stage) -> { redraw, destroy, pause?, resume? }.
// Figures draw at true pixel size (1 SVG unit = 1 CSS pixel), re-lay themselves out on resize,
// read colors from CSS variables at draw time, and animate only with requestAnimationFrame.
export interface FigureInstance {
  redraw(): void;
  destroy(): void;
  pause?(): void;
  resume?(): void;
}
export interface FigureModule { mount(stage: HTMLElement): FigureInstance }

export const cssVar = (name: string, el: Element = document.documentElement) => getComputedStyle(el).getPropertyValue(name).trim();
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export type Palette = Record<'bg' | 'bg2' | 'ink' | 'ink2' | 'dim' | 'faint' | 'line' | 'line2' | 'rl' | 'sft' | 'carb' | 'bare' | 'oth' | 'rp' | 'good' | 'bad' | 'gold' | 'violet' | 'amber', string>;
export function palette(): Palette {
  const s = getComputedStyle(document.documentElement);
  const g = (n: string) => s.getPropertyValue(n).trim();
  return {
    bg: g('--bg'), bg2: g('--bg-2'), ink: g('--ink'), ink2: g('--ink-2'), dim: g('--dim'), faint: g('--faint'), line: g('--line'), line2: g('--line-2'),
    rl: g('--rl'), sft: g('--sft'), carb: g('--carb'), bare: g('--bare'), oth: g('--oth'), rp: g('--rp'), good: g('--good'), bad: g('--bad'),
    gold: g('--gold'), violet: g('--violet'), amber: g('--amber'),
  };
}
export function alpha(color: string, a: number) {
  const m = color.match(/^#([0-9a-f]{6})$/i);
  if (!m) return color;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const NS = 'http://www.w3.org/2000/svg';
export function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  if (parent) parent.appendChild(e);
  return e;
}
export function setAttrs(e: Element, attrs: Record<string, string | number>) { for (const k in attrs) e.setAttribute(k, String(attrs[k])); }
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', parent?: Element, text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
export function svgText(parent: Element, x: number, y: number, s: string, attrs: Record<string, string | number> = {}) {
  const t = svgEl('text', { x, y, ...attrs }, parent);
  t.textContent = s;
  return t;
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const ease = {
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuint: (t: number) => 1 - Math.pow(1 - t, 5),
};

/** Runs onFrame(eased t in 0..1) for `ms`, then onDone. Returns a cancel function. */
export function tween(ms: number, onFrame: (t: number) => void, onDone?: () => void, curve = ease.inOut) {
  if (reducedMotion() || ms <= 0) { onFrame(1); onDone?.(); return () => {}; }
  let raf = 0, start = 0, dead = false;
  const step = (now: number) => {
    if (dead) return;
    if (!start) start = now;
    const t = Math.min(1, (now - start) / ms);
    onFrame(curve(t));
    if (t < 1) raf = requestAnimationFrame(step); else onDone?.();
  };
  raf = requestAnimationFrame(step);
  return () => { dead = true; cancelAnimationFrame(raf); };
}

/** A frame loop that hands each frame the seconds since the last one (capped). */
export function frameLoop(onFrame: (dt: number) => void) {
  let raf = 0, last = 0, on = false;
  const step = (now: number) => {
    if (!on) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    onFrame(dt);
    raf = requestAnimationFrame(step);
  };
  return {
    start() { if (on) return; on = true; last = 0; raf = requestAnimationFrame(step); },
    stop() { on = false; cancelAnimationFrame(raf); },
    get running() { return on; },
  };
}

/** Calls cb on width changes of el (batched to one call per frame). */
export function onWidth(el: Element, cb: (w: number) => void) {
  let w = -1, raf = 0;
  const ro = new ResizeObserver((entries) => {
    const nw = Math.round(entries[0].contentRect.width);
    if (nw === w) return;
    w = nw;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => cb(w));
  });
  ro.observe(el);
  return () => { ro.disconnect(); cancelAnimationFrame(raf); };
}

export function controls(parent: HTMLElement, below = false) { return el('div', below ? 'fig-controls below' : 'fig-controls', parent); }

export function seg(parent: HTMLElement, labels: string[], value: number, onChange: (i: number) => void, aria = 'View') {
  const wrap = el('div', 'seg', parent);
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', aria);
  const bs = labels.map((l, i) => {
    const b = el('button', '', wrap, l) as HTMLButtonElement;
    b.type = 'button';
    b.addEventListener('click', () => { set(i); onChange(i); });
    return b;
  });
  const set = (i: number) => bs.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
  set(value);
  return { set };
}

export function slider(parent: HTMLElement, label: string, min: number, max: number, step: number, value: number, onInput: (v: number) => void, fmt: (v: number) => string = (v) => v.toFixed(2)) {
  const wrap = el('label', 'ctl', parent);
  el('span', 'lab', wrap, label);
  const input = el('input', '', wrap) as HTMLInputElement;
  Object.assign(input, { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) });
  const out = el('output', '', wrap);
  const paint = () => { input.style.setProperty('--fill', `${((+input.value - min) / (max - min)) * 100}%`); out.textContent = fmt(+input.value); };
  input.addEventListener('input', () => { paint(); onInput(+input.value); });
  paint();
  return { input, set(v: number) { input.value = String(v); paint(); }, get value() { return +input.value; } };
}

const PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.8v8.4L10 6z"/></svg>';
const PAUSE = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1.8h2.6v8.4H2.5zM6.9 1.8h2.6v8.4H6.9z"/></svg>';
export function playButton(parent: HTMLElement, onToggle: (playing: boolean) => void, label = 'Play') {
  const b = el('button', 'fig-btn', parent) as HTMLButtonElement;
  b.type = 'button';
  let playing = false;
  const paint = () => { b.innerHTML = (playing ? PAUSE : PLAY) + `<span>${playing ? 'Pause' : label}</span>`; b.setAttribute('aria-pressed', String(playing)); };
  b.addEventListener('click', () => { playing = !playing; paint(); onToggle(playing); });
  paint();
  return { set(p: boolean) { playing = p; paint(); }, get playing() { return playing; } };
}

export function button(parent: HTMLElement, text: string, onClick: () => void) {
  const b = el('button', 'fig-btn', parent, text) as HTMLButtonElement;
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** Unicode subscripts for chemical formulas: Li2CO3 -> Li₂CO₃. */
export const chem = (s: string) => s.replace(/(\d+)/g, (d) => d.split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[+c]).join(''));

/** High-DPI canvas that fills its parent's width. */
export function hiDpiCanvas(parent: HTMLElement, height: number) {
  const c = el('canvas', 'fig-canvas', parent) as HTMLCanvasElement;
  const ctx = c.getContext('2d')!;
  let w = 0, h = height;
  const size = (width: number, hh = h) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = width; h = hh;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    c.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  return { canvas: c, ctx, size, get w() { return w; }, get h() { return h; } };
}
