// Home work columns: the hovered or focused column widens. Every column eases toward its
// target openness each frame, so moving the pointer just re-aims the motion.
import { onFrame, reduce, smooth } from './core.js';

export function initColumns() {
  const cols = [...document.querySelectorAll('.col')];
  if (!cols.length) return;
  const phone = matchMedia('(max-width:600px)');
  let target = 0, painted = false;
  let open = cols.map((_, i) => (i === 0 ? 1 : 0));
  let ptx = 0, pty = 0, pxv = 0, pyv = 0, pcol = 0;
  const paint = () => cols.forEach((el, i) => {
    const o = open[i];
    el.style.flexGrow = (1 + 5 * o).toFixed(4);
    el.style.setProperty('--a', smooth(0, 1, o).toFixed(4));
    el.style.setProperty('--b', smooth(0.3, 1, o).toFixed(4));
    el.style.setProperty('--c', smooth(0.6, 1, o).toFixed(4));
  });
  cols.forEach((el, i) => {
    const pick = () => { target = i; painted = false; };
    el.addEventListener('mouseenter', pick);
    el.addEventListener('focus', pick);
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      if (pcol !== i) { cols[pcol].style.setProperty('--px', '0%'); cols[pcol].style.setProperty('--py', '0%'); pxv = 0; pyv = 0; }
      ptx = ((e.clientX - r.left) / r.width - 0.5) * -2; pty = ((e.clientY - r.top) / r.height - 0.5) * -2; pcol = i;
    });
    el.addEventListener('mouseleave', () => { ptx = 0; pty = 0; });
    // tells the case study to run the "column grows into the page" opening
    el.addEventListener('click', () => { try { sessionStorage.setItem('am-cs-from', JSON.stringify({ t: Date.now(), col: i })); } catch (err) {} });
  });
  onFrame((now, dt) => {
    if (phone.matches) return;
    const k = reduce ? 1 : 1 - Math.exp(-dt * 6.5);
    let moving = false;
    open = open.map((o, i) => { const g = i === target ? 1 : 0; const n = o + (g - o) * k; if (Math.abs(g - n) > 0.0005) moving = true; return Math.abs(g - n) > 0.0005 ? n : g; });
    if (moving || !painted) { paint(); painted = !moving; }
    const pk = reduce ? 1 : 1 - Math.exp(-dt * 3);
    pxv += (ptx - pxv) * pk; pyv += (pty - pyv) * pk;
    const pel = cols[pcol];
    if (Math.abs(ptx - pxv) > 0.0005 || Math.abs(pty - pyv) > 0.0005) { pel.style.setProperty('--px', (pxv * 1.2).toFixed(3) + '%'); pel.style.setProperty('--py', (pyv * 1.2).toFixed(3) + '%'); }
  });
  phone.addEventListener('change', () => { painted = false; if (phone.matches) cols.forEach((el) => { el.style.flexGrow = ''; }); });
}
