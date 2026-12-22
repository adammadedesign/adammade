// Services arc: 5 cards rotated around a point far below. Hover the sides to step,
// click a side card to centre it, click the centre card to flip it, drag with momentum.
// The ring is endless: stepping past the last card comes back round to the first.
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
  // Shortest signed distance around the ring, in (-n/2, n/2], and the card index for a position.
  const wrap = (d) => { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; };
  const idx = (t) => ((Math.round(t) % n) + n) % n;
  const dots = [...arc.querySelectorAll('.arc-dot')];
  let dotOn = -1;
  const goTo = (i) => { T = Math.round(T) + wrap(i - Math.round(T)); };

  const tilt = (e) => {
    const card = e && e.target.closest ? e.target.closest('.arc-card') : null;
    const el = card ? card.querySelector('.arc-tilt') : null;
    if (tiltEl && tiltEl !== el) { tiltEl.style.setProperty('--rx', '0deg'); tiltEl.style.setProperty('--ry', '0deg'); }
    tiltEl = el; if (!el) return;
    if (drag && drag.moved) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); return; }
    const r = card.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', (px * 12).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-py * 9).toFixed(2) + 'deg');
  };
  // The cards only move by dragging (or keys and clicks); hovering just tilts the card.
  arc.addEventListener('mousemove', (e) => { tilt(e); });
  arc.addEventListener('mouseleave', () => { zone = null; wait = false; tilt({ target: arc }); });
  dots.forEach((d, i) => d.addEventListener('click', () => { goTo(i); flipIdx = -1; }));
  arc.addEventListener('pointerdown', (e) => { if (e.button !== 0 || e.target.closest('.arc-dot')) return; drag = { x0: e.clientX, t0: T, lx: e.clientX, lt: performance.now(), v: 0, moved: false, id: e.pointerId }; });
  arc.addEventListener('pointermove', (e) => {
    const d = drag; if (!d) return; const dx = e.clientX - d.x0;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; cursor.lock('drag'); arc.classList.add('dragging'); try { arc.setPointerCapture(d.id); } catch (err) {} }
    if (!d.moved) return;
    const now = performance.now(), dt = Math.max(1, now - d.lt); d.v = d.v * 0.6 + ((e.clientX - d.lx) / dt) * 0.4; d.lx = e.clientX; d.lt = now;
    T = d.t0 - dx / 340;
  });
  const up = () => {
    const d = drag; drag = null; if (!d) return;
    arc.classList.remove('dragging'); try { arc.releasePointerCapture(d.id); } catch (err) {}
    if (!d.moved) return;
    cursor.unlock();
    T = Math.round(T - d.v * 0.45);
    wait = true; zone = 'band'; justDragged = true; setTimeout(() => { justDragged = false; }, 0);
  };
  arc.addEventListener('pointerup', up); arc.addEventListener('pointercancel', up);
  arc.addEventListener('dragstart', (e) => e.preventDefault());
  const activate = (i) => { if (idx(T) !== i || T !== Math.round(T)) { goTo(i); wait = true; flipIdx = -1; } else flipIdx = flipIdx === i ? -1 : i; };
  cards.forEach((el, i) => {
    el.addEventListener('click', (e) => { e.preventDefault(); if (justDragged) return; activate(i); });
    el.addEventListener('keydown', (e) => {
      if (e.key === ' ') { e.preventDefault(); activate(i); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); T = Math.round(T) + (e.key === 'ArrowLeft' ? -1 : 1); flipIdx = -1; cards[idx(T)].focus({ preventScroll: true }); }
    });
    el.addEventListener('focus', () => { if (idx(T) !== i) { goTo(i); flipIdx = -1; } });
  });
  onFrame((now, dt) => {
    const ka = reduce ? 1 : 1 - Math.exp(-dt * (drag && drag.moved ? 16 : 5));
    const prevA = A; A += (T - A) * ka; if (Math.abs(T - A) < 0.0005) A = T;
    if (Math.abs(A - prevA) > 0.00005 || !painted) {
      painted = true;
      cards.forEach((el, i) => {
        const d = wrap(i - A), ad = Math.min(Math.abs(d), 3); const sc = 1 - ad * 0.06;
        el.style.transform = 'rotate(' + (d * 12).toFixed(3) + 'deg) translateY(' + (-(1 - sc) * 2120).toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
        el.style.zIndex = String(100 - Math.round(ad * 10));
        const cm = Math.abs(d) < 0.5 ? 'plus' : 'default';
        if (el.getAttribute('data-cursor') !== cm) el.setAttribute('data-cursor', cm);
        el.classList.toggle('on', Math.abs(d) < 0.5);
        el.style.filter = 'brightness(calc(1 - ' + (ad * 0.2).toFixed(3) + ' * var(--arc-dim, 1)))';
        // The card at the back of the ring fades out while it swaps sides.
        el.style.opacity = Math.min(1, Math.max(0, (n / 2 - Math.abs(d)) * 2)).toFixed(3);
        el.style.pointerEvents = Math.abs(d) > n / 2 - 0.3 ? 'none' : '';
      });
    }
    // The line under the front card lights up.
    const front = idx(A);
    if (front !== dotOn) { dotOn = front; dots.forEach((d, i) => { d.classList.toggle('on', i === front); d.setAttribute('aria-current', i === front ? 'true' : 'false'); }); }
    if (flipIdx >= 0 && (idx(T) !== flipIdx || (drag && drag.moved))) flipIdx = -1;
    if (flipIdx !== flipShown) {
      flipShown = flipIdx;
      cards.forEach((el, i) => { el.classList.toggle('flip', i === flipIdx); el.setAttribute('aria-expanded', String(i === flipIdx)); });
      cursor.flip(flipIdx >= 0);
    }
  });
}
