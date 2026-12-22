// Light/dark toggle. The saved choice is applied in base.njk before the page paints.
import { reduce } from './core.js';

const root = document.documentElement;
const btn = document.querySelector('.theme-toggle');
const meta = document.querySelector('meta[name=theme-color]');

const label = () => {
  const light = root.dataset.theme === 'light';
  btn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
  meta.content = light ? '#FDF9E7' : '#02161E';
};
const flip = () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('am-theme', root.dataset.theme); } catch (e) { /* private mode */ }
  label();
};

if (btn) {
  label();
  btn.addEventListener('click', () => {
    if (reduce || !document.startViewTransition) return flip();
    const r = btn.querySelector('.tt-knob').getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    // hover drops out while the page is mid-transition, so hold the pill open until it is done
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
