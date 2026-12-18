// Giant ADAMMADE wordmark: sized to fill the content width exactly.
export function initFooter() {
  // Keep the copyright year current between deploys.
  const yr = document.querySelector(".foot-year");
  if (yr) yr.textContent = String(new Date().getFullYear());
  const el = document.querySelector('.foot-big');
  if (!el) return;
  const fit = () => {
    const p = el.parentElement; const cs = getComputedStyle(p);
    const w = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    el.style.fontSize = '100px';
    const tw = el.firstElementChild.getBoundingClientRect().width;
    if (tw > 0 && w > 0) el.style.fontSize = (100 * w / tw).toFixed(2) + 'px';
  };
  fit(); setTimeout(fit, 400);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  addEventListener('resize', fit);
}
