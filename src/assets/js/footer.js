// Giant ADAMMADE wordmark: sized to fill the content width exactly; letters roll to colour near the cursor.
import { initLetterRoll } from './letter-roll.js';

export function initFooter() {
  // Keep the copyright year current between deploys.
  const yr = document.querySelector(".foot-year");
  if (yr) yr.textContent = String(new Date().getFullYear());
  const el = document.querySelector('.foot-big');
  if (!el) return;
  const fit = () => {
    const p = el.parentElement; const cs = getComputedStyle(p);
    const w = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    el.style.fontSize = '100px';
    const tw = el.firstElementChild.getBoundingClientRect().width;
    if (tw > 0 && w > 0) el.style.fontSize = (100 * w / tw).toFixed(2) + 'px';
    trim(p);
  };
  // Even space above and below the wordmark: pull the line box in to the letters' ink,
  // then give the wrap the same padding top and bottom.
  const trim = (p) => {
    const cs = getComputedStyle(el), txt = el.firstElementChild.textContent.toUpperCase();
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    const m = ctx.measureText(txt);
    if (!m.fontBoundingBoxAscent) return;
    // Measure from the first letter's line box (the letters are split for the roll effect).
    el.style.marginTop = el.style.marginBottom = '0px';
    const li = el.querySelector('.rl-i') || el.firstElementChild;
    const lr = li.getBoundingClientRect(), er = el.getBoundingClientRect();
    const lh = parseFloat(getComputedStyle(li).lineHeight) || lr.height;
    const base = lr.top - er.top + (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
    const top = base - m.actualBoundingBoxAscent, bot = er.height - (base + m.actualBoundingBoxDescent);
    el.style.marginTop = (-top).toFixed(1) + 'px'; el.style.marginBottom = (-bot).toFixed(1) + 'px';
    const g = Math.round(Math.min(88, Math.max(36, innerWidth * 0.06))) + 'px';
    p.style.marginTop = '0px'; p.style.paddingTop = g; p.style.paddingBottom = g;
    if (p.previousElementSibling) p.previousElementSibling.style.marginBottom = '0px';
  };
  fit(); setTimeout(fit, 400);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  addEventListener('resize', fit);
  const letters = [...el.querySelectorAll('.rl')];
  initLetterRoll(letters, () => el.getBoundingClientRect(), () => el.classList.contains('in'), () => letters[0].getBoundingClientRect().width * 1.3);
}
