// Dock height changes with fonts, viewport, and the active controls.
(() => {
  const dock = document.querySelector('.bottom-dock');
  const place = () => document.body.style.setProperty('--dock-top',
    (dock.offsetHeight + parseFloat(getComputedStyle(dock).bottom)) + 'px');
  place();
  if (window.ResizeObserver) new ResizeObserver(place).observe(dock);
  window.addEventListener('resize', place);
})();
