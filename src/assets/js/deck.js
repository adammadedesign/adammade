// Testimonials: a shuffle deck. Click the deck or the button to send the top card off,
// alternating left and right, while the stack moves up.
import { reduce } from './core.js';

export function initDeck() {
  const deck = document.querySelector('.deck');
  if (!deck) return;
  const cards = [...deck.querySelectorAll('.tcard')];
  const count = deck.querySelector('.tcount');
  const btn = deck.querySelector('.shuffle');
  const curSpin = document.querySelector('.cur-shuf');
  const n = cards.length;
  let idx = 0, out = -1, turns = 0, timer = 0;
  const paint = () => {
    cards.forEach((el, i) => {
      const r = (i - idx + n) % n; let tr, z, op = 1;
      if (i === out) { const sd = turns % 2 === 1 ? -1 : 1; tr = 'translate(' + (sd * 22) + '%, -40px) rotate(' + (sd * 10) + 'deg) scale(.96)'; z = 40; op = 0; }
      else { const rr = Math.min(r, 3); tr = 'translateY(' + (rr * 16) + 'px) scale(' + (1 - rr * 0.035).toFixed(3) + ') rotate(' + (rr === 0 ? 0 : (rr % 2 ? 1.6 : -1.4)) + 'deg)'; z = 30 - r; if (r > 3) op = 0; }
      el.style.transform = tr; el.style.zIndex = z; el.style.opacity = op;
      el.setAttribute('aria-hidden', r === 0 && i !== out ? 'false' : 'true');
    });
    count.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
    count.style.color = getComputedStyle(cards[idx]).color;
    const spin = 'rotate(' + (-turns * 360) + 'deg)';
    btn.firstElementChild.style.transform = spin; if (curSpin) curSpin.style.transform = spin;
  };
  const next = () => {
    if (out >= 0) return;
    out = idx; idx = (idx + 1) % n; turns++; paint();
    clearTimeout(timer); timer = setTimeout(() => { out = -1; paint(); }, reduce ? 0 : 560);
  };
  deck.addEventListener('click', next);
  paint();
}
