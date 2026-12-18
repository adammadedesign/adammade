// Sticky header: once it is pinned to the top and the page has scrolled,
// a soft backdrop fades in so the logo never sits on top of big headings.
import { onFrame } from './core.js';

const head = document.querySelector('.site-head');
if (head) {
  onFrame(() => {
    const stuck = scrollY > 8 && head.getBoundingClientRect().top <= 0.5;
    if (stuck !== head.classList.contains('stuck')) head.classList.toggle('stuck', stuck);
  });
}
