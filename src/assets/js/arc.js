// Services arc: 5 cards rotated around a point far below. Hover the sides to step,
// click a side card to centre it, click the centre card to flip it, drag with momentum.
// Keyboard: arrow keys step, Enter/Space centres or flips.
import { onFrame, reduce, pointer } from './core.js';
import { cursor } from './cursor.js';

export function initArc() {
  const arc = document.querySelector('.arc');
  if (!arc) return;
  const cards = [...arc.querySelectorAll('.arc-card')];
  const n = cards.length;
  let A = 2, T = 2, painted = false, zone = null, k0 = 2, entry = 0, steps = 0, wait = false;
  let drag = null, justDragged = false, flipIdx = -1, flipShown = -1, tiltEl = null;

  const tilt = (e) => {
    const card = e && e.target.closest ? e.target.closest('.arc-card') : null;
    const el = card ? card.querySelector('.arc-tilt') : null;
    if (tiltEl && tiltEl !== el) { tiltEl.style.setProperty('--rx', '0deg'); tiltEl.style.setProperty('--ry', '0deg'); }
    tiltEl = el; if (!el) return;
    if (drag && drag.moved) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); return; }
    const r = card.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', (px * 12).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-py * 9).toFixed(2) + 'deg');
  };
  arc.addEventListener('mousemove', (e) => {
    tilt(e);
    if (drag) return; const r = arc.getBoundingClientRect();
    const cx = r.left + r.width / 2, half = 215, x = e.clientX;
    if (Math.abs(x - cx) <= half) { zone = 'band'; wait = false; return; }
    if (wait) return;
    const side = x < cx ? 'L' : 'R';
    if (zone !== side) { zone = side; k0 = T; entry = side === 'L' ? cx - half : cx + half; steps = 0; }
    steps = Math.max(steps, 1 + Math.floor(Math.abs(x - entry) / 170));
    T = Math.min(n - 1, Math.max(0, k0 + (side === 'L' ? -steps : steps)));
  });
  arc.addEventListener('mouseleave', () => { zone = null; wait = false; tilt({ target: arc }); });
  arc.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; drag = { x0: e.clientX, t0: T, lx: e.clientX, lt: performance.now(), v: 0, moved: false, id: e.pointerId }; });
  arc.addEventListener('pointermove', (e) => {
    const d = drag; if (!d) return; const dx = e.clientX - d.x0;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; cursor.lock('drag'); arc.classList.add('dragging'); try { arc.setPointerCapture(d.id); } catch (err) {} }
    if (!d.moved) return;
    const now = performance.now(), dt = Math.max(1, now - d.lt); d.v = d.v * 0.6 + ((e.clientX - d.lx) / dt) * 0.4; d.lx = e.clientX; d.lt = now;
    T = Math.min(n - 1 + 0.35, Math.max(-0.35, d.t0 - dx / 340));
  });
  const up = () => {
    const d = drag; drag = null; if (!d) return;
    arc.classList.remove('dragging'); try { arc.releasePointerCapture(d.id); } catch (err) {}
    if (!d.moved) return;
    cursor.unlock();
    T = Math.min(n - 1, Math.max(0, Math.round(T - d.v * 0.45)));
    wait = true; zone = 'band'; justDragged = true; setTimeout(() => { justDragged = false; }, 0);
  };
  arc.addEventListener('pointerup', up); arc.addEventListener('pointercancel', up);
  arc.addEventListener('dragstart', (e) => e.preventDefault());
  const activate = (i) => { if (T !== i) { T = i; wait = true; flipIdx = -1; } else flipIdx = flipIdx === i ? -1 : i; };
  cards.forEach((el, i) => {
    el.addEventListener('click', (e) => { e.preventDefault(); if (justDragged) return; activate(i); });
    el.addEventListener('keydown', (e) => {
      if (e.key === ' ') { e.preventDefault(); activate(i); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const j = Math.min(n - 1, Math.max(0, Math.round(T) + (e.key === 'ArrowLeft' ? -1 : 1))); T = j; flipIdx = -1; cards[j].focus({ preventScroll: true }); }
    });
    el.addEventListener('focus', () => { if (Math.round(T) !== i) { T = i; flipIdx = -1; } });
  });
  onFrame((now, dt) => {
    const ka = reduce ? 1 : 1 - Math.exp(-dt * (drag && drag.moved ? 16 : 5));
    const prevA = A; A += (T - A) * ka; if (Math.abs(T - A) < 0.0005) A = T;
    if (Math.abs(A - prevA) > 0.00005 || !painted) {
      painted = true;
      cards.forEach((el, i) => {
        const d = i - A, ad = Math.min(Math.abs(d), 3); const sc = 1 - ad * 0.06;
        el.style.transform = 'rotate(' + (d * 12).toFixed(3) + 'deg) translateY(' + (-(1 - sc) * 2120).toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
        el.style.zIndex = String(100 - Math.round(ad * 10));
        const cm = Math.abs(d) < 0.5 ? 'plus' : 'default';
        if (el.getAttribute('data-cursor') !== cm) el.setAttribute('data-cursor', cm);
        el.classList.toggle('on', Math.abs(d) < 0.5);
        el.style.filter = 'brightness(' + (1 - ad * 0.2).toFixed(3) + ')';
      });
    }
    if (flipIdx >= 0 && (Math.round(T) !== flipIdx || (drag && drag.moved))) flipIdx = -1;
    if (flipIdx !== flipShown) {
      flipShown = flipIdx;
      cards.forEach((el, i) => { el.classList.toggle('flip', i === flipIdx); el.setAttribute('aria-expanded', String(i === flipIdx)); });
      cursor.flip(flipIdx >= 0);
    }
  });
}
