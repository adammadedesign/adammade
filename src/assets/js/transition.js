// Page swipe: clicking into a case study sends a bar in the project's colour up over
// the page. The case page opens covered, the bar carries on up and away, and the
// hero content rises into place. Links opt in with data-swipe="<colour>".
import { reduce } from './core.js';

const KEY = 'am-swipe';
const root = document.documentElement;
const wrap = document.querySelector('.swipe');
const STAGGER = 0, DUR = 560;

const setColour = (c) => { if (wrap && c) wrap.style.setProperty('--swipe-c', c); };

// Arriving: the head script already marked the page as covered and set the bar's colour
// before the first paint, so it never shows the default colour first. Wait a beat, then
// let the bar leave.
export const swiping = root.classList.contains('swipe-in');
if (swiping && wrap) {
  try { setColour(JSON.parse(sessionStorage.getItem(KEY) || '{}').c); } catch (err) { /* ignore */ }
  try { sessionStorage.removeItem(KEY); } catch (err) { /* ignore */ }
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    root.classList.add('swipe-out');
    setTimeout(() => { root.classList.remove('swipe-in', 'swipe-out'); root.style.removeProperty('--swipe-c'); }, DUR + STAGGER * 2 + 60);
  }));
  if (document.readyState === 'complete') setTimeout(go, 120); else addEventListener('load', () => setTimeout(go, 60), { once: true });
  // Never leave the page covered if loading stalls.
  setTimeout(() => { if (root.classList.contains('swipe-in')) go(); }, 1800);
}

// Leaving: cover the page, then follow the link.
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[data-swipe]');
  if (!a || !wrap || reduce) return;
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
  e.preventDefault();
  const c = a.getAttribute('data-swipe');
  setColour(c);
  try { sessionStorage.setItem(KEY, JSON.stringify({ c, t: Date.now() })); } catch (err) { /* ignore */ }
  root.classList.add('swipe-cover');
  setTimeout(() => { location.href = a.href; }, DUR + STAGGER * 2);
});

// Coming back with the browser's back button can restore the covered page from cache.
addEventListener('pageshow', (e) => { if (e.persisted) root.classList.remove('swipe-cover', 'swipe-in', 'swipe-out'); });
