// Draft All work page. One virtual scroll position drives everything: the first stretch lifts
// the title away and brings the cards up, then every bit of scrolling (wheel, trackpad, drag,
// arrow keys) moves sideways through the case studies. The row wraps, so it never ends.
// When you stop, the nearest card eases to the centre.
import { reduce, pointer } from '{{ "/assets/js/core.js" | url }}';
import '{{ "/assets/js/cursor.js" | url }}';
import '{{ "/assets/js/header.js" | url }}';
import '{{ "/assets/js/transition.js" | url }}';
import { initLetterRoll } from '{{ "/assets/js/letter-roll.js" | url }}';

const stage = document.querySelector('.wl-stage');
const track = document.querySelector('.wl-track');
const cards = [...track.querySelectorAll('.wl-card')];
const now = document.querySelector('.wl-now');
const curName = document.querySelector('.wl-cur-name');
const hl = document.querySelector('.sh-hl');
if (hl) initLetterRoll([...hl.querySelectorAll('.rl')], () => { const b = hl.getBoundingClientRect(); return { left: b.left - 20, right: b.right + 20, top: b.top - 10, bottom: b.bottom + 10 }; });

const N = cards.length;
curName.textContent = cards[0].querySelector('.wl-name').textContent;
const INTRO = 420;            // px of scrolling spent on the intro
let step = 0, loop = 0;       // card pitch and one full lap, in px
const obj = document.querySelector('.wl-obj');
// At rest the cards sit low, their top edge just peeking up from the bottom of the screen.
// Scrolling lifts the centred one to the middle and locks it there.
const measure = () => {
  const w = cards[0].offsetWidth; step = w + Math.max(24, Math.min(48, innerWidth * 0.03)); loop = step * N;
  const H = innerHeight || 900, ch = cards[0].offsetHeight, cy = H / 2 + 28;
  const peekTop = H - Math.max(110, H * 0.15);
  document.documentElement.style.setProperty('--peek', Math.max(0, peekTop - (cy - ch / 2)).toFixed(0) + 'px');
};
measure(); addEventListener('load', measure); document.fonts && document.fonts.ready.then(measure); addEventListener('resize', () => { measure(); target = snapTo(target); });

let target = 0, v = 0, lastInput = 0, snapping = false, centred = 0;
const snapTo = (x) => (x <= INTRO * 0.5 ? 0 : INTRO + Math.round((x - INTRO) / step) * step);
const push = (d) => { target = Math.max(0, target + d); lastInput = performance.now(); snapping = false; };

// wheel and trackpad: vertical and sideways both move the row
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  push(d * (e.deltaMode === 1 ? 32 : 1));
}, { passive: false });

// drag (mouse or touch): pull the row
let drag = null, moved = 0;
stage.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = 0; });
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  push(-(Math.abs(dx) > Math.abs(dy) ? dx : dy) * 1.4);
});
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointercancel', () => { drag = null; });

// keys: one card at a time; Enter opens the centred one
addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); target = snapTo(Math.max(target, INTRO - step) + step); lastInput = 0; }
  else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) { e.preventDefault(); target = Math.max(0, snapTo(target - step)); lastInput = 0; }
  else if (k === 'Enter' && document.activeElement === document.body && v > INTRO * 0.6) cards[centred].click();
});

// a click after a drag does nothing; a click on a side card brings it to the centre first
cards.forEach((c, i) => c.addEventListener('click', (e) => {
  if (moved > 6) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (i !== centred || Math.abs(v - target) > 4) {
    e.preventDefault(); e.stopImmediatePropagation();
    let d = ((i - centred) % N + N) % N; if (d > N / 2) d -= N;
    target = snapTo(target) + d * step; if (target < INTRO) target = INTRO; lastInput = 0;
  }
}, true));

const wrap = (x) => ((x % loop) + loop * 1.5) % loop - loop / 2; // into [-loop/2, loop/2)
let prev = 0, mX = 0, mY = 0;
function frame(t) {
  const dt = Math.min(64, t - prev || 16); prev = t;
  // once input stops, ease to the nearest card
  if (!drag && !snapping && t - lastInput > 160) { target = snapTo(target); snapping = true; }
  const k = reduce ? 1 : 1 - Math.exp(-dt / (snapping ? 110 : 70));
  v += (target - v) * k; if (Math.abs(target - v) < 0.05) v = target;

  const intro = Math.min(1, v / INTRO); const ti = intro * intro * (3 - 2 * intro);
  document.documentElement.style.setProperty('--t', ti.toFixed(4));
  const pos = Math.max(0, v - INTRO);
  let best = 1e9;
  for (let i = 0; i < N; i++) {
    const x = wrap(i * step - pos);
    const n = Math.min(1, Math.abs(x) / step);          // 0 centred, 1 one card away
    const s = 1 - n * 0.12, o = 1 - Math.min(1, Math.abs(x) / step) * 0.45;
    cards[i].style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0) scale(' + s.toFixed(4) + ')';
    cards[i].style.opacity = o.toFixed(3);
    cards[i].style.setProperty('--z', (1 - n).toFixed(3));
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
  const label = String(centred + 1).padStart(2, '0');
  if (now.textContent !== label) { now.textContent = label; curName.textContent = cards[centred].querySelector('.wl-name').textContent; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// back from a case study: start on the cards, not the intro
addEventListener('pageshow', (e) => { if (e.persisted) { drag = null; moved = 0; } });
