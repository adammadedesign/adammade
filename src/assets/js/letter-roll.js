// Letter-flip wave: letters near the cursor roll to their coloured copy.
import { pointer, onFrame, reduce } from './core.js';

// letters: .rl spans; area(): the box the cursor must be in; active(): extra condition
// radius: how far from the cursor letters roll (px), or a function returning it
export function initLetterRoll(letters, area, active = () => true, radius = 120) {
  if (!letters.length || reduce) return;
  onFrame(() => {
    const R = typeof radius === 'function' ? radius() : radius;
    let live = pointer.pm && performance.now() - pointer.lastMove < 2500 && active();
    if (live) { const b = area(); live = pointer.tx >= b.left && pointer.tx <= b.right && pointer.ty >= b.top && pointer.ty <= b.bottom; }
    for (const el of letters) {
      let on = false, d = R;
      if (live) { const r = el.getBoundingClientRect(); d = Math.hypot(pointer.tx - (r.left + r.width / 2), (pointer.ty - (r.top + r.height / 2)) * 0.6); on = d < R; }
      if (on !== el.classList.contains('on')) { el.firstElementChild.style.transitionDelay = on ? Math.round(d / R * 90) + 'ms' : '0ms'; el.classList.toggle('on', on); }
    }
  });
}
