// Shared state and helpers: one rAF loop, pointer position, reduced motion, smooth scroll.
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;

// pointer: tx/ty = latest client position, pm = pointer is over the page
export const pointer = { tx: 0, ty: 0, pm: false, lastMove: 0 };
addEventListener('mousemove', (e) => { pointer.pm = true; pointer.lastMove = performance.now(); pointer.tx = e.clientX; pointer.ty = e.clientY; }, { passive: true });
document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) pointer.pm = false; });
addEventListener('blur', () => { pointer.pm = false; });
document.addEventListener('visibilitychange', () => { pointer.pm = false; });

const frames = new Set();
let last = 0;
function loop(now) {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
  frames.forEach((fn) => fn(now, dt));
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
export const onFrame = (fn) => { frames.add(fn); return () => frames.delete(fn); };

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (e0, e1, x) => { const k = clamp((x - e0) / (e1 - e0), 0, 1); return k * k * (3 - 2 * k); };
export const linear = (e0, e1, x) => clamp((x - e0) / (e1 - e0), 0, 1);
export const bezier = (p1x, p1y, p2x, p2y) => (t) => { let lo = 0, hi = 1, u = t; for (let n = 0; n < 20; n++) { u = (lo + hi) / 2; const x = 3 * (1 - u) * (1 - u) * u * p1x + 3 * (1 - u) * u * u * p2x + u * u * u; if (x < t) lo = u; else hi = u; } return 3 * (1 - u) * (1 - u) * u * p1y + 3 * (1 - u) * u * u * p2y + u * u * u; };

let scrollRaf = 0;
// Eased window scroll that any wheel or touch cancels.
export function scrollToY(to, { dur, ease, done } = {}) {
  cancelAnimationFrame(scrollRaf);
  const from = scrollY;
  if (reduce) { scrollTo(0, to); if (done) done(); return; }
  const d = dur ?? Math.min(1400, Math.max(700, Math.abs(to - from) * 0.9));
  const e = ease || ((x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2));
  const t0 = performance.now();
  const stop = () => { cancelAnimationFrame(scrollRaf); removeEventListener('wheel', stop); removeEventListener('touchstart', stop); };
  addEventListener('wheel', stop, { passive: true }); addEventListener('touchstart', stop, { passive: true });
  const step = (now) => { const k = Math.min(1, (now - t0) / d); scrollTo(0, from + (to - from) * e(k)); if (k < 1) scrollRaf = requestAnimationFrame(step); else { stop(); if (done) done(); } };
  scrollRaf = requestAnimationFrame(step);
  return stop;
}
