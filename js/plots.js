/* Result charts: the axes stand still and the curves draw in from left to right as the chart
   comes up the screen. Marks with data-x (0 to 1 across the chart) appear as the curve reaches them.
   Without motion the charts are simply complete. */
(function () {
  'use strict';

  if (!document.documentElement.classList.contains('has-motion')) return;
  const phone = window.innerWidth < 860;

  /* A wide faint copy under each curve gives it a glow without touching the data. */
  document.querySelectorAll('.plot__curve').forEach(function (svg) {
    const curve = svg.querySelector('path');
    /* Three widths, one over another, so the light falls off softly. */
    [3, 6, 10].forEach(function (width) {
      const glow = curve.cloneNode(true);
      glow.classList.add('plot__glow');
      glow.style.strokeWidth = width + 'px';
      svg.insertBefore(glow, svg.firstChild);
    });
  });

  document.querySelectorAll('[data-plot]').forEach(function (figure) {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: figure, start: 'top 78%', end: 'top 22%', scrub: phone ? 0.25 : 0.6 },
      defaults: { ease: 'none' }
    });
    /* A line of light runs along with the curves as they draw. */
    const heads = Array.from(figure.querySelectorAll('.plot')).map(function (plot) {
      const head = document.createElement('i');
      head.className = 'plot__head';
      head.setAttribute('aria-hidden', 'true');
      plot.appendChild(head);
      return head;
    });
    tl.fromTo(heads, { xPercent: 0 }, { xPercent: 100, duration: 1 }, 0);
    tl.fromTo(heads, { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0);
    tl.to(heads, { opacity: 0, duration: 0.07 }, 0.93);
    tl.fromTo(figure.querySelectorAll('.plot__curve, .plot__target'), { clipPath: 'inset(-5% 100% -5% 0%)' }, { clipPath: 'inset(-5% 0% -5% 0%)', duration: 1 }, 0);
    figure.querySelectorAll('[data-x]').forEach(function (el) {
      const at = Math.min(0.95, parseFloat(el.dataset.x));
      if (el.classList.contains('plot__dot')) tl.fromTo(el, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.05, ease: 'back.out(2.5)' }, at);
      else tl.fromTo(el, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.05 }, at);
    });
  });
})();
