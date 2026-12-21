// All work. One virtual scroll position drives everything: the first stretch lifts
// the title away and brings the cards up, then every bit of scrolling (wheel, trackpad, drag,
// arrow keys) moves sideways through the case studies. The row wraps, so it never ends.
// When you stop, the nearest card eases to the centre.
import { reduce, pointer } from '../core.js';
import { cursor } from '../cursor.js';
import '../header.js';
import '../transition.js';
import { initLetterRoll } from '../letter-roll.js';

const stage = document.querySelector('.wl-stage');
const track = document.querySelector('.wl-track');
const cards = [...track.querySelectorAll('.wl-card')];
const dots = [...document.querySelectorAll('.wl-dot')];
document.querySelectorAll('[data-since]').forEach((b) => { b.textContent = String(new Date().getFullYear() - Number(b.dataset.since)); });
const hl = document.querySelector('.sh-hl');
if (hl) initLetterRoll([...hl.querySelectorAll('.rl')], () => { const b = hl.getBoundingClientRect(); return { left: b.left - 20, right: b.right + 20, top: b.top - 10, bottom: b.bottom + 10 }; });

const N = cards.length;
// ---- Feel: tune these ----
const INTRO = 760;        // px of scrolling from the title to the card locked in the middle (more = slower, longer lift)
const SPEED = 0.85;       // how far the row moves per px of scrolling or dragging (lower = slower)
const FOLLOW = 160;       // ms the motion trails your scrolling (higher = smoother and floatier, lower = tighter)
const SNAP_WAIT = 320;    // ms of stillness before it settles onto a card (higher = less eager)
const SNAP_EASE = 300;    // ms feel of that settle (higher = gentler)
// ----
let step = 0, loop = 0;       // card pitch and one full lap, in px
const obj = document.querySelector('.wl-obj');
// At rest the centred card lines up with Say hello's form (see loop.css).
const measure = () => {
  const w = cards[0].offsetWidth; step = w + Math.max(24, Math.min(48, innerWidth * 0.03)); loop = step * N;
  const W = innerWidth || 1440, H = innerHeight || 900, ch = cards[0].offsetHeight, cy = H / 2 + 28;
  const intro = document.querySelector('.wl-intro'), row = document.querySelector('.wl-row');
  const rowBottom = intro.offsetTop + row.offsetTop + row.offsetHeight;
  const top = rowBottom + (W <= 600 ? 40 : 104);           // Say hello's gap above its form
  const s0 = Math.max(1, (Math.min(W, 1440) - 64) / w);     // the content column's width
  document.documentElement.style.setProperty('--s0', s0.toFixed(4));
  // the dashes sit halfway between the locked card's bottom edge and the bottom of the screen
  document.documentElement.style.setProperty('--ind-y', ((cy + ch / 2 + H) / 2).toFixed(1) + 'px');
  document.documentElement.style.setProperty('--peek', (top - cy + ch * s0 / 2).toFixed(1) + 'px');
};
measure(); addEventListener('load', measure); document.fonts && document.fonts.ready.then(measure); addEventListener('resize', measure);

// Two positions: the intro (0 = title, INTRO = card locked in the middle) and the row (any
// number of px; it wraps, so it runs forever both ways). Scrolling down finishes the intro and
// then moves the row; scrolling up always goes back to the title. Sideways scrolling, dragging
// and arrow keys move only the row, like the My Services cards.
let tI = 0, vI = 0, tP = 0, vP = 0, lastInput = 0, snapping = false, centred = 0;
const snapP = (x) => Math.round(x / step) * step;
const touch = () => { lastInput = performance.now(); snapping = false; };
const down = (d) => { touch(); d *= SPEED; const room = INTRO - tI; if (d <= room) tI += d; else { tI = INTRO; tP += d - room; } };
const up = (d) => { touch(); tI = Math.max(0, tI - d); };   // scrolling up rewinds the lift, like Say hello
const side = (d) => { if (tI < INTRO * 0.5) return; touch(); tI = INTRO; tP += d * SPEED; };
addEventListener('resize', () => { tP = snapP(tP); });

stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  const m = e.deltaMode === 1 ? 32 : 1;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) side(e.deltaX * m);
  else if (e.deltaY > 0) down(e.deltaY * m);
  else if (e.deltaY < 0) up(-e.deltaY * m);
}, { passive: false });

