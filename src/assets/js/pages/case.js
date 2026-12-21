// Case study page: opening from a homepage column, hero reveal, cover and gallery parallax,
// sticky image stack, dark ground past the hero, and the pull into the next case study.
import { pointer, onFrame, reduce, bezier } from '../core.js';
import '../cursor.js';
import '../header.js';
import { swiping } from '../transition.js';
import { initReveal } from '../reveal.js';

const root = document.querySelector('.cs-root');
const hero = document.querySelector('.cs-hero');
const openEl = document.querySelector('.cs-open');
const shape = document.querySelector('.cs-open-shape');
const coverImg = document.querySelector('.cs-cover img');
const stack = document.querySelector('.cs-stack');
const parEls = [...document.querySelectorAll('[data-par]')].map((f) => f.querySelector('img')).filter(Boolean);
const pullEl = document.querySelector('.cs-pull');
const pullLink = document.querySelector('.cs-pull-panel');
const pullCover = document.querySelector('.cs-pull-cover');

// The (x) in the header goes back to the work columns on the homepage.
document.querySelectorAll('[data-to-work]').forEach((a) => a.addEventListener('click', () => {
  try { sessionStorage.setItem('am-home-to', 'work'); } catch (err) { /* ignore */ }
}));

// How we got here: from a homepage column (grow that column), from the previous
// case study's pull panel (already in place), or a direct load (hero reveal only).
let from = null, arrive = false, arriveTop = null;
try {
  const f = JSON.parse(sessionStorage.getItem('am-cs-from') || 'null');
  if (f && Date.now() - f.t < 4000) from = f;
  sessionStorage.removeItem('am-cs-from');
  const a = JSON.parse(sessionStorage.getItem('am-cs-arrive') || 'null');
  if (a && Date.now() - a.t < 4000) { arrive = true; arriveTop = a.top; }
  sessionStorage.removeItem('am-cs-arrive');
} catch (err) { /* ignore */ }
// Arrived behind the colour-bar swipe: no column grow, the hero reveals as the bars leave.
if (swiping) from = null;

const eGrow = bezier(0.77, 0, 0.18, 1), eOut = bezier(0.19, 1, 0.22, 1);
const lin = (e0, e1, x) => Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
const setVars = (a, b, c) => { hero.style.setProperty('--a', a.toFixed(4)); hero.style.setProperty('--b', b.toFixed(4)); hero.style.setProperty('--c', c.toFixed(4)); };

let t0 = 0, running = false, grow = false;
const colIdx = from ? Number(from.col) : -1;

function runOpen(now) {
  const el = (now - t0) / 1000;
  let q = el;
  if (grow) {
    // the column's open rect on the homepage, growing to fill the window
    const W = innerWidth || 1440, H = innerHeight || 900;
    const cw = Math.min(W, 1440) - 64, left0 = Math.max(32, (W - Math.min(W, 1440)) / 2 + 32);
    const unit = (cw - 40) / 10, cl = left0 + colIdx * (unit + 10), cwid = unit * 6;
    const r0 = { l: cl, t: Math.min(H * 0.16, 150), r: W - (cl + cwid), b: Math.max(24, H * 0.08) };
    const g = eGrow(lin(0.12, 1.02, el));
    const k = 1 - g;
    shape.style.clipPath = 'inset(' + (r0.t * k).toFixed(1) + 'px ' + (r0.r * k).toFixed(1) + 'px ' + (r0.b * k).toFixed(1) + 'px ' + (r0.l * k).toFixed(1) + 'px round ' + (20 * k).toFixed(1) + 'px)';
    if (g >= 1 && !openEl.classList.contains('done')) openEl.classList.add('done');
    q = el - 0.9;
  } else {
    q = el - 0.15;
  }
  // same staging as a column opening: --b title, --c tags, --a cover
  setVars(eOut(lin(0.25, 1.25, q)), eOut(lin(0, 0.9, q)), eOut(lin(0.15, 0.85, q)));
  if (q > 1.3) { running = false; openEl.classList.remove('run', 'done'); setVars(1, 1, 1); }
}

