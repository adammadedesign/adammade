import '../cursor.js';
import '../header.js';
import '../transition.js';
import { initReveal } from '../reveal.js';
import { initFooter } from '../footer.js';
import { initHero } from '../home-hero.js';
import { initColumns } from '../columns.js';
import { initArc } from '../arc.js';
import { initDeck } from '../deck.js';

initHero();
initColumns();
initArc();
initDeck();
initReveal();
initFooter();

// Coming back from a case study's close button: open on the work columns.
try {
  if (sessionStorage.getItem('am-home-to') === 'work') {
    sessionStorage.removeItem('am-home-to');
    const w = document.getElementById('work');
    if (w) setTimeout(() => scrollTo(0, scrollY + w.getBoundingClientRect().top - 120), 80);
  }
} catch (err) {}