// drag (mouse or touch): sideways pulls the row; upward is a scroll down, downward goes back up
let drag = null, moved = 0;
stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, ax: null, touch: e.pointerType === 'touch', x0: e.clientX, y0: e.clientY, I0: tI, P0: tP, hist: [[performance.now(), e.clientX, e.clientY]] }; moved = 0;
});
// Phones: the card follows your finger, then a swipe settles one card over (or several for a
// long drag). Up lifts the row into place, down goes back to the title. A vertical swipe never
// slides the row sideways.
const touchMove = (e) => {
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  drag.hist.push([performance.now(), e.clientX, e.clientY]); if (drag.hist.length > 6) drag.hist.shift();
  touch();
  if (drag.ax === 'x') { tI = INTRO; tP = drag.P0 - dx; }
  else if (drag.ax === 'y') tI = Math.min(INTRO, Math.max(0, drag.I0 - dy * 2.2));
};
const touchEnd = () => {
  const h = drag.hist, a = h[0], b = h[h.length - 1], ms = Math.max(1, b[0] - a[0]);
  const vx = (b[1] - a[1]) / ms, vy = (b[2] - a[2]) / ms;   // px per ms, the last few moves
  if (drag.ax === 'x') {
    const base = Math.round(drag.P0 / step) * step, dragged = (tP - base) / step;
    let n = Math.round(dragged);
    if (n === 0 && (Math.abs(dragged) > 0.18 || Math.abs(vx) > 0.35)) n = (dragged !== 0 ? dragged : -vx) > 0 ? 1 : -1;
    tP = base + n * step;
  } else if (drag.ax === 'y') {
    const dy = b[2] - drag.y0;
    tI = (vy < -0.3 || (Math.abs(vy) <= 0.3 && (dy < -30 ? true : dy > 30 ? false : drag.I0 >= INTRO * 0.5))) ? INTRO : 0;
  }
  lastInput = 0; snapping = true;
};
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (drag.touch) {
    drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (!drag.ax && moved > 8) drag.ax = Math.abs(e.clientX - drag.x0) > Math.abs(e.clientY - drag.y0) && tI >= INTRO * 0.5 ? 'x' : 'y';
    if (drag.ax) touchMove(e);
    return;
  }
  drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (!drag.ax && moved > 6) { drag.ax = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'; if (drag.ax === 'x') cursor.lock('drag'); }  // the two-arrow drag cursor, like the other sliders
  if (drag.ax === 'x') side(-dx * 1.4);
  else if (drag.ax === 'y') { if (dy < 0) down(-dy * 1.4); else if (dy > 0) up(dy * 1.4); }
});
const endDrag = () => { if (drag && drag.touch && drag.ax) touchEnd(); else if (drag && drag.ax === 'x') cursor.unlock(); drag = null; };
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);

// keys: Down/Space lift the card then step on; Up goes back to the title; Left/Right step
addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); if (tI < INTRO) tI = INTRO; else tP = snapP(tP) + step; lastInput = 0; }
  else if (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) { e.preventDefault(); tI = 0; lastInput = 0; }
  else if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); tI = INTRO; tP = snapP(tP) + (k === 'ArrowRight' ? step : -step); lastInput = 0; }
  else if (k === 'Enter' && document.activeElement === document.body && vI > INTRO * 0.6) cards[centred].click();
});

// hover tilt toward the pointer, like the My Services cards (flat while dragging)
let tiltEl = null;
stage.addEventListener('mousemove', (e) => {
  const card = e.target.closest && e.target.closest('.wl-card'); const el = card ? card.querySelector('.wl-tilt') : null;
  if (tiltEl && tiltEl !== el) { tiltEl.style.setProperty('--rx', '0deg'); tiltEl.style.setProperty('--ry', '0deg'); }
  tiltEl = el; if (!el || reduce) return;
  if (drag && moved > 6) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); return; }
  const r = card.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
  el.style.setProperty('--ry', (px * 8).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-py * 6).toFixed(2) + 'deg');
});
stage.addEventListener('mouseleave', () => { if (tiltEl) { tiltEl.style.setProperty('--rx', '0deg'); tiltEl.style.setProperty('--ry', '0deg'); tiltEl = null; } });

