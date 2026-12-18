// Sticky header has no background of its own, so the logo swaps colour to stay
// readable: light over dark backgrounds, dark over light ones. Each frame we look at
// what sits under the logo and read the nearest solid background colour.
import { onFrame } from './core.js';

const head = document.querySelector('.site-head');
const logo = head && head.querySelector('.site-logo');
const skip = (el) => !el || el === document.documentElement || head.contains(el) || el.closest('.cur,.swipe');

const bgAt = (x, y) => {
  for (const top of document.elementsFromPoint(x, y)) {
    if (skip(top)) continue;
    for (let el = top; el && el !== document.documentElement; el = el.parentElement) {
      if (el.tagName === 'IMG' || el.tagName === 'VIDEO' || el.tagName === 'CANVAS') return null; // over a picture: keep the current colour
      const c = getComputedStyle(el).backgroundColor;
      const m = c.match(/[\d.]+/g);
      if (m && (m.length < 4 || Number(m[3]) > 0.5)) return m.slice(0, 3).map(Number);
    }
  }
  return [2, 22, 30]; // page ground
};
const lum = ([r, g, b]) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

if (logo) {
  let last = 0;
  onFrame((now) => {
    if (now - last < 120) return; last = now;
    const r = logo.getBoundingClientRect();
    const c = bgAt(r.left + r.width / 2, r.top + r.height / 2);
    if (c) logo.classList.toggle('on-light', lum(c) > 0.19); // whichever of dark ink or off-white has more contrast
  });
}
