// [data-reveal] statements slide their words in; [data-img] frames clip in. Both on scroll.
export function initReveal(root = document) {
  const els = root.querySelectorAll('[data-reveal],[data-img]');
  if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) e.target.classList.add('in');
    else if (e.rootBounds && e.boundingClientRect.top > e.rootBounds.bottom) e.target.classList.remove('in');
  }), { rootMargin: '0px 0px -10% 0px' });
  els.forEach((el) => io.observe(el));
}
