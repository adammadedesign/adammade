// Experience timeline: the cards sit on a curved drum with the active one front and centre,
// and a date rail beside them (below on phones). Moving the cursor toward either side rolls
// the drum that way, dragging spins it with momentum, and the centre card flips for details.
import { onFrame, reduce } from './core.js';
import { cursor } from './cursor.js';

export function initTimeline() {
  const vp = document.querySelector('.tl-vp');
  if (!vp) return;
  const items = [...vp.querySelectorAll('.tl-item')];
  const cards = items.map((it) => it.querySelector('.tl-card'));
  const rail = vp.querySelector('.tl-rail-in');
  const marks = [...vp.querySelectorAll('.tl-mark')];
  const n = items.length;
  const last = n - 1;
  let pos = 0, vel = 0, target = 0, drag = null, just = false, inside = false, act = -1, flipped = -1, tiltEl = null, edge = 0;

  const phone = () => vp.clientWidth <= 600;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Geometry: side cards turn away by `ang` per step, spaced so their edges almost meet.
  const geo = () => {
    const w = items[0].offsetWidth, ang = phone() ? 30 : 26, rad = (ang * Math.PI) / 180;
    const gap = w * Math.cos(rad) + (phone() ? 14 : 28);
    return { w, ang, rad, gap, R: gap / Math.sin(rad) };
  };
  const resetTilt = () => { if (tiltEl) { tiltEl.style.setProperty('--rx', '0deg'); tiltEl.style.setProperty('--ry', '0deg'); } tiltEl = null; };
  const setFlip = (i) => {
    flipped = i;
    cards.forEach((c, k) => { c.classList.toggle('flip', k === i); c.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    cursor.flip(i >= 0 && inside);
  };
  const go = (k) => { target = clamp(Math.round(k), 0, last); if (flipped !== -1 && flipped !== target) setFlip(-1); };

  // Cursor near either side rolls the drum: the further out, the faster. The middle is calm,
  // so the centre card can be hovered and clicked.
  vp.addEventListener('mousemove', (e) => {
    inside = true;
    const b = vp.getBoundingClientRect(), half = geo().w / 2 + 40;
    const dx = e.clientX - (b.left + b.width / 2), room = b.width / 2 - half;
    edge = Math.abs(dx) <= half || room <= 0 || phone() || drag ? 0 : Math.sign(dx) * Math.pow(clamp((Math.abs(dx) - half) / room, 0, 1), 1.4);
    const card = act >= 0 ? cards[act] : null, el = card && card.contains(e.target) ? card.querySelector('.tl-tilt') : null;
    if (tiltEl && tiltEl !== el) resetTilt();
    cursor.flip(!!(el && card.classList.contains('flip')));
    if (!el || reduce || !vp.classList.contains('still')) return;
    tiltEl = el; const r = card.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5), py = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5);
    el.style.setProperty('--ry', (px * 12).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-py * 9).toFixed(2) + 'deg');
  });
  vp.addEventListener('mouseleave', () => { inside = false; edge = 0; go(target); resetTilt(); cursor.flip(false); });
  vp.addEventListener('dragstart', (e) => e.preventDefault());

  // Sideways trackpad swipes turn it too; vertical scrolling is left to the page.
  let wheelT = 0;
  vp.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); edge = 0;
    target = clamp(target + e.deltaX / geo().gap, 0, last);
    clearTimeout(wheelT); wheelT = setTimeout(() => { wheelT = 0; go(target); }, 140);
  }, { passive: false });

  vp.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.tl-mark')) return;
    drag = { x0: e.clientX, p0: target, lx: e.clientX, lt: performance.now(), v: 0, moved: false, id: e.pointerId };
  });
  vp.addEventListener('pointermove', (e) => {
    const d = drag; if (!d) return; const dx = e.clientX - d.x0;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; edge = 0; resetTilt(); cursor.lock('drag'); vp.classList.add('dragging'); try { vp.setPointerCapture(d.id); } catch (err) { /* ignore */ } }
    if (!d.moved) return;
    const now = performance.now(), dt = Math.max(1, now - d.lt);
    d.v = d.v * 0.6 + ((e.clientX - d.lx) / dt) * 0.4; d.lx = e.clientX; d.lt = now;
    let p = d.p0 - dx / geo().gap; if (p < 0) p *= 0.35; if (p > last) p = last + (p - last) * 0.35; target = p;
  });
  const up = () => {
    const d = drag; drag = null; if (!d) return;
    vp.classList.remove('dragging'); try { vp.releasePointerCapture(d.id); } catch (err) { /* ignore */ }
    if (d.moved) {
      // A quick flick carries on a little, then lands on the nearest card.
      go(target + clamp((-d.v * 260) / geo().gap, -2.5, 2.5));
      just = true; setTimeout(() => { just = false; }, 60);
    }
    cursor.unlock();
  };
  vp.addEventListener('pointerup', up);
  vp.addEventListener('pointercancel', up);

  // The centre card flips; any other card comes to the centre first.
  const press = (i) => {
    if (just || (drag && drag.moved)) return;
    if (i !== Math.round(target)) { go(i); return; }
    setFlip(flipped === i ? -1 : i);
  };
  cards.forEach((c, i) => {
    c.addEventListener('click', () => press(i));
    c.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(i); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault(); const k = clamp(i + (e.key === 'ArrowLeft' ? -1 : 1), 0, last);
        go(k); cards[k].focus({ preventScroll: true });
      }
    });
    // Keyboard focus (not a mouse press) brings the card to the centre.
    c.addEventListener('focus', () => { if (c.matches(':focus-visible') && Math.round(target) !== i) go(i); });
  });
  marks.forEach((m) => m.addEventListener('click', () => go(+m.dataset.i)));

  onFrame((now, dt) => {
    // Edge rolling: up to four cards a second, settling on a card once the cursor eases off.
    if (edge && !drag) target = clamp(target + edge * 4 * dt, 0, last);
    else if (!drag && Math.abs(target - Math.round(target)) > 0.001 && !wheelT) target = Math.round(target);
    if (reduce) { pos = target; vel = 0; }
    else if (drag && drag.moved) { const np = pos + (target - pos) * (1 - Math.exp(-dt * 28)); vel = (np - pos) / dt; pos = np; }
    else {
      const w = 11, a = w * w * (target - pos) - 2 * w * vel; vel += a * dt; pos += vel * dt;
      if (Math.abs(target - pos) < 0.0005 && Math.abs(vel) < 0.005) { pos = target; vel = 0; }
    }

    const g = geo();
    for (let i = 0; i < n; i++) {
      const d = i - pos, ad = Math.abs(d), th = d * g.rad, it = items[i];
      const x = g.R * Math.sin(th), z = g.R * (Math.cos(th) - 1);
      const o = ad <= 1 ? 1 - 0.45 * ad : Math.max(0, 0.55 - 0.3 * (ad - 1));
      const tf = 'translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + (d * g.ang).toFixed(2) + 'deg)';
      if (it.style.transform !== tf) it.style.transform = tf;
      it.style.opacity = o.toFixed(3);
      it.style.zIndex = String(100 - Math.round(ad * 10));
      it.style.visibility = o < 0.02 ? 'hidden' : '';
    }

    // Rail: the active date sits level with the centre; neighbours bow away along a curve.
    if (rail) {
      const vert = !phone(), stepPx = vert ? 64 : 76;
      rail.style.transform = vert ? 'translate3d(0,' + (-pos * stepPx).toFixed(1) + 'px,0)' : 'translate3d(' + (-pos * stepPx).toFixed(1) + 'px,0,0)';
      marks.forEach((m, i) => {
        const d = i - pos;
        m.style.transform = vert ? 'translateX(' + (d * d * 5).toFixed(1) + 'px)' : 'translateY(' + (d * d * 2).toFixed(1) + 'px)';
        m.style.opacity = Math.max(0.12, 1 - Math.abs(d) * 0.22).toFixed(3);
      });
    }

    const k = clamp(Math.round(pos), 0, last);
    if (k !== act) {
      if (act >= 0) { items[act].classList.remove('act'); cards[act].classList.remove('act'); if (marks[act]) marks[act].classList.remove('on'); }
      act = k; items[k].classList.add('act'); cards[k].classList.add('act'); if (marks[k]) marks[k].classList.add('on');
      resetTilt();
      if (flipped !== -1 && flipped !== k) setFlip(-1);
    }
    const still = !drag && !edge && Math.abs(target - pos) < 0.02;
    if (still) vp.classList.add('still'); else { vp.classList.remove('still'); if (tiltEl) resetTilt(); }
  });
}
