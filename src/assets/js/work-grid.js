// All-work grid: filter pills dim non-matching cards (no reflow); cards tilt toward the cursor.
import { reduce } from './core.js';

export function initWorkGrid() {
  const grid = document.querySelector('.wg');
  if (!grid) return;
  const cards = [...grid.querySelectorAll('.wg-card')];
  const tabs = [...document.querySelectorAll('[data-filter]')];
  const match = (card, f) => f === 'all' || card.dataset.cat.split(' ').includes(f);
  tabs.forEach((t) => {
    const f = t.dataset.filter;
    t.querySelector('.wg-n').textContent = cards.filter((c) => match(c, f)).length;
    t.addEventListener('click', () => {
      tabs.forEach((o) => { const on = o === t; o.classList.toggle('on', on); o.setAttribute('aria-pressed', String(on)); });
      cards.forEach((c) => { const on = match(c, f); c.classList.toggle('dim', !on); if (on) c.removeAttribute('tabindex'); else c.setAttribute('tabindex', '-1'); c.setAttribute('aria-hidden', String(!on)); });
    });
  });
  let tiltEl = null;
  const reset = () => { if (tiltEl) { tiltEl.style.setProperty('--rx', '0deg'); tiltEl.style.setProperty('--ry', '0deg'); } tiltEl = null; };
  const phone = matchMedia('(max-width:600px), (hover:none)');
  grid.addEventListener('mousemove', (e) => {
    const card = e.target.closest('.wg-card'); const el = card ? card.querySelector('.wg-tilt') : null;
    if (tiltEl && tiltEl !== el) reset();
    if (!el || reduce || phone.matches || card.classList.contains('dim')) return; tiltEl = el;
    const r = card.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', (px * 8).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-py * 6).toFixed(2) + 'deg');
  });
  grid.addEventListener('mouseleave', reset);
}
