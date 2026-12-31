/* Result charts: the axes stand still and the curves draw in from left to right as the chart
   comes up the screen. Marks with data-x (0 to 1 across the chart) appear as the curve reaches them.
   Without motion the charts are simply complete. */
(function () {
  'use strict';

  if (!document.documentElement.classList.contains('has-motion')) return;
  const phone = window.innerWidth < 860;

  document.querySelectorAll('[data-plot]').forEach(function (figure) {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: figure, start: 'top 78%', end: 'top 22%', scrub: phone ? 0.25 : 0.6 },
      defaults: { ease: 'none' }
    });
    tl.fromTo(figure.querySelectorAll('.plot__curve'), { clipPath: 'inset(-5% 100% -5% 0%)' }, { clipPath: 'inset(-5% 0% -5% 0%)', duration: 1 }, 0);
    figure.querySelectorAll('[data-x]').forEach(function (el) {
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.05 }, Math.min(0.95, parseFloat(el.dataset.x)));
    });
  });
})();
