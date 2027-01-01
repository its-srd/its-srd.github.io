/* Home page: the flow lines over Education and the climbing line over Achievements. */
(function () {
  'use strict';

  const moving = document.documentElement.classList.contains('has-motion');
  const mix = function (a, b, t) { return a + (b - a) * t; };
  const ramp = function (v, a, b) { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  /* Calls back on every frame while the element is on screen. */
  function whileSeen(el, run) {
    let seen = false, last = 0;
    const frame = function (now) { if (!seen) return; run(Math.max(0, Math.min(0.05, (now - last) / 1000))); last = now; requestAnimationFrame(frame); };
    new IntersectionObserver(function (e) { const was = seen; seen = e[e.length - 1].isIntersecting; if (seen && !was) { last = performance.now(); requestAnimationFrame(frame); } }, { rootMargin: '-5% 0px' }).observe(el);
  }

  /* Education: smoke through a wind tunnel contraction. The lines wander a little where the flow is slow,
     and run straight, fast and bright once it has been squeezed. */
  const sketch = document.querySelector('.contraction__flow');
  if (sketch) {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    canvas.className = 'contraction__flow'; canvas.setAttribute('aria-hidden', 'true');
    sketch.replaceWith(canvas);
    const LINES = 11, packets = [];
    let W = 0, H = 0, time = 0, front = moving ? 0 : 1.2;
    const spread = function (x) { return mix(72, 15, ramp(x, 0.42, 0.7)); };
    const yAt = function (u, x) {
      const s = spread(x), loose = 1 - ramp(x, 0.38, 0.66);
      return (80 + u * s + loose * (1.7 * Math.sin(x * 13 - time * 0.9 + u * 5) + 1.1 * Math.sin(x * 29 - time * 1.5 + u * 11))) / 160 * H;
    };
    for (let i = 0; i < 60; i++) packets.push({ u: (i % LINES) / (LINES - 1) * 2 - 1, x: (i * 0.618) % 1.1, rate: 0.85 + (i * 7 % 10) / 33 });
    const tint = function (x, a) { const k = ramp(x, 0.44, 0.72); return 'rgba(' + Math.round(mix(214, 236, k)) + ',' + Math.round(mix(228, 166, k)) + ',' + Math.round(mix(236, 98, k)) + ',' + a.toFixed(3) + ')'; };
    const along = function (a) { const g = ctx.createLinearGradient(0, 0, W, 0); for (let i = 0; i <= 10; i++) { const x = i / 10; g.addColorStop(x, tint(x, a * mix(0.26, 0.6, ramp(x, 0.42, 0.74)) * (1 - ramp(x, front - 0.12, front)))); } return g; };
    const draw = function () {
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      const wide = along(0.1), fine = along(moving ? 1 : 1.6);
      for (let i = 0; i < LINES; i++) {
        const u = i / (LINES - 1) * 2 - 1;
        ctx.beginPath(); for (let x = 0; x < 0.705; x += 0.01) ctx.lineTo(x * W, yAt(u, x)); ctx.lineTo(W, yAt(u, 1));
        ctx.strokeStyle = wide; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = fine; ctx.lineWidth = 0.9; ctx.stroke();
      }
      if (!moving) return;
      packets.forEach(function (p) {
        const v = 6 / spread(p.x), tail = Math.max(0, p.x - Math.min(0.16, v * 0.34)), head = Math.min(1, p.x), a = (1 - ramp(p.x, front - 0.1, front)) * (1 - ramp(p.x, 1, 1.1));
        if (a < 0.01 || head <= tail) return;
        ctx.beginPath(); if (tail > 0.7) { ctx.moveTo(tail * W, yAt(p.u, tail)); ctx.lineTo(head * W, yAt(p.u, head)); } else for (let k = 0; k <= 8; k++) { const x = mix(tail, head, k / 8); ctx.lineTo(x * W, yAt(p.u, x)); }
        const g = ctx.createLinearGradient(tail * W, 0, head * W + 0.1, 0); g.addColorStop(0, tint(p.x, 0)); g.addColorStop(1, tint(p.x, a * 0.9));
        ctx.strokeStyle = g; ctx.lineWidth = 1.9; ctx.stroke();
      });
    };
    const size = function () {
      const box = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!box.width || (Math.abs(box.width - W) < 1 && Math.abs(box.height - H) < 1)) return;
      W = box.width; H = box.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    };
    size(); new ResizeObserver(size).observe(canvas);
    if (moving) whileSeen(canvas, function (dt) {
      time += dt;
      if (canvas.getBoundingClientRect().top < window.innerHeight * 0.86) front = Math.min(1.2, front + dt * (0.34 + front * 0.5));
      packets.forEach(function (p) { p.x += dt * 6 / spread(p.x) * p.rate; if (p.x > 1.1) p.x = -0.02; });
      draw();
    });
  }

  /* Achievements: the line climbs through each result with the scroll, and a light then keeps running
     along the part that has been drawn. */
  const climb = document.querySelector('.climb');
  if (!climb) return;
  const line = climb.querySelector('.climb__line path');
  [14, 9, 5].forEach(function (width) {
    const glow = line.cloneNode(true);
    glow.classList.add('climb__glow'); glow.style.strokeWidth = width + 'px'; line.before(glow);
  });
  if (!moving) return;
  const spark = document.createElement('i');
  spark.className = 'climb__spark'; spark.setAttribute('aria-hidden', 'true'); climb.appendChild(spark);
  const points = climb.querySelectorAll('.climb__point'), drawn = { to: 0 };
  const tl = gsap.timeline({
    scrollTrigger: { trigger: climb, start: 'top 85%', end: 'top 42%', scrub: window.innerWidth < 860 ? 0.25 : 0.6 },
    defaults: { ease: 'none' }
  });
  tl.fromTo('.climb__line', { clipPath: 'inset(-12% 100% -12% 0)' }, { clipPath: 'inset(-12% 27% -12% -1%)', duration: 1 }, 0);
  tl.fromTo(drawn, { to: 0 }, { to: 1, duration: 1 }, 0);
  [0, 0.5, 0.9].forEach(function (at, i) {
    tl.fromTo(points[i], { opacity: 0, '--pop': 0 }, { opacity: 1, '--pop': 1, duration: 0.14, ease: 'back.out(2)' }, at);
    tl.fromTo(points[i].children, { y: 14 }, { y: 0, duration: 0.18, stagger: 0.03, ease: 'power2.out' }, at);
  });
  let t = 0;
  whileSeen(climb, function (dt) {
    t = (t + dt / 4.2) % 1;
    const k = Math.min(1, t / 0.78), w = climb.clientWidth, h = climb.clientHeight;
    let x, y;
    if (k < 0.5) { x = mix(4, 400, k * 2); y = 220; } else {
      const s = (k - 0.5) * 2, u = 1 - s;
      x = u * u * u * 400 + 3 * u * u * s * 540 + 3 * u * s * s * 560 + s * s * s * 720; y = u * u * u * 220 + 3 * u * u * s * 220 + 3 * u * s * s * 40 + s * s * s * 40;
    }
    spark.style.transform = 'translate(' + (x / 1000 * w).toFixed(1) + 'px,' + (y / 400 * h).toFixed(1) + 'px)';
    spark.style.opacity = (Math.min(1, k * 8) * (1 - ramp(t, 0.74, 0.8)) * (x / 730 < drawn.to ? 1 : 0)).toFixed(3);
  });
})();
