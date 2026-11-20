// A small 3D view on a high-DPI canvas: orthographic camera, z up, drag to turn (with a little
// inertia), redraws only when something changes. Shared by the sphere, flows and hodge figures.
import { hiDpiCanvas, onWidth, reducedMotion, clamp } from './core';

export type V3 = [number, number, number];
export interface View3D {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  readonly w: number;
  readonly h: number;
  /** world point -> [screen x, screen y, depth toward the camera] */
  project(p: V3): [number, number, number];
  /** unit vector from the scene toward the camera, in world coordinates */
  camDir(): V3;
  invalidate(): void;
  destroy(): void;
}

export function view3d(parent: HTMLElement, opts: {
  height: (w: number) => number;
  center: V3;
  radius: number; // world radius that should fit the canvas
  yaw: number;
  pitch: number;
  draw: (v: View3D) => void;
}) {
  const hc = hiDpiCanvas(parent, opts.height(600));
  hc.canvas.classList.add('drag');
  let yaw = opts.yaw, pitch = opts.pitch, vy = 0, vp = 0, scale = 1, raf = 0, dragging = false;
  let lx = 0, ly = 0, lt = 0;

  const v: View3D = {
    canvas: hc.canvas,
    ctx: hc.ctx,
    get w() { return hc.w; },
    get h() { return hc.h; },
    project([x, y, z]) {
      x -= opts.center[0]; y -= opts.center[1]; z -= opts.center[2];
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const xr = cy * x - sy * y;
      const yr = sy * x + cy * y;
      const sx = xr, syy = -yr * sp - z * cp, d = -yr * cp + z * sp;
      return [hc.w / 2 + sx * scale, hc.h / 2 + syy * scale, d];
    },
    camDir() {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      return [-sy * cp, -cy * cp, sp] as V3;
    },
    invalidate() { if (!raf) raf = requestAnimationFrame(frame); },
    destroy() { stopW(); cancelAnimationFrame(raf); hc.canvas.remove(); },
  };

  function frame() {
    raf = 0;
    if (!dragging && (Math.abs(vy) > 1e-4 || Math.abs(vp) > 1e-4)) {
      yaw += vy; pitch = clamp(pitch + vp, -0.15, 1.45);
      vy *= 0.92; vp *= 0.92;
      raf = requestAnimationFrame(frame);
    }
    hc.ctx.clearRect(0, 0, hc.w, hc.h);
    opts.draw(v);
  }

  const stopW = onWidth(parent, (w) => {
    hc.size(w, opts.height(w));
    scale = Math.min(hc.w, hc.h) / (2 * opts.radius);
    v.invalidate();
  });

  hc.canvas.addEventListener('pointerdown', (e) => {
    dragging = true; vy = vp = 0;
    lx = e.clientX; ly = e.clientY; lt = performance.now();
    hc.canvas.setPointerCapture(e.pointerId);
  });
  hc.canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly, now = performance.now();
    const dyaw = -dx * 0.008, dp = e.pointerType === 'mouse' ? dy * 0.008 : 0;
    yaw += dyaw; pitch = clamp(pitch + dp, -0.15, 1.45);
    const dt = Math.max(8, now - lt);
    vy = (dyaw * 16) / dt; vp = (dp * 16) / dt;
    lx = e.clientX; ly = e.clientY; lt = now;
    v.invalidate();
  });
  const end = () => { dragging = false; if (reducedMotion()) vy = vp = 0; v.invalidate(); };
  hc.canvas.addEventListener('pointerup', end);
  hc.canvas.addEventListener('pointercancel', end);
  hc.canvas.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft') yaw += 0.12; else if (k === 'ArrowRight') yaw -= 0.12;
    else if (k === 'ArrowUp') pitch = clamp(pitch + 0.1, -0.15, 1.45); else if (k === 'ArrowDown') pitch = clamp(pitch - 0.1, -0.15, 1.45);
    else return;
    e.preventDefault(); v.invalidate();
  });
  hc.canvas.tabIndex = 0;
  hc.canvas.setAttribute('aria-label', 'Drag or use the arrow keys to turn the view');
  return v;
}

/** Point on the probability simplex -> point on the Fisher sphere (radius 1), morphed by m from flat (0) to sphere (1). */
export function simplexTo3D(p: V3, m: number): V3 {
  return [p[0] + (Math.sqrt(p[0]) - p[0]) * m, p[1] + (Math.sqrt(p[1]) - p[1]) * m, p[2] + (Math.sqrt(p[2]) - p[2]) * m];
}

/** Stroke a polyline of world points, fading the parts that face away from the camera. */
export function strokePath(v: View3D, pts: V3[], color: string, width: number, normalAt?: (p: V3) => V3, back = 0.25) {
  const ctx = v.ctx;
  const cd = v.camDir();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (!normalAt) {
    ctx.beginPath();
    pts.forEach((p, i) => { const [x, y] = v.project(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.stroke();
    return;
  }
  // split into front and back runs
  let run: [number, number][] = [], front = true;
  const flush = () => {
    if (run.length > 1) {
      ctx.globalAlpha = front ? 1 : back;
      ctx.beginPath();
      run.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  };
  for (const p of pts) {
    const n = normalAt(p);
    const f = n[0] * cd[0] + n[1] * cd[1] + n[2] * cd[2] >= -0.02;
    const [x, y] = v.project(p);
    if (run.length && f !== front) { run.push([x, y]); flush(); run = [[x, y]]; front = f; }
    else { if (!run.length) front = f; run.push([x, y]); }
  }
  flush();
  ctx.globalAlpha = 1;
}