// dashes: jump to that case study the short way round
let shown = -1;
dots.forEach((d, i) => d.addEventListener('click', (e) => {
  e.stopPropagation();
  let k = ((i - centred) % N + N) % N; if (k > N / 2) k -= N;
  tI = INTRO; tP = snapP(tP) + k * step; lastInput = 0; snapping = false;
}));
dots.forEach((d) => d.addEventListener('pointerdown', (e) => e.stopPropagation()));

// a click after a drag does nothing; a click on a side card (or before the lift) brings it to the centre first
cards.forEach((c, i) => c.addEventListener('click', (e) => {
  if (moved > 6) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (i !== centred || Math.abs(vP - tP) > step * 0.15 || tI < INTRO) {
    e.preventDefault(); e.stopImmediatePropagation();
    let d = ((i - centred) % N + N) % N; if (d > N / 2) d -= N;
    tI = INTRO; tP = snapP(tP) + d * step; lastInput = 0;
  }
}, true));

const wrap = (x) => ((x % loop) + loop * 1.5) % loop - loop / 2; // into [-loop/2, loop/2)
let prev = 0, mX = 0, mY = 0;
function frame(t) {
  const dt = Math.min(64, t - prev || 16); prev = t;
  // once input stops, ease to the nearest card (and fully into or out of the intro)
  if (!drag && !snapping && t - lastInput > SNAP_WAIT) { tP = snapP(tP); tI = tI > INTRO * 0.5 ? INTRO : 0; snapping = true; }
  const k = reduce ? 1 : 1 - Math.exp(-dt / (drag && drag.touch ? 45 : snapping ? SNAP_EASE : FOLLOW));  // a finger is followed closely
  vI += (tI - vI) * k; if (Math.abs(tI - vI) < 0.05) vI = tI;
  vP += (tP - vP) * k; if (Math.abs(tP - vP) < 0.05) vP = tP;

  const intro = Math.min(1, vI / INTRO); const ti = intro * intro * (3 - 2 * intro);
  document.documentElement.style.setProperty('--t', ti.toFixed(4));
  const pos = vP;
  let best = 1e9;
  for (let i = 0; i < N; i++) {
    const x = wrap(i * step - pos);
    const n = Math.min(1, Math.abs(x) / step);          // 0 centred, 1 one card away
    const s = 1 - n * 0.12, o = 1 - Math.min(1, Math.abs(x) / step) * 0.45;
    cards[i].style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0) scale(' + s.toFixed(4) + ')';
    cards[i].style.opacity = (o * (1 - (1 - ti) * Math.min(1, n * 3))).toFixed(3); // side cards wait for the lift
    cards[i].style.setProperty('--z', (1 - n).toFixed(3));
    const f = Math.max(0, 1 - n * 1.6) * ti; cards[i].style.setProperty('--f', (f * f * (3 - 2 * f)).toFixed(3));
    cards[i].tabIndex = n < 0.5 ? 0 : -1;
    if (Math.abs(x) < best) { best = Math.abs(x); centred = i; }
  }
  // the 3D object drifts with the pointer, like the mailbox on Say hello
  if (obj && !reduce) {
    const w = innerWidth || 1440, h = innerHeight || 900;
    const gx = pointer.pm ? (pointer.tx / w - 0.5) * 2 : 0, gy = pointer.pm ? (pointer.ty / h - 0.5) * 2 : 0;
    mX += (Math.sign(gx) * gx * gx * 22 - mX) * 0.06; mY += (Math.sign(gy) * gy * gy * 22 - mY) * 0.06;
    obj.style.transform = 'translate(-50%,-50%) translate(' + mX.toFixed(2) + 'px,' + mY.toFixed(2) + 'px)';
  }
  if (shown !== centred) {
    shown = centred;
    // the centred card opens (view cursor); side cards only get pulled over (drag cursor)
    cards.forEach((c, k) => c.setAttribute('data-cursor', k === centred ? 'view' : 'drag'));
    cursor.refresh();
    dots.forEach((d, k) => { d.classList.toggle('on', k === centred); if (k === centred) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// back from a case study: start on the cards, not the intro
addEventListener('pageshow', (e) => { if (e.persisted) { drag = null; moved = 0; } });
