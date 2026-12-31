/* Scroll figures: every part in a stage carries data-at, its moment in the scroll from 0 to 1.
   The parts of the first scene draw while the figure is still coming up the screen, so it never
   arrives empty, and the rest follow once it is pinned. A page can add its own steps through the
   optional callback, which also receives the function that turns a moment into a timeline position. */
window.buildStage = function (stage, extend) {
  'use strict';

  if (!document.documentElement.classList.contains('has-motion')) return;
  const phone = window.innerWidth < 860;
  const RISE = 0.6;
  const firstStep = stage.querySelector('.stage__step');
  const firstScene = firstStep ? parseFloat(firstStep.dataset.to) : 0;
  /* Share of the timeline spent coming up the screen, against the pinned part, which counts as 1. */
  const lead = RISE / Math.max(0.5, stage.offsetHeight / window.innerHeight - 1);
  const pos = function (at) { return at < firstScene ? at / firstScene * lead * 0.85 : lead + at; };

  const line = document.createElement('div');
  line.className = 'stage__progress';
  line.setAttribute('aria-hidden', 'true');
  line.appendChild(document.createElement('span'));
  stage.querySelector('.stage__pin').appendChild(line);

  const tl = gsap.timeline({
    /* On phones it stays close behind the finger. */
    scrollTrigger: { trigger: stage, start: 'top ' + RISE * 100 + '%', end: 'bottom bottom', scrub: phone ? 0.25 : 0.6 },
    defaults: { ease: 'none' }
  });
  tl.fromTo(line.firstChild, { scaleX: 0 }, { scaleX: 1, duration: 1 }, lead);
  stage.querySelectorAll('[data-at]').forEach(function (el) {
    const at = pos(parseFloat(el.dataset.at));
    const dur = parseFloat(el.dataset.dur || 0.07);
    if (el.classList.contains('draw')) {
      tl.fromTo(el, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, ease: 'power1.inOut' }, at);
    } else if (el.classList.contains('grow')) {
      tl.fromTo(el, { scaleY: 0, opacity: 0, transformOrigin: '50% 100%' }, { scaleY: 1, opacity: 1, duration: dur, ease: 'power2.out' }, at);
    } else {
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: dur }, at);
    }
  });
  stage.querySelectorAll('.stage__step').forEach(function (step) {
    const from = parseFloat(step.dataset.from);
    const to = parseFloat(step.dataset.to);
    if (from > 0) tl.fromTo(step, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.05, ease: 'power1.out' }, lead + from);
    /* Gone before the next caption starts 0.02 later, so two never overlap. */
    if (to < 1) tl.to(step, { opacity: 0, y: -10, duration: 0.02 }, lead + to);
  });
  if (extend) extend(tl, pos);
  tl.to({}, { duration: 0.001 }, lead + 1);
};
