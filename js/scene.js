/* Lit scroll scenes: what the canvas scenes on the project pages share. A scene gives its own drawing
   and movement; this file looks after the canvas size, the camera, the names, the materials and the
   loop. The scroll only chooses the chapter and the camera, so motion carries on when it stops. */
(function () {
  'use strict';

  const TUNNEL = '10,20,27';
  /* A phone, held either way up. */
  const small = function () { return window.innerWidth < 860 || window.innerHeight < 500; };
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const ramp = function (v, a, b) { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = function (a, b, t) { return a + (b - a) * t; };
  const rgba = function (c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a < 0 ? 0 : a).toFixed(3) + ')'; };
  const blend = function (a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(mix(a[i], b[i], t)); }); };
  let seed = 11;
  const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const between = function (a, b) { return a + (b - a) * rnd(); };
  const make = function (w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  /* A gradient from stops of [place, colour]. */
  const stops = function (g, list) { list.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; };

  /* A soft, uneven puff of gas in one colour. */
  function puff(colour, size) {
    const c = make(size, size), g = c.getContext('2d'), m = size / 2;
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.283, d = Math.pow(rnd(), 0.7) * m * 0.52, r = between(0.16, 0.44) * m;
      const x = m + Math.cos(a) * d, y = m + Math.sin(a) * d;
      g.fillStyle = stops(g.createRadialGradient(x, y, 0, x, y, r), [[0, rgba(colour, 0.2)], [0.5, rgba(colour, 0.08)], [1, rgba(colour, 0)]]);
      g.fillRect(0, 0, size, size);
    }
    return c;
  }

  /* Points along a cubic curve. */
  function curve(c, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      pts.push([0, 1].map(function (d) { return k[0] * c[0][d] + k[1] * c[1][d] + k[2] * c[2][d] + k[3] * c[3][d]; }));
    }
    return pts;
  }

  /* A machined face: an even metal tone, fine tool marks and grain, inside the given path. */
  function metal(g, path, box, tone, options) {
    const o = options || {}, x0 = box[0], y0 = box[1], w = box[2], h = box[3];
    g.save(); g.clip(path);
    const m = g.createLinearGradient(0, y0, 0, y0 + h);
    tone.forEach(function (c, i) { m.addColorStop(i / (tone.length - 1), c); });
    g.fillStyle = m; g.fillRect(x0, y0, w, h);
    if (o.cast) {
      for (let i = 0; i < w * h * 0.05; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.09)';
        g.beginPath(); g.arc(between(x0, x0 + w), between(y0, y0 + h), between(0.2, 0.75), 0, 7); g.fill();
      }
    } else {
      g.lineWidth = 0.5;
      for (let x = x0 - h; x < x0 + w; x += 2.6) {
        g.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,' + between(0.015, 0.06).toFixed(3) + ')' : 'rgba(0,0,0,' + between(0.03, 0.12).toFixed(3) + ')';
        g.beginPath(); g.moveTo(x, y0 + h); g.lineTo(x + h, y0); g.stroke();
      }
    }
    g.restore();
  }

  /* The far side of a round bore, seen through the cut: bright where it faces the light. */
  function bore(g, radius, axis, x0, x1, tone, upright) {
    const strip = make(1, 128), s = strip.getContext('2d');
    s.fillStyle = stops(s.createLinearGradient(0, 0, 0, 128), tone); s.fillRect(0, 0, 1, 128);
    for (let x = x0; x < x1; x += 1.5) {
      const r = typeof radius === 'function' ? radius(x) : radius;
      g.globalAlpha = 1;
      if (upright) { g.save(); g.translate(axis, x); g.rotate(-Math.PI / 2); g.drawImage(strip, -1.8, -r, 1.8, r * 2); g.restore(); } else g.drawImage(strip, x, axis - r, 1.8, r * 2);
      g.globalAlpha = rnd() * 0.045; g.fillStyle = rnd() > 0.5 ? '#fff' : '#000';
      if (upright) g.fillRect(axis - r, x, r * 2, 1.5); else g.fillRect(x, axis - r, 1.5, r * 2);
    }
    g.globalAlpha = 1;
  }

  /* A steel bolt through a flange, lying along x. Upright bolts are turned first. */
  function bolt(g, x, y, length, upright) {
    g.save(); g.translate(x, y); if (upright) g.rotate(Math.PI / 2);
    const round = function (x0, w, h) {
      g.fillStyle = stops(g.createLinearGradient(0, -h / 2, 0, h / 2), [[0, '#4C5C66'], [0.25, '#C4D2DA'], [0.5, '#7C8E99'], [1, '#1A252C']]);
      g.fillRect(x0, -h / 2, w, h);
      g.strokeStyle = 'rgba(5,11,16,0.7)'; g.lineWidth = 0.5; g.strokeRect(x0, -h / 2, w, h);
    };
    round(-length / 2 - 11, length + 22, 5);
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(5,11,16,0.4)'; g.fillRect(length / 2 + 7.6 + i * 0.9, -2.5, 0.35, 5); }
    round(-length / 2 - 6.5, 6.5, 10.5); round(length / 2, 6.5, 10.5);
    g.restore();
  }

  /* Many fine lines at once. They are sorted into a few strengths and each strength is drawn in one go. */
  function strands(ctx, colour) {
    const sets = [];
    return {
      add: function (alpha) { const i = Math.min(7, Math.floor(alpha * 8)); return sets[i] || (sets[i] = new Path2D()); },
      draw: function () { sets.forEach(function (set, i) { ctx.strokeStyle = rgba(colour, (i + 0.5) / 8); ctx.stroke(set); }); }
    };
  }

  window.sceneKit = { strands: strands, TUNNEL: TUNNEL, clamp: clamp, ramp: ramp, mix: mix, rgba: rgba, blend: blend, rnd: rnd, between: between, make: make, stops: stops, puff: puff, curve: curve, metal: metal, bore: bore, bolt: bolt };

  /* scene.camera   moments as [p, x, y, width in view, width in view on a phone, least height in view], all in the scene's own units
     scene.paint    draws the still layers, called when the size changes
     scene.step     moves things on by dt seconds, given the scroll p from 0 to 1
     scene.draw     draws one frame
     scene.names    places the names with view.put
     scene.strips   on a phone, which names stand above and below the picture, as { above: [[...]], below: [[...], [...]] },
                    nearest the picture first */
  window.litScene = function (stage, scene) {
    const canvas = stage && stage.querySelector('.scene__canvas');
    const ctx = canvas && canvas.getContext('2d');
    if (!ctx) return;
    const moving = document.documentElement.classList.contains('has-motion');
    const scroll = { p: moving ? 0 : 1 };
    const view = { ctx: ctx, moving: moving, phone: small(), W: 0, H: 0, top: 0, bottom: 0, dpr: 1, s: 1, x: 0, y: 0, p: scroll.p };
    let shade = null, last = 0, visible = false, wait = 0;
    const layers = [];

    view.sx = function (x) { return view.W / 2 + (x - view.x) * view.s; };
    view.sy = function (y) { return (view.top + view.bottom) / 2 + (y - view.y) * view.s; };
    /* Drawing in the scene's own units, or in plain screen pixels. */
    view.world = function () { const k = view.s * view.dpr; ctx.setTransform(k, 0, 0, k, canvas.width / 2 - view.x * k, (view.top + view.bottom) / 2 * view.dpr - view.y * k); };
    view.screen = function () { ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); };
    /* A still layer covering x, y, w, h, sharp enough for the closest the camera gets. */
    view.layer = function (x, y, w, h, limit) {
      let near = 0;
      scene.camera.forEach(function (c) { near = Math.max(near, view.W / c[view.phone ? 4 : 3]); });
      const k = Math.min(near * view.dpr, Math.min(limit || 3400, view.phone ? 2400 : 3400) / w), c = make(w * k, h * k), g = c.getContext('2d', { willReadFrequently: true });
      let ready = null;
      g.setTransform(k, 0, 0, k, -x * k, -y * k);
      /* Painted by the processor, then handed to the graphics chip once as a finished picture: thousands of
         fine strokes sent there one by one would hold up the whole page. */
      layers.push(function () { c.width = c.height = 1; if (ready) ready.width = ready.height = 1; });
      return { g: g, show: function (to) {
        if (!ready) { ready = make(c.width, c.height); ready.getContext('2d').drawImage(c, 0, 0); c.width = c.height = 1; }
        (to || ctx).drawImage(ready, x, y, ready.width / k, ready.height / k);
      } };
    };

    const names = {};
    stage.querySelectorAll('[data-name]').forEach(function (el) { names[el.dataset.name] = { el: el, w: 0 }; });
    /* A name at a screen position, kept inside the picture and out from under the menu. Given a point to
       mark, a fine line joins the two. side: 0 starts at x, 0.5 is centred on it, 1 ends at it. */
    view.put = function (name, x, y, alpha, side, mark) {
      const n = names[name];
      if (view.strips) { n.ask = { el: n.el, alpha: alpha, x: mark ? mark[0] : x + (n.w = n.w || n.el.offsetWidth) * (0.5 - (side || 0)), mark: mark }; return; }
      if (!n.w) n.w = n.el.offsetWidth;
      const left = clamp(x - n.w * (side || 0), 10, view.W - n.w - 10), top = clamp(y, view.moving ? (view.phone ? 86 : 120) : 16, view.H - 16);
      n.el.style.transform = 'translate(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px) translateY(-50%)';
      n.el.style.opacity = alpha.toFixed(3);
      if (!mark || alpha < 0.01) return;
      const mx = mark[0], my = mark[1], sx = clamp(mx, left + 12, left + n.w - 12), sy = top + (my > top ? 12 : -12);
      if (Math.abs(my - top) < 22) return;
      view.screen();
      ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = 1;
      ctx.strokeStyle = stops(ctx.createLinearGradient(sx, sy, mx, my + 0.01), [[0, 'rgba(230,236,238,0.35)'], [1, 'rgba(230,236,238,0.95)']]);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(mx, my); ctx.stroke();
      ctx.fillStyle = '#E6ECEE'; ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    };

    /* On a phone: every name into its row, clear of the picture. */
    const arrange = window.nameRows(), ROW = 28;
    function standNames() {
      const rows = [], row = function (y, list) { rows.push({ y: y, names: list.map(function (k) { return names[k].ask; }).filter(Boolean) }); };
      scene.strips.above.forEach(function (list, i) { row(view.top - 20 - i * ROW, list); });
      scene.strips.below.forEach(function (list, i) { row(view.bottom + 18 + i * ROW, list); });
      arrange(ctx, view.W, view.dpr, rows);
    }

    /* Between the strips there is little height, so the camera stands back until the subject fits. */
    const least = function (c) { return Math.max(c[5] || 1, view.strips ? c[4] * 0.6 : 1); };
    function aim() {
      const c = scene.camera, w = view.phone ? 4 : 3, p = view.p = scroll.p;
      let i = 0; while (i < c.length - 2 && p > c[i + 1][0]) i++;
      const a = c[i], b = c[i + 1], t = ramp(p, a[0], b[0]), still = scene.still;
      if (!moving && still) { view.x = still[0]; view.y = still[1]; view.s = Math.min(view.W / still[view.phone ? 3 : 2], (view.bottom - view.top) / (still[4] || 1)); return; }
      view.x = mix(a[1], b[1], t); view.y = mix(a[2], b[2], t);
      /* Zoom evenly, as a lens does. */
      view.s = Math.min(view.W / Math.exp(mix(Math.log(a[w]), Math.log(b[w]), t)), (view.bottom - view.top) / mix(least(a), least(b), t));
      /* On a short window, the top of the subject stays below the menu. */
      if (scene.top !== undefined) view.y -= Math.max(0, (view.phone ? view.top + (view.strips ? 30 : 100) : 150) - view.sy(scene.top)) / view.s;
    }

    function resize() {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return false;
      view.W = box.width; view.H = box.height;
      view.phone = small();
      view.strips = view.phone && scene.strips;
      view.top = view.strips ? (moving ? (window.innerHeight < 500 ? 52 : 86) : 4) + 32 * scene.strips.above.length : 0;
      view.bottom = view.H - (view.strips ? 4 + ROW * scene.strips.below.length : 0);
      view.dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2400000 / (view.W * view.H)));
      canvas.width = Math.round(view.W * view.dpr); canvas.height = Math.round(view.H * view.dpr);
      Object.keys(names).forEach(function (k) { names[k].w = 0; });
      seed = 29;
      layers.splice(0).forEach(function (release) { release(); });
      scene.paint(view);
      /* The picture falls away into the page on every side. */
      shade = make(canvas.width, canvas.height);
      const g = shade.getContext('2d'), w = shade.width, h = shade.height;
      const fade = function (x1, y1, list) {
        g.fillStyle = stops(g.createLinearGradient(0, 0, x1, y1), list.map(function (s) { return [s[0], 'rgba(' + TUNNEL + ',' + s[1] + ')']; }));
        g.fillRect(0, 0, w, h);
      };
      if (view.strips) { const a = view.top / view.H, b = view.bottom / view.H; fade(0, h, [[0, 1], [a, 1], [a + 0.07, 0], [b - 0.08, 0], [b, 1], [1, 1]]); }
      else fade(0, h, scene.fade || [[0, 1], [0.1, 0.6], [0.22, 0], [0.86, 0], [0.96, 0.75], [1, 1]]);
      if (view.phone) fade(w, 0, [[0, 0.5], [0.16, 0], [0.84, 0], [1, 0.5]]);
      else fade(w, 0, [[0, 0.92], [0.06, 0.4], [0.16, 0], [0.84, 0], [0.94, 0.4], [1, 0.92]]);
      return true;
    }

    function draw() {
      if (!shade) return;
      aim();
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgb(' + TUNNEL + ')'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      view.world();
      scene.draw(view);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(shade, 0, 0);
      scene.names(view);
      if (view.strips) standNames();
    }
    /* Arriving from elsewhere on the page: be where the scroll says at once. */
    function settle() { aim(); for (let i = 0; i < 90; i++) scene.step(0.05, scroll.p, view); }

    /* Only when the size has really changed, and has stopped changing: the first call reports the size already drawn. */
    new ResizeObserver(function () {
      const box = canvas.getBoundingClientRect();
      if (Math.abs(box.width - view.W) < 1 && Math.abs(box.height - view.H) < 1) return;
      clearTimeout(wait);
      wait = setTimeout(function () { if (resize()) draw(); }, shade ? 140 : 0);
    }).observe(canvas);
    resize(); settle(); draw();
    if (document.fonts) document.fonts.ready.then(function () { Object.keys(names).forEach(function (k) { names[k].w = 0; }); draw(); });
    if (!moving) return draw;

    function frame(now) {
      if (!visible) return;
      /* The first frame can carry a time from just before the start, so never step backwards. */
      const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
      scene.step(dt, scroll.p, view);
      draw();
      requestAnimationFrame(frame);
    }
    /* Runs only while properly on screen, not for a sliver at the edge: frames drawn out of sight pile up and then arrive as one long pause. */
    new IntersectionObserver(function (entries) {
      const was = visible;
      visible = entries[entries.length - 1].isIntersecting;
      if (visible && !was) { settle(); last = performance.now(); requestAnimationFrame(frame); }
    }, { rootMargin: '-5% 0px' }).observe(canvas);

    buildStage(stage, function (tl, pos) {
      tl.fromTo(scroll, { p: 0 }, { p: 1, duration: 1 }, pos(0.9) - 0.9);
    });
    return draw;
  };
})();
