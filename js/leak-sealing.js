/* Leak sealing sketch. The drawing in the page is the finished picture, so it is complete without
   motion. Here the scroll plays it: pieces sink in water, the gel carries them, the hole fills from
   the sand side down, then smaller pieces close the gaps. */
(function () {
  'use strict';

  const stage = document.querySelector('.stage--leak');
  if (!stage || !document.documentElement.classList.contains('has-motion')) return;
  const all = function (selector) { return gsap.utils.toArray(stage.querySelectorAll(selector)); };

  buildStage(stage, function (tl, pos) {
    /* Plain water: the pieces sink to the bottom of the pipe, then make way for the gel. */
    tl.fromTo('.leak__sink', { opacity: 0 }, { opacity: 1, duration: 0.02 }, pos(0.18));
    all('.leak__sink circle').forEach(function (piece, i) {
      const drop = 496 - parseFloat(piece.getAttribute('cy'));
      tl.fromTo(piece, { x: 0, y: 0 }, { x: 40, y: drop, duration: 0.09, ease: 'power1.in' }, pos(0.185 + i * 0.003));
    });
    tl.to('.leak__sink', { opacity: 0, duration: 0.02 }, pos(0.3));

    /* Gel: the same pieces stay up and travel along the pipe. */
    tl.fromTo('.leak__gel', { opacity: 0 }, { opacity: 1, duration: 0.03 }, pos(0.3));
    tl.fromTo('.leak__flow', { opacity: 0 }, { opacity: 1, duration: 0.03 }, pos(0.31));
    tl.fromTo('.leak__flow', { x: -680 }, { x: 0, duration: 0.69 }, pos(0.31));

    /* The hole fills from the sand side down: the pieces nearest the sand arrive first. */
    const pieces = all('.leak__big circle').sort(function (a, b) { return a.getAttribute('cy') - b.getAttribute('cy'); });
    pieces.forEach(function (piece, i) {
      const at = pos(0.44 + 0.22 * i / pieces.length);
      const mouth = 262 - parseFloat(piece.getAttribute('cy'));
      tl.fromTo(piece, { opacity: 0 }, { opacity: 1, duration: 0.01 }, at);
      tl.fromTo(piece, { x: -130 - i % 4 * 25, y: mouth + 40 + i % 5 * 22 }, { x: 0, y: mouth, duration: 0.035 }, at);
      tl.to(piece, { y: 0, duration: 0.03 }, at + 0.035);
    });

    /* Smaller pieces close the gaps, again from the sand side down. */
    all('.leak__small circle').sort(function (a, b) { return a.getAttribute('cy') - b.getAttribute('cy'); })
      .forEach(function (piece, i, list) {
        tl.fromTo(piece, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.03 }, pos(0.77 + 0.15 * i / list.length));
      });
  });
})();
