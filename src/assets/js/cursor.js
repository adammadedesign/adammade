// Custom cursor: a dot and ring that follow the mouse. The mode comes from the
// data-cursor attribute of the hovered element (button, view, shuffle, drag, plus, prev, next, lens).
import { pointer, onFrame, finePointer } from './core.js';

const el = document.querySelector('.cur');
let cx = 0, cy = 0, vx = 0, lock = null;

export const cursor = {
  // While dragging a carousel the mode is held at "drag".
  lock(mode) { lock = mode; if (el) el.setAttribute('data-mode', mode); },
  unlock() { lock = null; cursor.refresh(); },
  flip(on) { if (!el) return; if (on) el.setAttribute('data-flip', ''); else el.removeAttribute('data-flip'); },
  refresh() {
    if (!el || lock) return;
    const t = document.elementFromPoint(pointer.tx, pointer.ty);
    const c = t && t.closest ? t.closest('[data-cursor]') : null;
    el.setAttribute('data-mode', c ? c.getAttribute('data-cursor') : 'default');
  },
};

if (el && finePointer) {
  document.documentElement.classList.add('cursor-on');
  document.body.classList.add('cursor-on');
  // Near an embed (the Typeform) the custom cursor hides and the normal one shows.
  // An iframe sends no mouse moves to the page, so the switch happens in a band
  // around it, before the pointer crosses in, instead of leaving the cursor stuck at the edge.
  const zones = [...document.querySelectorAll('[data-cursor-hide]')];
  const near = (x, y) => zones.some((z) => { const r = z.getBoundingClientRect(); return x > r.left - 40 && x < r.right + 40 && y > r.top - 40 && y < r.bottom + 40; });
  let native = false;
  const check = () => {
    if (!pointer.pm) return;
    const n = zones.length > 0 && near(pointer.tx, pointer.ty);
    if (n !== native) { native = n; document.documentElement.classList.toggle('cursor-native', n); }
    if (n) { el.setAttribute('data-hidden', 'true'); return; }
    if (el.hasAttribute('data-hidden')) { cx = pointer.tx; cy = pointer.ty; el.removeAttribute('data-hidden'); }
  };
  addEventListener('mousemove', check, { passive: true });
  if (zones.length) addEventListener('scroll', check, { passive: true });
  document.addEventListener('mouseleave', () => el.setAttribute('data-hidden', 'true'));
  document.addEventListener('mouseover', (e) => {
    if (lock) return;
    const t = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
    const m = t ? t.getAttribute('data-cursor') : 'default';
    if (el.getAttribute('data-mode') !== m) el.setAttribute('data-mode', m);
  });
  onFrame(() => {
    const dx = pointer.tx - cx; vx = vx * 0.85 + dx * 0.15;
    const d = vx < -1.5 ? 'left' : vx > 1.5 ? 'right' : null;
    if (d && el.getAttribute('data-dir') !== d) el.setAttribute('data-dir', d);
    cx += (pointer.tx - cx) * 0.42; cy += (pointer.ty - cy) * 0.42;
    el.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
  });
} else if (el) {
  el.remove();
}
