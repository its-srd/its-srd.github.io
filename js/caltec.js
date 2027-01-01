/* Caltec page: a water driven surface jet pump cut in half, in cast iron and brass. Water runs in, the
   nozzle turns it into a fast jet, and the gas it drags in breaks up into bubbles along the mixing tube.
   A generic shape and an illustration, not a simulation result.
   Units are the scene's own, with the flow running left to right along y = 230. */
(function () {
  'use strict';

  const stage = document.querySelector('.stage--jet');
  if (!stage) return;
  const K = window.sceneKit, clamp = K.clamp, ramp = K.ramp, mix = K.mix, rnd = K.rnd, between = K.between;
  const AXIS = 230, SEAT = 200, TIP = 334, TUBE = 442, FULL = 545, END = 1140, LEFT = -420, RIGHT = 1420, TOP = -330;
  const GAS = [240, 184, 122];

  /* Half height of the passage: pipe, rounded suction chamber, mixing tube, diffuser. */
  function passage(x) {
    if (x < SEAT) return 30;
    if (x < 250) return 30 + 36 * Math.sqrt(1 - Math.pow((250 - x) / 50, 2));
    if (x < 318) return 66;
    if (x < TUBE) return mix(66, 18, ramp(x, 318, TUBE));
    if (x < 630) return 18;
    if (x < 910) return mix(18, 46, (x - 630) / 280);
    return 46;
  }
  /* Half height of the water: pipe, nozzle, jet, then the whole tube. */
  function water(x) {
    if (x < SEAT) return 30;
    if (x < TIP) return mix(30, 7, Math.pow(ramp(x, SEAT - 6, TIP + 4), 0.9));
    if (x < 400) return mix(7, 8.6, (x - TIP) / 66);
    return mix(8.6, passage(x), ramp(x, 400, FULL));
  }
  const speed = function (x) { return 105 * Math.pow(30 / Math.max(water(x), 8), 0.85); };

  const LANES = [[242, 180, 214], [254, 176, 216], [266, 174, 218], [280, 176, 220], [292, 180, 222]].map(function (l) {
    return K.curve([[l[0], -140], [l[0], l[1]], [l[0] + 84, l[1] + 10], [TUBE, l[2]]], 60);
  }).concat([[236, 300, 246], [262, 296, 243], [290, 284, 240]].map(function (l) {
    return K.curve([[l[0] + 6, 184], [l[0] - 26, l[1]], [360, l[1]], [TUBE, l[2]]], 60);
  }));

  const haze = [0, 1, 2, 3].map(function () { return K.puff(GAS, 96); });
  const foam = [0, 1, 2].map(function () { return K.puff([190, 226, 238], 96); });
  /* A gas bubble in water: nearly clear in the middle, a dark rim, and light caught on both sides. */
  function bubble(dim) {
    const c = K.make(64, 64), g = c.getContext('2d');
    g.beginPath(); g.arc(32, 32, 30, 0, 7); g.clip();
    g.fillStyle = K.stops(g.createRadialGradient(32, 32, 4, 32, 32, 30), [[0, 'rgba(255,226,186,0.34)'], [0.55, 'rgba(246,206,156,0.3)'], [0.8, 'rgba(120,110,100,0.55)'], [0.93, 'rgba(14,40,58,0.85)'], [1, 'rgba(10,40,60,0.25)']]);
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = K.stops(g.createRadialGradient(40, 44, 3, 40, 44, 18), [[0, 'rgba(255,238,210,0.75)'], [1, 'rgba(255,238,210,0)']]); g.fillRect(0, 0, 64, 64);
    g.fillStyle = K.stops(g.createRadialGradient(22, 19, 1, 22, 19, 9), [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, 64, 64);
    if (dim) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(18,70,98,' + dim + ')'; g.fillRect(0, 0, 64, 64); }
    return c;
  }
  /* The shading of a column of water from top to bottom, clear and then full of fine bubbles. */
  const column = function (list) { const c = K.make(1, 96), g = c.getContext('2d'); g.fillStyle = K.stops(g.createLinearGradient(0, 0, 0, 96), list); g.fillRect(0, 0, 1, 96); return c; };
  const clear = column([[0, '#0A3A58'], [0.07, '#1B6C96'], [0.2, '#48AEDA'], [0.3, '#8BDCF6'], [0.38, '#4CB4E0'], [0.58, '#1F7CAE'], [0.84, '#0E4C74'], [0.94, '#1C6C96'], [1, '#08304A']]);
  const milky = column([[0, '#1C4656'], [0.1, '#3F7F95'], [0.3, '#93C6D2'], [0.42, '#7DB4C2'], [0.7, '#45808F'], [0.92, '#2A5E70'], [1, '#153A48']]);
  const near = bubble(0), far = bubble(0.5);

  /* ---- Cast iron and brass ---- */
  let back = null, front = null;
  const body = new Path2D('M' + LEFT + ' 184H150C176 184 180 148 212 144C218 143 222 140 222 132V' + TOP + 'H312V132C312 142 318 145 328 146C380 152 404 192 448 194H636L910 166H' + RIGHT + 'V294H910L636 266H448C404 268 376 316 306 316H240C186 316 176 276 150 276H' + LEFT + 'Z');
  const flanges = new Path2D('M8 136h20v188h-20zM30 136h20v188h-20zM900 132h20v196h-20zM922 132h20v196h-20zM190 34h154v19h-154zM190 55h154v19h-154z');
  const nozzle = [-1, 1].map(function (s) {
    const n = new Path2D(); n.moveTo(SEAT - 6, AXIS + s * 30);
    for (let x = SEAT - 6; x <= TIP; x += 2) n.lineTo(x, AXIS + s * water(x));
    n.lineTo(TIP, AXIS + s * 9.5);
    for (let x = TIP; x >= 222; x -= 2) n.lineTo(x, AXIS + s * mix(37, 9.5, Math.pow(ramp(x, 200, TIP + 6), 0.95)));
    n.lineTo(222, AXIS + s * 50); n.lineTo(SEAT - 6, AXIS + s * 50); n.closePath(); return n;
  });
  const inside = new Path2D();
  inside.moveTo(LEFT, AXIS - 30);
  for (let x = SEAT; x <= 910; x += 2) inside.lineTo(x, AXIS - passage(x));
  inside.lineTo(RIGHT, AXIS - 46); inside.lineTo(RIGHT, AXIS + 46);
  for (let x = 910; x >= SEAT; x -= 2) inside.lineTo(x, AXIS + passage(x));
  inside.lineTo(LEFT, AXIS + 30); inside.closePath();
  inside.rect(236, TOP, 62, 172 - TOP);
  /* Everything but the inside of the nozzle, so gas drawn in passes behind it. */
  const chamber = new Path2D();
  chamber.rect(LEFT, TOP, RIGHT - LEFT, 1000);
  chamber.moveTo(SEAT, AXIS - 30);
  for (let x = SEAT; x <= TIP; x += 2) chamber.lineTo(x, AXIS - water(x));
  for (let x = TIP; x >= SEAT; x -= 2) chamber.lineTo(x, AXIS + water(x));
  chamber.closePath();

  function paint(view) {
    back = view.layer(LEFT, TOP, RIGHT - LEFT, 1000, 3200);
    front = view.layer(LEFT, TOP, RIGHT - LEFT, 1000, 3600);
    let g = back.g;
    g.fillStyle = K.stops(g.createRadialGradient(480, 190, 40, 480, 190, 620), [[0, 'rgba(46,88,92,0.42)'], [0.5, 'rgba(26,54,60,0.25)'], [1, 'rgba(' + K.TUNNEL + ',0)']]);
    g.fillRect(LEFT, TOP, RIGHT - LEFT, 1000);
    const iron = [[0, '#04080A'], [0.12, '#101B1E'], [0.3, '#3A4C50'], [0.42, '#2C3C40'], [0.7, '#101A1D'], [0.9, '#1B282B'], [1, '#040809']];
    K.bore(g, 31, 267, TOP, 176, iron, true);
    K.bore(g, passage, AXIS, LEFT, RIGHT, iron);
    g.fillStyle = K.stops(g.createLinearGradient(SEAT, 0, 430, 0), [[0, 'rgba(4,8,12,0.7)'], [0.6, 'rgba(4,8,12,0.35)'], [1, 'rgba(4,8,12,0)']]); g.fillRect(SEAT, 164, 230, 134);
    K.bore(g, water, AXIS, SEAT, TIP, [[0, '#120C05'], [0.14, '#4B3717'], [0.32, '#B08A45'], [0.5, '#5C431D'], [0.8, '#1E1508'], [1, '#0C0803']]);

    g = front.g;
    const face = ['#56706C', '#46605D', '#344A49', '#293B3B', '#35494A'];
    g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 30; g.fillStyle = '#293B3B'; g.fill(body); g.restore();
    K.metal(g, body, [LEFT, 130, RIGHT - LEFT, 196], face, { cast: true });
    K.metal(g, body, [214, TOP, 106, 462], ['#293B3B', '#385050', '#46605D'], { cast: true });
    K.metal(g, flanges, [0, 30, 950, 310], ['#67837E', '#52706B', '#3A5250', '#2C3F3F'], { cast: true });
    g.strokeStyle = 'rgba(4,9,10,0.8)'; g.lineWidth = 1.2; g.stroke(flanges);
    g.globalCompositeOperation = 'destination-out'; g.fill(inside); g.globalCompositeOperation = 'source-over';
    [[29, 152], [29, 308], [921, 147], [921, 313]].forEach(function (b) { K.bolt(g, b[0], b[1], 42); });
    [[205, 54], [329, 54]].forEach(function (b) { K.bolt(g, b[0], b[1], 40, true); });
    /* The bore is machined bright where the casting is rough. */
    g.save(); g.shadowColor = 'rgba(190,236,230,0.5)'; g.shadowBlur = 6; g.strokeStyle = 'rgba(212,236,232,0.6)'; g.lineWidth = 1.2;
    [-1, 1].forEach(function (s) {
      g.beginPath(); g.moveTo(LEFT, AXIS + s * 30); g.lineTo(SEAT, AXIS + s * 30);
      for (let x = SEAT; x <= 910; x += 2) { if (s < 0 && x > 236 && x < 299) g.moveTo(x, AXIS - passage(x)); else g.lineTo(x, AXIS + s * passage(x)); }
      g.lineTo(RIGHT, AXIS + s * 46); g.stroke();
    });
    g.beginPath(); g.moveTo(236, 165); g.lineTo(236, TOP); g.moveTo(298, 164); g.lineTo(298, TOP); g.stroke();
    g.restore();
    g.strokeStyle = 'rgba(200,226,220,0.26)'; g.lineWidth = 0.8; g.stroke(body);
    nozzle.forEach(function (n, i) {
      g.save(); g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 16; g.shadowOffsetY = 5; g.fillStyle = '#A8823C'; g.fill(n); g.restore();
      K.metal(g, n, [190, i ? 232 : 178, 150, 50], i ? ['#C79C4D', '#9A7433', '#6A4E20'] : ['#F0D08A', '#D2A855', '#9A7433']);
      g.strokeStyle = 'rgba(255,238,196,0.85)'; g.lineWidth = 0.9; g.stroke(n);
    });
  }

  /* ---- What moves ---- */
  const on = { water: 0, gas: 0, mix: 0 };
  let time = 0;
  const bubbles = [], clouds = [], streaks = [], spray = [];
  function spawn(b, anywhere) {
    b.lane = Math.floor(rnd() * LANES.length); b.at = 0; b.x = 0;
    b.r = b.tiny ? between(0.5, 1) : between(0.9, 1.9) + (rnd() < 0.16 ? between(0.8, 2) : 0);
    b.u = (LANES[b.lane][60][1] - AXIS) / 18; b.place = between(-0.9, 0.86); b.rate = between(0.88, 1.12); b.wave = between(0, 6.28);
    b.far = rnd() < 0.45; b.born = between(TUBE - 24, TUBE + 50);
    if (anywhere) { if (rnd() < 0.3) b.at = rnd(); else { b.at = null; b.x = between(TUBE, END); } }
    return b;
  }
  const along = function (s) { s.x = between(-200, END); s.u = between(-0.86, 0.86); s.rate = between(0.9, 1.1); s.w = between(0.5, 1); return s; };
  const fling = function (d) { d.x = between(TIP + 14, TUBE - 10); const side = rnd() < 0.5 ? -1 : 1; d.y = AXIS + side * 9; d.vx = between(150, 260); d.vy = side * between(8, 46); d.age = 0; d.life = between(0.15, 0.4); d.r = between(0.4, 1.3); return d; };
  (function () {
    const small = window.innerWidth < 860;
    for (let i = 0; i < (small ? 400 : 820); i++) bubbles.push(spawn({ tiny: i % 5 < 2 }, true));
    for (let i = 0; i < 46; i++) clouds.push({ lane: i % LANES.length, at: rnd(), rate: between(0.8, 1.2), spin: between(0, 6), img: i % 4 });
    for (let i = 0; i < (small ? 90 : 170); i++) streaks.push(along({}));
    for (let i = 0; i < 46; i++) { const d = fling({}); d.age = rnd() * d.life; spray.push(d); }
  })();

  const laneStep = function (b, dt) { b.at += dt * (0.2 + b.at * b.at * 0.9) * b.rate; };
  const toward = function (v, target, rate) { return v < target ? Math.min(target, v + rate) : Math.max(target, v - rate * 2); };
  function step(dt, p) {
    time += dt;
    on.water = toward(on.water, p > 0.17 ? 1 : 0, dt / 1.8);
    on.gas = toward(on.gas, p > 0.42 ? 1 : 0, dt / 1.4);
    on.mix = toward(on.mix, p > 0.575 ? 1 : 0, dt / 1.7);
    bubbles.forEach(function (b) {
      if (b.at !== null) { laneStep(b, dt * 1.5); if (b.at >= 1) { b.at = null; b.x = TUBE; } return; }
      b.x += dt * speed(b.x) * b.rate;
      if (b.x > 640) b.place = Math.max(-0.9, b.place - dt * 0.07 * b.r);
      if (b.x > END) spawn(b, false);
    });
    clouds.forEach(function (c) { laneStep(c, dt); c.spin += dt * 0.5; if (c.at >= 1) { c.at = 0; c.lane = Math.floor(rnd() * LANES.length); } });
    streaks.forEach(function (s) { s.x += dt * speed(s.x) * s.rate; if (s.x > END) { along(s); s.x = -210; } });
    spray.forEach(function (d) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.age > d.life) fling(d); });
  }
  const head = function () { return mix(-330, 1280, on.water * 0.55 + on.water * on.water * 0.45); };
  const mixed = function () { return mix(TUBE - 20, 1280, on.mix); };

  /* The edge of the jet: smooth at the nozzle, then ripples that grow until it breaks up. */
  function surface(x, side) {
    const r = water(x); if (x <= TIP) return r;
    const a = 2.3 * ramp(x, TIP, 450) * (1 - ramp(x, 490, FULL)), o = side * 1.9;
    return r + a * (0.55 * Math.sin(x * 0.19 - time * 30 + o) + 0.35 * Math.sin(x * 0.33 - time * 49 + o * 2) + 0.2 * Math.sin(x * 0.57 - time * 83 - o));
  }

  function draw(view) {
    const ctx = view.ctx;
    back.show();
    ctx.lineCap = 'round';
    if (on.gas > 0.001) {
      ctx.save(); ctx.clip(inside); ctx.globalCompositeOperation = 'lighter';
      /* Only this wash has to miss the nozzle too. The water, drawn later, covers the rest. */
      ctx.save(); ctx.clip(chamber, 'evenodd');
      ctx.fillStyle = K.stops(ctx.createLinearGradient(SEAT, 0, TUBE + 60, 0), [[0, K.rgba(GAS, 0.1 * on.gas)], [0.5, K.rgba(GAS, 0.18 * on.gas)], [1, K.rgba(GAS, 0)]]);
      ctx.fillRect(SEAT, TOP, TUBE + 60 - SEAT, 640); ctx.restore();
      clouds.forEach(function (c) {
        const q = LANES[c.lane], f = Math.min(59, Math.floor(c.at * 60)), r = mix(36, 11, ramp(c.at, 0.5, 1));
        ctx.globalAlpha = 0.36 * Math.min(1, c.at * 5) * clamp(on.gas * 2.2 - c.at * 1.2, 0, 1);
        ctx.save(); ctx.translate(q[f][0], q[f][1]); ctx.rotate(c.spin); ctx.drawImage(haze[c.img], -r, -r, r * 2, r * 2); ctx.restore();
      });
      ctx.lineWidth = Math.max(0.8, 1.1 / view.s); ctx.globalAlpha = 1;
      const drawn = K.strands(ctx, [255, 214, 164]);
      bubbles.forEach(function (b, n) {
        if (b.at === null || n % 2) return;
        const a = clamp(on.gas * 2.2 - b.at * 1.2, 0, 1) * Math.min(1, b.at * 6) * 0.7; if (a < 0.01) return;
        const q = LANES[b.lane], i = Math.floor(Math.min(0.999, b.at) * 60);
        const line = drawn.add(a), first = Math.max(0, i - 3 - Math.floor(b.at * 4));
        for (let k = first; k <= i; k++) { if (k === first) line.moveTo(q[k][0], q[k][1]); else line.lineTo(q[k][0], q[k][1]); }
      });
      drawn.draw();
      ctx.restore();
    }

    if (on.water > 0.001) {
      const reach = head(), pale = on.mix, front0 = mixed();
      ctx.save();
      /* Water as a lit round column, one slice at a time: deep at the edges, bright through the middle. */
      const half = view.W / view.s / 2 + 6, from = Math.max(-240, view.x - half), to = Math.min(reach, 1200, view.x + half);
      const slice = Math.min(2, 2.6 / view.s);
      [clear, milky].forEach(function (shading) {
        for (let x = shading === clear ? from : Math.max(from, TUBE); x < to; x += slice) {
          const m = pale * ramp(front0 - x, 0, 160) * ramp(x, TUBE, 620);
          if (shading === clear ? m >= 1 : m <= 0) continue;
          const up = surface(x, 0), down = surface(x, 1);
          ctx.globalAlpha = (1 - ramp(x, reach - 70, reach)) * (shading === clear ? 1 : m);
          ctx.drawImage(shading, x, AXIS - up, slice * 1.25, up + down);
        }
      });
      /* Mist torn off the jet, and a bright skin where it leaves the nozzle. */
      if (reach > TIP + 60) for (let i = 0; i < 30; i++) {
        const x = TIP + 24 + ((i * 47 + time * 210) % 190), r = mix(5, 13, ramp(x, TIP, 480)), o = Math.sin(i * 2.4) * water(x);
        ctx.globalAlpha = 0.34 * ramp(x, TIP + 20, 420) * (1 - ramp(x, 490, 548));
        ctx.drawImage(foam[i % 3], x - r * 2, AXIS + o - r, r * 4, r * 2);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 0.7;
      [0, 1].forEach(function (i) {
        const end = Math.min(reach, 470); if (end <= TIP) return;
        ctx.beginPath();
        for (let x = TIP; x <= end; x += 2) ctx.lineTo(x, AXIS + (i ? 1 : -1) * (surface(x, i) - 0.3));
        ctx.strokeStyle = K.stops(ctx.createLinearGradient(TIP, 0, 470, 0), [[0, 'rgba(214,244,255,0.9)'], [0.5, 'rgba(190,232,250,0.4)'], [1, 'rgba(190,232,250,0)']]); ctx.stroke();
      });
      ctx.lineWidth = Math.max(0.7, 1 / view.s);
      const quick = K.strands(ctx, [196, 236, 252]);
      streaks.forEach(function (s) {
        if (s.x > reach - 20) return;
        const v = speed(s.x), a = s.w * clamp(0.16 + v / 700, 0.2, 0.62) * (1 - 0.6 * pale * ramp(s.x, TUBE, 640));
        const line = quick.add(a);
        for (let k = 0; k <= 4; k++) { const x = s.x - v * 0.1 * (1 - k / 4); if (k) line.lineTo(x, AXIS + s.u * water(x)); else line.moveTo(x, AXIS + s.u * water(x)); }
      });
      quick.draw();
      if (reach > TUBE) spray.forEach(function (d) {
        ctx.globalAlpha = (1 - d.age / d.life) * 0.9; ctx.fillStyle = '#CDEEFC'; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';
      if (on.mix > 0 && on.gas > 0) {
        for (let i = 0; i < 26; i++) {
          const x = TUBE + ((i * 71 + time * 90) % 720), r = passage(x) * 1.1;
          ctx.globalAlpha = 0.3 * ramp(front0 - x, 0, 120) * ramp(x, TUBE, 560) * (1 - ramp(x, 1080, 1160));
          if (ctx.globalAlpha > 0.01) ctx.drawImage(foam[i % 3], x - r * 1.6, AXIS + Math.sin(i * 2.4) * r * 0.4 - r, r * 3.2, r * 2);
        }
        [true, false].forEach(function (deep) {
          bubbles.forEach(function (b) {
            if (b.at !== null || b.far !== deep || b.x < b.born || b.x > front0) return;
            /* From where it was drawn in, each bubble drifts to its own place across the tube. */
            const u = mix(b.u, b.place, ramp(b.x, TUBE, 600)) + 0.05 * Math.sin(time * 5 + b.wave + b.x * 0.04), h = passage(b.x);
            const r = b.r * mix(1, 1.9, ramp(b.x, 640, 900)) * (deep ? 0.8 : 1), y = AXIS + clamp(u, -1 + r / h, 1 - r / h) * h, l = r * clamp(speed(b.x) / 130, 1, 1.45);
            ctx.globalAlpha = Math.min(1, (b.x - b.born) / 14) * (1 - ramp(b.x, END - 90, END));
            ctx.drawImage(deep ? far : near, b.x - l, y - r, l * 2, r * 2);
          });
        });
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    front.show();

    ctx.globalCompositeOperation = 'lighter';
    if (on.water > 0.3) {
      const k = ramp(on.water, 0.3, 0.7);
      ctx.fillStyle = K.stops(ctx.createRadialGradient(390, AXIS, 6, 390, AXIS, 120), [[0, K.rgba([80, 180, 220], 0.17 * k)], [1, 'rgba(80,180,220,0)']]); ctx.fillRect(270, 110, 240, 240);
    }
    const sweep = 470 + 430 * Math.sin(time * 0.32 - 0.9);
    ctx.fillStyle = K.stops(ctx.createRadialGradient(sweep, 120, 10, sweep, 120, 300), [[0, 'rgba(180,214,206,0.13)'], [1, 'rgba(180,214,206,0)']]);
    ctx.fillRect(sweep - 300, -180, 600, 600);
  }

  function names(view) {
    const p = view.p, X = view.sx, Y = view.sy, wide = !view.phone;
    const seen = function (x) { return ramp(X(x), -10, wide ? 70 : 20) * (1 - ramp(X(x), view.W - 70, view.W + 10)); };
    const away = ramp(p, 0.58, 0.63) * (1 - ramp(p, 0.9, 0.95));
    const shown = ramp(on.water, 0.1, 0.35) * (1 - away);
    if (wide) view.put('water', Math.max(X(90), view.W * 0.1), Y(AXIS), shown * ramp(X(SEAT), view.W * 0.03, view.W * 0.08), 0);
    /* On a phone the names stand clear of the picture, each with a line to its part. */
    else view.put('water', 0, 0, shown * ramp(X(SEAT), 4, 14), 0, [Math.max(6, X(SEAT - 30)), Y(AXIS + 8)]);
    view.put('gas', X(312) + 14, Y(wide ? 104 : 60), ramp(on.gas, 0.1, 0.4) * seen(280), 0, wide ? null : [X(270), Math.max(view.top + 26, Y(70))]);
    view.put('nozzle', X(290), Y(366), (1 - away) * seen(290), 0.5, [X(290), Y(247)]);
    view.put('tube', X(540), Y(wide ? 146 : 120), seen(540) * (p < 0.6 ? 1 - ramp(p, 0.17, 0.22) * (1 - ramp(p, 0.56, 0.6)) : 1), 0.5, [X(540), Y(203)]);
    view.put('diffuser', X(780), Y(354), seen(780), 0.5, [X(780), Y(273)]);
    view.put('out', Math.min(X(1000), view.W * (wide ? 0.9 : 0.98)), Y(AXIS), ramp(p, 0.84, 0.89) * (on.mix > 0.5 ? 1 : 0), 0.5, wide ? null : [Math.min(X(880), view.W - 16), Y(AXIS)]);
  }

  window.litScene(stage, {
    camera: [[0, 490, 196, 1060, 760, 400], [0.15, 470, 200, 940, 680], [0.24, 190, 226, 520, 330], [0.37, 350, 228, 380, 250], [0.48, 320, 176, 560, 330], [0.56, 350, 190, 500, 310], [0.65, 500, 228, 330, 220], [0.77, 610, 228, 380, 240], [0.87, 800, 226, 600, 400], [1, 570, 198, 1020, 760, 400]],
    still: [500, 205, 1120, 1000, 400],
    strips: { above: [['gas', 'tube', 'out']], below: [['water', 'nozzle', 'diffuser']] },
    paint: paint, step: step, draw: draw, names: names
  });
})();
