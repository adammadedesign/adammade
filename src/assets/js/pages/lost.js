// 404: the stairs and balls drift with the pointer like the home hero; the title letters flip on hover.
import '../cursor.js';
import '../transition.js';
import { pointer, onFrame, reduce } from '../core.js';
import { initLetterRoll } from '../letter-roll.js';

const par = document.querySelector('.lost-par');
const bpar = document.querySelector('.lost-bpar');
let pX = 0, pY = 0;
onFrame((now, dt) => {
  const fx = pointer.pm ? pointer.tx / innerWidth : 0.5;
  const fy = pointer.pm ? pointer.ty / innerHeight : 0.5;
  const gx = 10 - 20 * fx, gy = -10 + 20 * fy;
  const k = reduce ? 1 : 1 - Math.pow(0.9, dt * 60);
  pX += (gx - pX) * k; pY += (gy - pY) * k;
  par.style.transform = `translate3d(${pX.toFixed(2)}px,${pY.toFixed(2)}px,0)`;
  bpar.style.transform = `translate3d(${(pX * 2).toFixed(2)}px,${(pY * 2).toFixed(2)}px,0)`;
});
const letters = [...document.querySelectorAll('.lost-h .rl')];
initLetterRoll(letters, () => { const r = document.querySelector('.lost-h').getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; });
