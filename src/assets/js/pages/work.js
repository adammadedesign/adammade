import '../cursor.js';
import '../header.js';
import '../transition.js';
import { initReveal } from '../reveal.js';
import { initFooter } from '../footer.js';
import { initLetterRoll } from '../letter-roll.js';
import { initWorkGrid } from '../work-grid.js';

const hl = document.querySelector('.sh-hl');
initLetterRoll([...hl.querySelectorAll('.rl')], () => { const b = hl.getBoundingClientRect(); return { left: b.left - 20, right: b.right + 20, top: b.top - 10, bottom: b.bottom + 10 }; });
initWorkGrid();
initReveal();
initFooter();
