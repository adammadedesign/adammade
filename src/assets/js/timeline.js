// Experience timeline: the row follows the pointer on desktop (spring scrub),
// drags with momentum, snaps one card at a time on phones, and cards flip to show details.
import { pointer, onFrame, reduce } from './core.js';
import { cursor } from './cursor.js';

export function initTimeline() {
  const vp = document.querySelector('.tl-vp');
  if (!vp) return;
  const row = vp.querySelector('.tl-row');
  const items = [...vp.querySelectorAll('.tl-item')];
  const cards = items.map((it) => it.querySelector('.tl-card'));
  let tlX = 0, tlT = 0, tlV = 0, drag = null, just = false, wait = false, relX = 0, inside = false, act = null, tiltEl = null, flipped = -1;

  const max = () => Math.max(0, row.scrollWidth - vp.clientWidth);
  const step = () => (items[0] ? items[0].getBoundingClientRect().width + 20 : 420);
  const phone = () => vp.clientWidth <= 600;
  const centerK = () => Math.round(tlT / step());
  const resetTilt = () => { if (tiltEl) { tiltEl.style.setProperty('--rx', '0deg'); tiltEl.style.setProperty('--ry', '0deg'); } tiltEl = null; };

  const setFlip = (i) => {
    flipped = i;
    cards.forEach((c, k) => { c.classList.toggle('flip', k === i); c.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    cursor.flip(i >= 0 && inside);
  };

  const pickAct = () => {
    let best = null;
    if (phone()) best = items[Math.max(0, Math.min(items.length - 1, centerK()))] || null;
    else if (inside) {
      const vb = vp.getBoundingClientRect();
      if (pointer.ty >= vb.top && pointer.ty <= vb.bottom) {
        for (const it of items) { const r = it.getBoundingClientRect(); if (pointer.tx >= r.left - 10 && pointer.tx < r.right + 10) { best = it; break; } }
      }
    }
    if (best !== act) {
      if (act) { act.classList.remove('act'); act.querySelector('.tl-card').classList.remove('act'); }
      resetTilt(); act = best;
    }
    const fl = best ? (best.offsetLeft + 7) + 'px' : '';
    const fc = best ? best.style.getPropertyValue('--k').trim() : '';
    if (row.style.getPropertyValue('--fl') !== fl) { if (fl) row.style.setProperty('--fl', fl); else row.style.removeProperty('--fl'); }
    if (row.style.getPropertyValue('--fc') !== fc) {
      if (fc) { row.style.setProperty('--fc', fc); row.style.setProperty('--dc', fc); } else { row.style.removeProperty('--fc'); row.style.removeProperty('--dc'); }
    }
    if (best) { best.classList.add('act'); best.querySelector('.tl-card').classList.add('act'); }
    return best;
  };

  const scrub = (e) => {
    if (drag || phone()) return;
    if (wait) { if (Math.abs(e.clientX - relX) > 140) wait = false; else return; }
    const b = vp.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (e.clientX - b.left - b.width * 0.12) / (b.width * 0.76)));
    tlT = p * max();
  };

  vp.addEventListener('mousemove', (e) => {
    inside = true; scrub(e);
    const a = pickAct(); const card = a ? a.querySelector('.tl-card') : null; const el = card ? card.querySelector('.tl-tilt') : null;
    if (tiltEl && tiltEl !== el) resetTilt();
    cursor.flip(!!(card && card.classList.contains('flip')));
    if (!el || reduce) return;
    if (!vp.classList.contains('still') || (drag && drag.moved)) { tiltEl = el; resetTilt(); return; }
    tiltEl = el; const r = card.getBoundingClientRect();
    const px = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5)), py = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
    el.style.setProperty('--ry', (px * 12).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-py * 9).toFixed(2) + 'deg');
  });
  vp.addEventListener('mouseleave', () => { inside = false; pickAct(); wait = false; resetTilt(); cursor.flip(false); });
  vp.addEventListener('dragstart', (e) => e.preventDefault());

  vp.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x0: e.clientX, t0: tlT, lx: e.clientX, lt: performance.now(), v: 0, moved: false, id: e.pointerId };
  });
  vp.addEventListener('pointermove', (e) => {
    const d = drag; if (!d) return; const dx = e.clientX - d.x0;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; resetTilt(); cursor.lock('drag'); vp.classList.add('dragging'); try { vp.setPointerCapture(d.id); } catch (err) { /* ignore */ } }
    if (!d.moved) return;
    const now = performance.now(), dt = Math.max(1, now - d.lt);
    d.v = d.v * 0.6 + ((e.clientX - d.lx) / dt) * 0.4; d.lx = e.clientX; d.lt = now;
    const m = max(); let x = d.t0 - dx; if (x < 0) x *= 0.35; if (x > m) x = m + (x - m) * 0.35; tlT = x;
  });
  const up = () => {
    const d = drag; drag = null; if (!d) return;
    vp.classList.remove('dragging'); try { vp.releasePointerCapture(d.id); } catch (err) { /* ignore */ }
    if (d.moved && phone()) {
      const s = step(), n = items.length, k0 = Math.round(d.t0 / s), dx = d.lx - d.x0; let k = k0;
      if (Math.abs(dx) > s * 0.18 || Math.abs(d.v) > 0.35) k = k0 + ((Math.abs(d.v) > 0.35 ? -d.v : -dx) > 0 ? 1 : -1);
      k = Math.max(0, Math.min(n - 1, k)); if (k !== k0 && flipped !== -1) setFlip(-1);
      tlV = -d.v * 600; tlT = Math.min(max(), k * s);
    } else if (d.moved) {
      tlV = -d.v * 1000; tlT = Math.max(0, Math.min(max(), tlT - d.v * 320)); wait = true; relX = d.lx;
    }
    if (d.moved) { just = true; setTimeout(() => { just = false; }, 60); }
    cursor.unlock();
  };
  vp.addEventListener('pointerup', up);
  vp.addEventListener('pointercancel', up);

  const toggle = (i) => {
    if (just || (drag && drag.moved)) return;
    if (phone() && centerK() !== i) { tlT = Math.min(max(), i * step()); if (flipped !== -1) setFlip(-1); return; }
    setFlip(flipped === i ? -1 : i);
  };
  cards.forEach((c, i) => {
    c.addEventListener('click', () => toggle(i));
    c.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(i); }
    });
    // Keyboard focus brings an off-screen card into view.
    c.addEventListener('focus', () => {
      const r = items[i].getBoundingClientRect(), b = vp.getBoundingClientRect();
      if (r.left < b.left || r.right > b.right) tlT = Math.max(0, Math.min(max(), items[i].offsetLeft - (vp.clientWidth - r.width) / 2));
    });
  });

  onFrame((now, dt) => {
    const m = max(); if (!drag) tlT = Math.max(0, Math.min(m, tlT));
    if (reduce) { tlX = tlT; tlV = 0; }
    else if (drag && drag.moved) { const nx = tlX + (tlT - tlX) * (1 - Math.exp(-dt * 28)); tlV = (nx - tlX) / dt; tlX = nx; }
    else {
      const w = 10; const a = w * w * (tlT - tlX) - 2 * w * tlV; tlV += a * dt; tlX += tlV * dt;
      if (Math.abs(tlT - tlX) < 0.2 && Math.abs(tlV) < 2) { tlX = tlT; tlV = 0; }
    }
    const v = 'translate3d(' + (-tlX).toFixed(2) + 'px,0,0)'; if (row.style.transform !== v) row.style.transform = v;
    pickAct();
    const moving = Math.abs(tlV) > 450 || !!(drag && drag.moved);
    if (moving) { vp.classList.remove('still'); if (tiltEl) resetTilt(); } else vp.classList.add('still');
  });
}
