import { pointer, onFrame, reduce } from '../core.js';
import '../cursor.js';
import '../header.js';
import '../transition.js';
import { initReveal } from '../reveal.js';
import { initFooter } from '../footer.js';
import { initLetterRoll } from '../letter-roll.js';
import { initTimeline } from '../timeline.js';

// Headline letter wave
const hl = document.querySelector('.sh-hl');
initLetterRoll([...hl.querySelectorAll('.rl')], () => { const b = hl.getBoundingClientRect(); return { left: b.left - 20, right: b.right + 20, top: b.top - 10, bottom: b.bottom + 10 }; });

// Typeform: load the embed script once the page is up.
const tfScript = document.createElement('script');
tfScript.src = 'https://embed.typeform.com/next/embed.js';
tfScript.async = true;
document.body.appendChild(tfScript);

// The sticky title row fades as the form slides over it; the mail drifts with the pointer.
const row = document.querySelector('.sh-toprow');
const form = document.getElementById('form');
const mail = document.querySelector('.sh-mail');
let mX = 0, mY = 0;
onFrame(() => {
  const r = row.getBoundingClientRect(), f = form.getBoundingClientRect();
  const o = Math.max(0, Math.min(1, (f.top - r.top - r.height * 0.15) / (r.height * 0.85))).toFixed(3);
  if (row.style.opacity !== o) row.style.opacity = o;
  if (!mail || reduce) return;
  const w = innerWidth || 1440, h = innerHeight || 900;
  const gx = pointer.pm ? (pointer.tx / w - 0.5) * 2 : 0, gy = pointer.pm ? (pointer.ty / h - 0.5) * 2 : 0;
  mX += (Math.sign(gx) * gx * gx * 22 - mX) * 0.06; mY += (Math.sign(gy) * gy * gy * 22 - mY) * 0.06;
  const t = 'translate(-50%,-50%) translate(' + mX.toFixed(2) + 'px,' + mY.toFixed(2) + 'px)';
  if (mail.style.transform !== t) mail.style.transform = t;
});

// "Say hello" and "Back to the form" scroll to the form and focus it.
let ffT = 0;
document.querySelectorAll('[data-to-form]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  clearTimeout(ffT);
  ffT = setTimeout(() => { const el = form.querySelector('iframe') || form; try { el.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }, 700);
}));

// Photo slider: auto-advances, pauses on hover, prev/next halves, gentle tilt.
const pic = document.querySelector('.sh-pic');
if (pic) {
  const imgs = [...pic.querySelectorAll('img')];
  const tag = pic.querySelector('.sh-pic-tag');
  let i = 0, held = false, timer = 0;
  const go = (n) => {
    const nx = ((n % imgs.length) + imgs.length) % imgs.length; if (nx === i) return;
    imgs.forEach((im, k) => { im.classList.toggle('on', k === nx); im.classList.toggle('was', k === i); });
    i = nx; tag.textContent = imgs[i].dataset.cap;
  };
  const kick = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => { if (!held) go(i + 1); }, 4200); };
  pic.querySelector('.sh-pic-hit.l').addEventListener('click', () => { go(i - 1); kick(); });
  pic.querySelector('.sh-pic-hit.r').addEventListener('click', () => { go(i + 1); kick(); });
  pic.addEventListener('mouseenter', () => { held = true; });
  pic.addEventListener('mousemove', (e) => {
    if (reduce) return; const r = pic.getBoundingClientRect();
    pic.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 12).toFixed(2) + 'deg');
    pic.style.setProperty('--rx', (-((e.clientY - r.top) / r.height - 0.5) * 9).toFixed(2) + 'deg');
  });
  pic.addEventListener('mouseleave', () => { held = false; pic.style.setProperty('--ry', '0deg'); pic.style.setProperty('--rx', '0deg'); });
  pic.addEventListener('focusin', () => { held = true; });
  pic.addEventListener('focusout', () => { held = false; });
  kick();
}

// Motto cards: hover flips on desktop (CSS); on touch a tap flips one at a time.
const mts = [...document.querySelectorAll('.mt')];
const touch = () => matchMedia('(hover:none)').matches || innerWidth <= 600;
mts.forEach((m) => m.addEventListener('click', () => {
  if (!touch()) return;
  const on = !m.classList.contains('flip');
  mts.forEach((x) => x.classList.toggle('flip', on && x === m));
}));

initTimeline();

// Awards marquee speeds up while the page scrolls past it.
const band = document.querySelector('.aw-band');
if (band) {
  const anims = [];
  band.querySelectorAll('.aw-track').forEach((el) => { if (el.getAnimations) anims.push(...el.getAnimations()); });
  let last = null, v = 0, rate = 1, shown = 1;
  onFrame(() => {
    const top = band.getBoundingClientRect().top; const dy = last === null ? 0 : Math.abs(top - last); last = top;
    v = v * 0.9 + dy * 0.1; const target = reduce ? 1 : 1 + Math.min(7, v * 0.35);
    rate += (target - rate) * 0.15;
    if (Math.abs(rate - shown) > 0.02) { shown = rate; anims.forEach((a) => { a.playbackRate = rate; }); }
  });
}

// FAQ: tabs switch topics; one answer open at a time.
const tabs = [...document.querySelectorAll('.faq-tab')];
const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
const openItem = (panel, item) => panel.querySelectorAll('.faq-item').forEach((it) => {
  const on = it === item; it.classList.toggle('open', on); it.querySelector('.faq-q').setAttribute('aria-expanded', on ? 'true' : 'false');
});
const pickTab = (k, focus) => {
  tabs.forEach((t, i) => { const on = i === k; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; panels[i].hidden = !on; });
  openItem(panels[k], panels[k].querySelector('.faq-item'));
  if (focus) tabs[k].focus();
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pickTab(i));
  t.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    e.preventDefault(); pickTab((i + d + tabs.length) % tabs.length, true);
  });
});
panels.forEach((p) => p.querySelectorAll('.faq-item').forEach((it) => it.querySelector('.faq-q').addEventListener('click', () => {
  openItem(p, it.classList.contains('open') ? null : it);
})));

initReveal();
initFooter();
