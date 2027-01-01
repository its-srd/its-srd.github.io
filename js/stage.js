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

/* On a phone the names of the parts stand in plain strips above and below the picture, never on it.
   Each row is a list of names from left to right: { el, alpha, x, mark } where x is where it would like
   to be centred and mark is the point a fine line runs to. Names in a row push each other aside. */
window.nameRows = function () {
  'use strict';
  const places = new Map(), widths = new Map(), still = !document.documentElement.classList.contains('has-motion');
  let last = 0;
  const forget = function () { widths.clear(); };
  window.addEventListener('resize', forget);
  if (document.fonts) document.fonts.ready.then(forget);
  const wide = function (el) { if (!widths.get(el)) widths.set(el, el.offsetWidth); return widths.get(el); };
  return function (ctx, width, dpr, rows) {
    const now = performance.now(), ease = still || now - last > 300 ? 1 : 1 - Math.exp((last - now) / 90);
    last = now;
    rows.forEach(function (row) {
      row.names.forEach(function (n) { if (n.alpha < 0.02) { n.el.style.opacity = 0; places.delete(n.el); } });
      const list = row.names.filter(function (n) { return n.alpha >= 0.02; });
      let edge = 10;
      list.forEach(function (n) { n.w = wide(n.el); n.left = Math.max(edge, n.x - n.w / 2); edge = n.left + n.w + 6; });
      edge = width - 10;
      for (let i = list.length - 1; i >= 0; i--) { const n = list[i]; n.left = Math.min(n.left, edge - n.w); edge = n.left - 6; }
      edge = 0;
      list.forEach(function (n) {
        const was = places.get(n.el);
        let left = was === undefined ? n.left : was + (n.left - was) * ease;
        /* While they slide apart they still never touch. */
        left = Math.max(left, edge); edge = left + n.w + 4;
        places.set(n.el, left);
        n.el.style.transform = 'translate(' + left.toFixed(1) + 'px,' + row.y.toFixed(1) + 'px) translateY(-50%)';
        n.el.style.opacity = n.alpha.toFixed(3);
        if (!n.mark) return;
        const mx = n.mark[0], my = n.mark[1], sx = Math.min(Math.max(mx, left + 12), left + n.w - 12), sy = row.y + (my > row.y ? 11 : -11);
        if (Math.abs(my - row.y) < 18) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = n.alpha; ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = 1;
        const line = ctx.createLinearGradient(sx, sy, mx, my + 0.01);
        line.addColorStop(0, 'rgba(230,236,238,0.45)'); line.addColorStop(1, 'rgba(230,236,238,0.95)');
        ctx.strokeStyle = line; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(mx, my); ctx.stroke();
        ctx.fillStyle = '#E6ECEE'; ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, 7); ctx.fill();
        ctx.globalAlpha = 1;
      });
    });
  };
};
