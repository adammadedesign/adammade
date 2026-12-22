// Light/dark toggle. The saved choice is applied in base.njk before the page paints.
import { reduce } from './core.js';

const root = document.documentElement;
const btn = document.querySelector('.theme-toggle');
const meta = document.querySelector('meta[name=theme-color]');

let past = false;  // past the dark hero (home only)

const label = () => {
  const light = root.dataset.theme === 'light';
  btn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
  meta.content = light && past ? '#FDF9E7' : '#02161E';  // the hero is dark in both modes
};
const flip = () => {
  root.classList.add('theme-flip');
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  void root.offsetWidth;  // apply the new colours before transitions come back on
  root.classList.remove('theme-flip');
  try { localStorage.setItem('am-theme', root.dataset.theme); } catch (e) { /* private mode */ }
  label();
};

if (btn) {
  label();
  // Home: show the button once the content covers the lower half of the hero. Other pages: always.
  const seen = (on) => { past = on; btn.classList.toggle('show', on); label(); };
  const sheet = document.querySelector('.sheet');
  if (sheet) new IntersectionObserver(([e]) => seen(e.isIntersecting), { rootMargin: '0px 0px -50% 0px' }).observe(sheet);
  else seen(true);
  btn.addEventListener('keydown', (e) => e.stopPropagation());  // All work uses Space and Enter to move the cards
  btn.addEventListener('click', () => {
    if (reduce || !document.startViewTransition) return flip();
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    // hover drops out while the page is mid-transition, so hold the hover colour until it is done
    btn.classList.toggle('hold', btn.matches(':hover') && matchMedia('(hover:hover)').matches);
    const vt = document.startViewTransition(flip);
    vt.finished.finally(() => setTimeout(() => btn.classList.remove('hold'), 120));
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(.77,0,.18,1)', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => {});
  });
}