function start() {
  if (reduce || arrive) { setVars(1, 1, 1); return; }
  grow = colIdx >= 0 && innerWidth > 600;
  t0 = performance.now(); running = true;
  if (grow) { openEl.classList.remove('done'); openEl.classList.add('run'); }
  setVars(0, 0, 0);
  runOpen(t0);
}
if ('scrollRestoration' in history && (from || arrive || swiping)) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
if (swiping && !reduce) { setVars(0, 0, 0); setTimeout(start, 380); } else start();
// Landed from the previous case study's panel: start the hero exactly where that panel's
// image was and settle it into place, so the handover has no jump.
if (arrive && !reduce && typeof arriveTop === 'number' && hero.animate) {
  const cv = document.querySelector('.cs-cover');
  const dy = cv ? arriveTop - cv.getBoundingClientRect().top : 0;
  if (Math.abs(dy) > 1 && Math.abs(dy) < 400) hero.animate([{ transform: 'translateY(' + dy.toFixed(1) + 'px)' }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.19,1,.22,1)' });
}

// Cover: pointer parallax like the homepage column cover.
let ptx = 0, pty = 0, pxv = 0, pyv = 0;

onFrame((now, dt) => {
  if (running) runOpen(now);
  // past the hero the page fades from the project colour to the dark ground
  if (coverImg) {
    const cr = coverImg.closest('.cs-cover').getBoundingClientRect();
    const dark = cr.bottom < Math.min(innerHeight || 900, 1100) * 0.45;
    if (dark !== root.classList.contains('cs-dark')) root.classList.toggle('cs-dark', dark);
  }
  if (reduce) return;
  const H = innerHeight || 900;
  if (coverImg) {
    const r = coverImg.getBoundingClientRect(); const inside = pointer.pm && pointer.ty >= r.top && pointer.ty <= r.bottom;
    ptx = inside ? ((pointer.tx - r.left) / r.width - 0.5) * -2 : 0; pty = inside ? ((pointer.ty - r.top) / r.height - 0.5) * -2 : 0;
    const pk = 1 - Math.exp(-dt * 3); pxv += (ptx - pxv) * pk; pyv += (pty - pyv) * pk;
    coverImg.style.setProperty('--px', (pxv * 1.2).toFixed(3) + '%'); coverImg.style.setProperty('--py', (pyv * 1.2).toFixed(3) + '%');
  }
  // gallery: slow scroll parallax inside each frame
  for (const im of parEls) {
    const r = im.parentElement.closest('[data-par]').getBoundingClientRect(); if (r.bottom < -200 || r.top > H + 200) continue;
    const k = ((r.top + r.height / 2) - H / 2) / (H + r.height);
    im.style.setProperty('--py', (k * -60).toFixed(1) + 'px');
  }
  // sticky stack: a card eases back as the next one slides over it
  if (stack) {
    const cards = stack.children;
    for (let i = 0; i < cards.length - 1; i++) {
      const ar = cards[i].getBoundingClientRect(), nr = cards[i + 1].getBoundingClientRect();
      const k = Math.min(1, Math.max(0, 1 - (nr.top - ar.top) / Math.max(1, ar.height)));
      cards[i].style.transform = 'scale(' + (1 - k * 0.06).toFixed(4) + ')';
      cards[i].style.filter = 'brightness(' + (1 - k * 0.35).toFixed(3) + ')';
    }
  }
});

// ---- Scroll into the next case study ----
if (pullEl && pullLink) {
  if (reduce) pullEl.classList.add('static');
  let pullP = -1, anim = null, done = false, lastPos = null, lastScrollT = 0;
  const animScroll = (by, dur, cb, locked) => {
    const fromY = scrollY, to = fromY + by, s0 = performance.now();
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    const stop = () => { if (anim) { cancelAnimationFrame(anim); anim = null; } removeEventListener('wheel', stop); removeEventListener('touchstart', stop); };
    stop(); if (!locked) { addEventListener('wheel', stop, { passive: true }); addEventListener('touchstart', stop, { passive: true }); }
    const step = (now) => { const k = Math.min(1, (now - s0) / dur); scrollTo(0, fromY + (to - fromY) * ease(k)); if (k < 1) anim = requestAnimationFrame(step); else { stop(); lastPos = scrollY; if (cb) cb(); } };
    anim = requestAnimationFrame(step);
  };
  const pullAt = () => { const r = pullEl.getBoundingClientRect(); return r.top - Math.max(0, (innerHeight || 900) - r.height); };
  pullLink.addEventListener('click', (e) => {
    // Clicked before it was fully pulled up: finish the rise (and the hero widening) first,
    // then go, so the next page lands exactly where the panel left off.
    const left = pullAt();
    if (!reduce && left > 2 && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault(); done = true;
      animScroll(left, Math.min(900, 420 + left * 0.35), () => pullLink.click(), true);
      return;
    }
    const top = pullCover ? pullCover.getBoundingClientRect().top : null;
    try { sessionStorage.setItem('am-cs-arrive', JSON.stringify({ t: Date.now(), top })); } catch (err) { /* ignore */ }
  });
  // At the page end, more scrolling fills the "keep scrolling" bar; a full bar opens the next
  // case study. Let go early and the bar drains back.
  const more = pullLink.querySelector('.cs-pull-more');
  const PUSH = 520; let push = 0, pushT = 0, shown = -1, touchY = null, endT = 0;
  const atEnd = () => scrollY >= document.documentElement.scrollHeight - innerHeight - 2;
  const addPush = (d) => {
    // (the first moment at the end is ignored, so the momentum of the scroll that got here doesn't count)
    if (done || anim || !atEnd() || pullP < 0.995 || performance.now() - endT < 450) return;
    push = Math.max(0, push + d); pushT = performance.now();
    if (push >= PUSH) { done = true; push = PUSH; pullLink.click(); }
  };
  if (!reduce) {
    addEventListener('wheel', (e) => addPush(e.deltaY * (e.deltaMode === 1 ? 16 : 1)), { passive: true });
    addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
    addEventListener('touchmove', (e) => { if (touchY === null) return; const y = e.touches[0].clientY; addPush((touchY - y) * 2.2); touchY = y; }, { passive: true });
    addEventListener('touchend', () => { touchY = null; }, { passive: true });
    addEventListener('keydown', (e) => { if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key)) addPush(PUSH / 3); });
  }
  onFrame((now, dt) => {
    if (more) {
      if (!done && push > 0 && now - pushT > 260) push = Math.max(0, push - PUSH * 1.6 * (dt || 0.016));
      const k = push / PUSH, vis = pullP >= 0.97 ? 1 : 0;
      if (vis && more.dataset.v !== '1') endT = now;
      if (Math.abs(k - shown) > 0.002 || more.dataset.v !== String(vis)) { shown = k; more.dataset.v = vis; more.style.setProperty('--pu', k.toFixed(4)); }
    }
    const r = pullEl.getBoundingClientRect(); const H = r.height || 1; const W = r.width || 1440;
    const vh = innerHeight || 900; const floor = Math.max(0, vh - H);
    // 1 when the block's top reaches the highest point it can (the page end)
    const p = reduce ? 1 : Math.min(1, Math.max(0, 1 - (r.top - floor) / H));
    if (Math.abs(p - pullP) > 0.0004) {
      pullP = p; const e = p * p * (3 - 2 * p);
      const side = Math.max(32, (W - 1440) / 2 + 32) * (1 - e), rad = 28 * (1 - e);
      pullLink.style.clipPath = 'inset(0 ' + side.toFixed(1) + 'px 0 ' + side.toFixed(1) + 'px round ' + rad.toFixed(1) + 'px ' + rad.toFixed(1) + 'px 0 0)';
      const sm = (a, b) => { const k = Math.min(1, Math.max(0, (p - a) / (b - a))); return k * k * (3 - 2 * k); };
      pullLink.style.setProperty('--pt', sm(0.35, 0.9).toFixed(4));
      pullLink.style.setProperty('--pc', sm(0.45, 0.95).toFixed(4));
      pullLink.style.setProperty('--pa', sm(0.4, 0.95).toFixed(4));
      pullLink.style.setProperty('--po', (1 - sm(0.2, 0.55)).toFixed(4));
      pullLink.style.setProperty('--pp', Math.min(1, p / 0.6).toFixed(4));
    }
    if (reduce || document.documentElement.scrollHeight <= vh + 1 || vh > 2400) return;
    const pos = scrollY;
    if (lastPos === null || Math.abs(pos - lastPos) > 0.5) { lastPos = pos; lastScrollT = now; }
    if (done && p < 0.5) done = false;
    if (anim || done) return;
    if (p >= 0.6 && p < 0.998 && now - lastScrollT > 250) {
      // most of the way up: finish the rise and stop at the page end. Moving on takes a
      // deliberate extra push (below), so nobody lands on the next case study by accident.
      animScroll(r.top - floor, 420, null, true);
    } else if (p > 0.16 && p < 0.6 && now - lastScrollT > 500) {
      // stopped short: ease back to a small peek
      animScroll(r.top - floor - H * 0.88, 650);
    }
  });
}

initReveal();
