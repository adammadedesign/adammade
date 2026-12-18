// Home intro hero: 3D island parallax, letter-flip wave, fade as the sheet slides over, scroll cue.
import { pointer, onFrame, reduce, scrollToY } from './core.js';
import { initLetterRoll } from './letter-roll.js';

export function initHero() {
  const hero = document.getElementById('top');
  const sheet = document.querySelector('.sheet');
  const par = hero.querySelector('.intro-par');
  const bpar = hero.querySelector('.intro-bpar');
  const line = hero.querySelector('.hero-line');
  // matches the old site's "horizontal-lax": island ±10px, balls ±20px, ease-in curve, smoothing .9
  const easeIn = (t) => { let lo = 0, hi = 1, u = t; for (let n = 0; n < 18; n++) { u = (lo + hi) / 2; const x = 3 * (1 - u) * (1 - u) * u * 0.42 + 3 * (1 - u) * u * u + u * u * u; if (x < t) lo = u; else hi = u; } return 3 * (1 - u) * u * u + u * u * u; };
  let pX = 10 - 20 * 0.3153, pY = -10 + 20 * 0.3153, heroO = -1;
  onFrame((now, dt) => {
    const hr = hero.getBoundingClientRect();
    const fx = pointer.pm ? Math.min(1, Math.max(0, (pointer.tx - hr.left) / Math.max(1, hr.width))) : 0.5;
    const fy = pointer.pm ? Math.min(1, Math.max(0, (pointer.ty - hr.top) / Math.max(1, hr.height))) : 0.5;
    const gx = 10 - 20 * easeIn(fx), gy = -10 + 20 * easeIn(fy);
    const sk = reduce ? 1 : 1 - Math.pow(0.9, dt * 60);
    pX += (gx - pX) * sk; pY += (gy - pY) * sk;
    par.style.transform = 'translate3d(' + pX.toFixed(2) + 'px,' + pY.toFixed(2) + 'px,0)';
    bpar.style.transform = 'translate3d(' + (pX * 2).toFixed(2) + 'px,' + (pY * 2).toFixed(2) + 'px,0)';
    const o = Math.min(1, Math.max(0, (sheet.getBoundingClientRect().top - hr.top) / Math.max(1, hr.height)));
    if (Math.abs(o - heroO) > 0.002) { heroO = o; hero.style.opacity = o.toFixed(3); }
  });
  const letters = [...line.querySelectorAll('.rl')];
  initLetterRoll(letters, () => { const a = letters[0].getBoundingClientRect(), b = letters[letters.length - 1].getBoundingClientRect(); return { left: a.left, right: b.right, top: a.top, bottom: a.bottom }; }, () => heroO > 0.2);
  hero.querySelector('.scroll-cue').addEventListener('click', (e) => {
    e.preventDefault();
    scrollToY(scrollY + sheet.getBoundingClientRect().top);
    document.getElementById('main').focus({ preventScroll: true });
  });
}
