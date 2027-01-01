/* Second Caltec page: a gas driven jet pump cut in half, in polished steel. High pressure gas chokes in
   the nozzle and leaves as a supersonic jet with its repeating pattern of shocks; low pressure gas is
   drawn in around it and the two mix. A generic shape and an illustration, not a simulation result.
   Units are the scene's own, with the flow running left to right along y = 230. */
(function () {
  'use strict';

  const stage = document.querySelector('.stage--jet');
  if (!stage) return;
  const K = window.sceneKit, clamp = K.clamp, ramp = K.ramp, mix = K.mix, rnd = K.rnd, between = K.between;
  const AXIS = 230, SEAT = 206, THROAT = 290, EXIT = 350, TUBE = 450, MIXED = 610, LEFT = -420, RIGHT = 1420, TOP = -330;
  const MOTIVE = [150, 190, 255], SUCTION = [246, 186, 120], MIXTURE = [206, 200, 206];

  /* Half height of the passage: pipe, suction chamber, mixing tube, then the two diffuser stages. */
  function passage(x) {
    if (x < SEAT) return 29;
    if (x < 372) return 58;
    if (x < TUBE) return mix(58, 21, ramp(x, 372, TUBE));
    if (x < 640) return 21;
    if (x < 780) return mix(21, 32, (x - 640) / 140);
    if (x < 900) return mix(32, 58, (x - 780) / 120);
    return 58;
  }
  /* Half height of the nozzle bore, and then of the jet as it spreads to fill the tube. */
  function motive(x) {
    if (x < SEAT) return 29;
    if (x < THROAT) return mix(27, 6.5, ramp(x, SEAT, THROAT));
    if (x < EXIT) return mix(6.5, 12, (x - THROAT) / 60);
    return mix(12, passage(x), ramp(x, EXIT + 10, 580));
  }
  const speed = function (x) { return 170 * Math.pow(24 / motive(x), 0.8); };

  const LANES = [[262, 190, 210], [276, 186, 213], [290, 184, 215], [304, 184, 218], [316, 186, 220]].map(function (l) {
    return K.curve([[l[0], -140], [l[0], l[1]], [l[0] + 74, l[1] + 4], [TUBE, l[2]]], 60);
  }).concat([[264, 284, 250], [284, 278, 247], [304, 274, 243]].map(function (l) {
    return K.curve([[l[0] - 20, 190], [l[0] - 34, l[1]], [374, l[1]], [TUBE, l[2]]], 60);
  }));

  const puffs = [MOTIVE, SUCTION, MIXTURE].map(function (c) { return [0, 1, 2, 3].map(function () { return K.puff(c, 96); }); });

  /* The jet itself, worked out once point by point: shocks cross on the axis, reflect from the edge and
     fade as the jet mixes. */
  const JET = { x: EXIT - 2, w: 250, h: 64, k: 4 };
  const jet = (function () {
    const c = K.make(JET.w * JET.k, JET.h * JET.k), g = c.getContext('2d'), d = g.createImageData(c.width, c.height);
    for (let j = 0, n = 0; j < c.height; j++) for (let i = 0; i < c.width; i++, n += 4) {
      const s = i / JET.k - 2, y = Math.abs(j / JET.k - JET.h / 2);
      if (s < 0) continue;
      const turn = s / 33, f = turn % 1, t = Math.abs(2 * f - 1), h = 11.6 + s * 0.035 + 1.1 * Math.sin(Math.PI * f);
      const fade = Math.exp(-s / 88), inside = 1 - ramp(y, h - 2.5 - s * 0.02, h + 1 + s * 0.05);
      const shock = Math.exp(-Math.pow((y - h * t) / (0.75 + s * 0.008), 2));
      const hot = f > 0.5 ? (1 - ramp(y, h * t - 2.5, h * t + 1)) * (1 - ramp(f, 0.9, 1)) : 0;
      const node = Math.exp(-Math.pow((f - 0.54) * 33 / 6, 2) - y * y / 14);
      const edge = Math.exp(-Math.pow((y - h) / (1.2 + s * 0.02), 2));
      const a = clamp(inside * (0.24 * Math.exp(-s / 150) + fade * (0.5 * shock + 0.42 * hot + 0.75 * node)) + 0.2 * edge * fade, 0, 1) * ramp(s, 0, 9);
      const w = clamp(fade * (node + 0.5 * hot + 0.45 * shock), 0, 1);
      d.data[n] = mix(96, 255, w); d.data[n + 1] = mix(150, 255, w); d.data[n + 2] = 255; d.data[n + 3] = 255 * a;
    }
    g.putImageData(d, 0, 0);
    return c;
  })();

  /* ---- The steel ---- */
  let back = null, front = null;
  const body = new Path2D('M' + LEFT + ' 187H178C186 187 186 154 196 154H234C240 154 242 152 242 146V' + TOP + 'H338V146C338 152 340 154 346 154H384C424 154 436 186 474 186H640L780 178L900 154H' + RIGHT + 'V306H900L780 282L640 274H474C436 274 424 306 384 306H196C186 306 186 273 178 273H' + LEFT + 'Z');
  const flanges = new Path2D('M20 138h17v184h-17zM38.5 138h17v184h-17zM884 126h17v208h-17zM902.5 126h17v208h-17zM214 42h152v17h-152zM214 60.5h152v17h-152z');
  /* The bore of the nozzle is the edge of the gas itself, so the two always meet. */
  const nozzle = [-1, 1].map(function (side) {
    const n = new Path2D(); n.moveTo(SEAT, AXIS + side * 58);
    for (let x = SEAT + 0.01; x < EXIT; x += 2) n.lineTo(x, AXIS + side * motive(x));
    n.lineTo(EXIT, AXIS + side * 12); n.lineTo(EXIT, AXIS + side * 19.5);
    n.bezierCurveTo(312, AXIS + side * 22, 282, AXIS + side * 31, 246, AXIS + side * 44);
    n.lineTo(246, AXIS + side * 58); n.closePath(); return n;
  });
  const inside = new Path2D();
  (function () {
    inside.moveTo(LEFT, AXIS - 29);
    for (let x = SEAT - 1; x <= 900; x += 2) inside.lineTo(x, AXIS - passage(x));
    inside.lineTo(RIGHT, AXIS - 58); inside.lineTo(RIGHT, AXIS + 58);
    for (let x = 900; x >= SEAT - 1; x -= 2) inside.lineTo(x, AXIS + passage(x));
    inside.lineTo(LEFT, AXIS + 29); inside.closePath();
    inside.rect(258, TOP, 64, 176 - TOP);
  })();

  /* The chamber without the inside of the nozzle and the jet, so gas drawn in passes behind it. */
  const chamber = new Path2D();
  chamber.rect(LEFT, TOP, RIGHT - LEFT, 1000);
  chamber.moveTo(SEAT - 1, AXIS - 29);
  for (let x = SEAT; x <= 520; x += 2) chamber.lineTo(x, AXIS - motive(x));
  for (let x = 520; x >= SEAT; x -= 2) chamber.lineTo(x, AXIS + motive(x));
  chamber.closePath();

  function paint(view) {
    back = view.layer(LEFT, TOP, RIGHT - LEFT, 1000, 3200);
    front = view.layer(LEFT, TOP, RIGHT - LEFT, 1000, 3600);
    let g = back.g;
    g.fillStyle = K.stops(g.createRadialGradient(480, 200, 40, 480, 200, 620), [[0, 'rgba(58,84,104,0.5)'], [0.5, 'rgba(34,54,70,0.28)'], [1, 'rgba(' + K.TUNNEL + ',0)']]);
    g.fillRect(LEFT, TOP, RIGHT - LEFT, 1000);
    const steel = [[0, '#05090D'], [0.1, '#16222B'], [0.27, '#5A6E7B'], [0.34, '#6D828F'], [0.46, '#33444F'], [0.72, '#131E26'], [0.88, '#22313B'], [1, '#04080B']];
    K.bore(g, 32, 290, TOP, 178, steel, true);
    K.bore(g, passage, AXIS, LEFT, RIGHT, steel);
    /* The chamber is deep: what lies behind the nozzle is in its shadow. */
    g.fillStyle = K.stops(g.createLinearGradient(SEAT, 0, 440, 0), [[0, 'rgba(4,8,12,0.75)'], [0.6, 'rgba(4,8,12,0.4)'], [1, 'rgba(4,8,12,0)']]);
    g.fillRect(SEAT, 172, 234, 116);
    K.bore(g, motive, AXIS, SEAT, EXIT, [[0, '#0A1116'], [0.12, '#2A3942'], [0.3, '#8296A3'], [0.45, '#43545F'], [0.75, '#17232B'], [1, '#070C10']]);

    g = front.g;
    const steelFace = ['#5B6D79', '#4A5B66', '#394852', '#2E3C46', '#3A4A55'];
    g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 30; g.fillStyle = '#2E3C46'; g.fill(body); g.restore();
    K.metal(g, body, [LEFT, 120, RIGHT - LEFT, 220], steelFace);
    K.metal(g, body, [236, TOP, 108, 480], ['#2C3A44', '#3C4C57', '#4A5B66']);
    K.metal(g, flanges, [0, 30, 930, 310], ['#6E828F', '#5B6D79', '#40505B', '#33424C']);
    g.strokeStyle = 'rgba(4,9,13,0.8)'; g.lineWidth = 1.2; g.stroke(flanges);
    g.globalCompositeOperation = 'destination-out'; g.fill(inside); g.globalCompositeOperation = 'source-over';
    [[38, 152], [38, 308], [902, 140], [902, 320]].forEach(function (b) { K.bolt(g, b[0], b[1], 35.5); });
    [[228, 60], [352, 60]].forEach(function (b) { K.bolt(g, b[0], b[1], 35.5, true); });
    /* Light along every cut edge. */
    g.save(); g.shadowColor = 'rgba(190,220,240,0.5)'; g.shadowBlur = 6;
    g.strokeStyle = 'rgba(214,230,240,0.62)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(LEFT, 201); g.lineTo(SEAT, 201); g.moveTo(LEFT, 259); g.lineTo(SEAT, 259); g.stroke();
    [-1, 1].forEach(function (s) {
      g.beginPath();
      if (s < 0) { g.moveTo(246, 172); g.lineTo(258, 172); g.moveTo(322, 172); } else g.moveTo(246, 288);
      for (let x = s < 0 ? 322 : 246; x <= 900; x += 3) g.lineTo(x, AXIS + s * passage(x));
      g.lineTo(RIGHT, AXIS + s * 58); g.stroke();
    });
    g.beginPath(); g.moveTo(258, 172); g.lineTo(258, TOP); g.moveTo(322, 172); g.lineTo(322, TOP); g.stroke();
    g.restore();
    g.strokeStyle = 'rgba(200,218,230,0.3)'; g.lineWidth = 0.8; g.stroke(body);
    nozzle.forEach(function (n, i) {
      g.save(); g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 16; g.shadowOffsetY = 5; g.fillStyle = '#7A8D99'; g.fill(n); g.restore();
      K.metal(g, n, [200, i ? 234 : 170, 156, 56], i ? ['#93A6B2', '#6B7E8A', '#4C5D68'] : ['#B9CAD4', '#93A6B2', '#6B7E8A']);
      g.strokeStyle = 'rgba(236,246,252,0.85)'; g.lineWidth = 0.9; g.stroke(n);
    });
  }

  /* ---- What moves ---- */
  const on = { motive: 0, suction: 0, mix: 0 };
  let time = 0, count = 0;
  const gas = [], streaks = [];
  function spawn(s, anywhere) {
    s.suction = s.kind === 1; s.at = null; s.x = LEFT + 180;
    s.u = between(-0.86, 0.86); s.place = between(-0.84, 0.84);
    s.rate = between(0.85, 1.15); s.spin = between(0, 6.28); s.turn = between(-1.4, 1.4);
    if (s.suction) { s.lane = Math.floor(rnd() * LANES.length); s.at = 0; s.u = (LANES[s.lane][60][1] - AXIS) / 21; }
    if (anywhere && s.suction) s.at = rnd();
    if (anywhere && rnd() < (s.suction ? 0.55 : 1)) { s.at = null; s.x = between(s.suction ? TUBE : LEFT + 180, 1130); }
    return s;
  }
  (function () {
    const small = window.innerWidth < 860;
    for (let i = 0; i < (small ? 130 : 220); i++) gas.push(spawn({ kind: i % 2, img: i % 4 }, true));
    for (let i = 0; i < (small ? 130 : 240); i++) streaks.push(spawn({ kind: i % 5 < 2 ? 1 : 0 }, true));
  })();

  function yAt(s, x) {
    const settled = ramp(x, TUBE, MIXED);
    if (s.suction) return AXIS + mix(s.u, s.place, settled) * passage(x);
    return AXIS + s.u * mix(motive(x), passage(x), settled);
  }
  function advance(s, dt) {
    if (s.at !== null) { s.at += dt * (0.22 + s.at * s.at * 0.95) * s.rate; if (s.at >= 1) { s.at = null; s.x = TUBE; } } else {
      s.x += dt * speed(s.x) * s.rate;
      if (s.x > 1140) spawn(s, false);
    }
    s.spin += s.turn * dt;
  }
  const toward = function (v, target, rate) { return v < target ? Math.min(target, v + rate) : Math.max(target, v - rate * 2); };
  function step(dt, p) {
    time += dt;
    on.motive = toward(on.motive, p > 0.17 ? 1 : 0, dt / 1.5);
    on.suction = toward(on.suction, p > 0.42 ? 1 : 0, dt / 1.3);
    on.mix = toward(on.mix, p > 0.58 ? 1 : 0, dt / 1.6);
    gas.forEach(function (s) { advance(s, dt); }); streaks.forEach(function (s) { advance(s, dt); });
  }
  /* How strongly gas shows at x, given how far its front has come. */
  const reached = function (x, k, from) { const f = mix(from - 120, 1260, k * k * 0.4 + k * 0.6); return 1 - ramp(x, f - 110, f); };

  function draw(view) {
    const ctx = view.ctx;
    back.show();
    if (on.motive > 0.001) {
      ctx.save(); ctx.clip(inside);
      /* Body of the high pressure stream, which pales as the two gases mix. */
      const pale = on.mix * on.suction, g = ctx.createLinearGradient(-200, 0, 1200, 0);
      for (let i = 0; i <= 28; i++) {
        const x = -200 + i * 50, c = K.blend([70, 126, 255], [168, 160, 178], ramp(x, TUBE, 700) * pale);
        g.addColorStop(i / 28, K.rgba(c, (x < EXIT ? mix(0.34, 0.5, ramp(x, 120, 300)) : mix(0.36, 0.17, ramp(x, TUBE, 900))) * reached(x, on.motive, -200)));
      }
      ctx.fillStyle = g; ctx.beginPath();
      for (let x = -200; x <= 1200; x += 7) ctx.lineTo(x, AXIS - motive(x));
      for (let x = 1200; x >= -200; x -= 7) ctx.lineTo(x, AXIS + motive(x));
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      const cloud = function (s) {
        let x, y, r, a;
        if (s.at !== null) {
          const q = LANES[s.lane], at = Math.min(59.99, s.at * 60), i = Math.floor(at), f = at - i;
          x = mix(q[i][0], q[i + 1][0], f); y = mix(q[i][1], q[i + 1][1], f);
          r = mix(36, 12, ramp(s.at, 0.55, 1)); a = (0.4 - 0.25 * ramp(s.at, 0.8, 1)) * Math.min(1, s.at * 5) * clamp(on.suction * 2.2 - s.at * 1.2, 0, 1);
        } else {
          x = s.x; y = yAt(s, x); r = x < EXIT ? motive(x) * 0.9 : Math.max(9, passage(x) * 0.95); a = reached(x, on.motive, -200) * (s.suction ? on.suction * on.mix : 1) * (x < EXIT ? 0.26 : mix(0.06, 0.3, ramp(x, 400, 560)) * mix(1, 0.3, ramp(x, 660, 900)));
        }
        if (a < 0.01) return;
        const blendIn = s.at === null ? ramp(x, TUBE + 20, 720) * pale : 0, stretch = s.at === null ? clamp(speed(x) / 260, 1, 2.6) : 1;
        ctx.save(); ctx.translate(x, y); ctx.scale(stretch, 1); ctx.rotate(s.spin);
        if (blendIn < 1) { ctx.globalAlpha = a * (1 - blendIn); ctx.drawImage(puffs[s.kind][s.img], -r, -r, r * 2, r * 2); }
        if (blendIn > 0) { ctx.globalAlpha = a * blendIn; ctx.drawImage(puffs[2][s.img], -r, -r, r * 2, r * 2); }
        ctx.restore();
      };
      const drawn = {};
      const strand = function (colour, a) { const key = colour.join(); return (drawn[key] || (drawn[key] = K.strands(ctx, colour))).add(a); };
      const release = function () { Object.keys(drawn).forEach(function (key) { drawn[key].draw(); delete drawn[key]; }); };
      const streak = function (s) {
        if (s.at !== null) {
          const a = clamp(on.suction * 2.2 - s.at * 1.2, 0, 1) * Math.min(1, s.at * 6) * 0.75; if (a < 0.01) return;
          const q = LANES[s.lane], i = Math.floor(s.at * 60);
          const line = strand([255, 216, 168], a), first = Math.max(0, i - 3 - Math.floor(s.at * 4));
          for (let k = first; k <= i; k++) { if (k === first) line.moveTo(q[k][0], q[k][1]); else line.lineTo(q[k][0], q[k][1]); }
        } else {
          const a = reached(s.x, on.motive, -200) * (s.suction ? on.suction * on.mix : 1); if (a < 0.01) return;
          const v = speed(s.x), tail = Math.max(s.suction ? TUBE : LEFT, s.x - v * 0.075);
          const line = strand(K.blend(s.suction ? [255, 206, 150] : [206, 224, 255], [226, 220, 222], Math.round(ramp(s.x, TUBE, 740) * pale * 4) / 4), a * clamp(0.28 + v / 1100, 0.3, 0.8));
          for (let k = 0; k <= 4; k++) { const x = mix(tail, s.x, k / 4); if (k) line.lineTo(x, yAt(s, x)); else line.moveTo(x, yAt(s, x)); }
        }
      };
      ctx.lineCap = 'round'; ctx.lineWidth = Math.max(0.8, 1.15 / view.s);
      if (on.suction > 0) {
        ctx.save(); ctx.clip(chamber, 'evenodd');
        ctx.fillStyle = K.stops(ctx.createLinearGradient(SEAT, 0, TUBE + 60, 0), [[0, K.rgba(SUCTION, 0.1 * on.suction)], [0.5, K.rgba(SUCTION, 0.17 * on.suction)], [1, K.rgba(SUCTION, 0)]]);
        ctx.fillRect(SEAT, TOP, TUBE + 60 - SEAT, 640);
        gas.forEach(function (s) { if (s.at !== null) cloud(s); });
        ctx.globalAlpha = 1;
        streaks.forEach(function (s) { if (s.at !== null) streak(s); });
        release();
        ctx.restore();
      }
      gas.forEach(function (s) { if (s.at === null) cloud(s); });

      const reach = clamp((mix(-320, 1260, on.motive * on.motive * 0.4 + on.motive * 0.6) - JET.x) / JET.w, 0, 1);
      if (reach > 0) {
        const shake = 0.5 * Math.sin(time * 31) + 0.4 * Math.sin(time * 47);
        /* While the jet is still growing, its front end thins out. */
        /* It also gives less light as it leaves the view: dimmed at full strength its blue would turn green. */
        const near = mix(0.3, 1, ramp(view.sx(EXIT + 60), view.W * 0.08, view.W * 0.26)), glow = near * (0.9 + 0.1 * Math.sin(time * 23)), soft = reach < 1 ? 20 : 0;
        for (let i = 0; i <= soft; i++) {
          const a = soft ? reach * (i ? 0.6 + 0.4 * (i - 1) / soft : 0) : 0, b = soft ? reach * (0.6 + 0.4 * i / soft) : 1;
          ctx.globalAlpha = glow * (soft ? 1 - i / soft : 1);
          ctx.drawImage(jet, jet.width * a, 0, jet.width * (b - a), jet.height, JET.x + shake * 0.5 + JET.w * a, AXIS - JET.h / 2, JET.w * (b - a), JET.h);
        }
        ctx.globalAlpha = reach * near;
        ctx.fillStyle = K.stops(ctx.createRadialGradient(EXIT + 22, AXIS, 2, EXIT + 22, AXIS, 86), [[0, 'rgba(120,170,255,0.2)'], [0.4, 'rgba(90,140,255,0.1)'], [1, 'rgba(90,140,255,0)']]);
        ctx.fillRect(EXIT - 70, AXIS - 90, 190, 180);
      }

      ctx.globalAlpha = 1;
      streaks.forEach(function (s) { if (s.at === null) streak(s); });
      release();
      ctx.restore();
    }
    front.show();

    /* Light the jet throws on the steel around it, and a slow studio light passing over the metal. */
    ctx.globalCompositeOperation = 'lighter';
    if (on.motive > 0.4) {
      const k = ramp(on.motive, 0.4, 0.7) * (0.9 + 0.1 * Math.sin(time * 23));
      ctx.fillStyle = K.stops(ctx.createRadialGradient(EXIT + 10, AXIS, 6, EXIT + 10, AXIS, 130), [[0, K.rgba([110, 160, 255], 0.3 * k)], [0.5, K.rgba([80, 130, 255], 0.09 * k)], [1, 'rgba(80,130,255,0)']]);
      ctx.fillRect(EXIT - 130, AXIS - 140, 280, 280);
    }
    const sweep = 470 + 430 * Math.sin(time * 0.32 - 0.9);
    ctx.fillStyle = K.stops(ctx.createRadialGradient(sweep, 120, 10, sweep, 120, 300), [[0, 'rgba(170,200,220,0.13)'], [1, 'rgba(170,200,220,0)']]);
    ctx.fillRect(sweep - 300, -180, 600, 600);
  }

  function names(view) {
    const p = view.p, X = view.sx, Y = view.sy, wide = !view.phone;
    const seen = function (x) { return ramp(X(x), -10, wide ? 70 : 20) * (1 - ramp(X(x), view.W - 70, view.W + 10)); };
    const shown = ramp(on.motive, 0.1, 0.35) * (1 - ramp(p, 0.6, 0.66) * (1 - ramp(p, 0.84, 0.9)));
    if (wide) view.put('motive', Math.max(X(110), view.W * 0.1), Y(AXIS), shown * ramp(X(SEAT), view.W * 0.06, view.W * 0.11), 0);
    /* On a phone the names stand clear of the picture, each with a line to its part. */
    else view.put('motive', 0, 0, shown * ramp(X(SEAT), 4, 14), 0, [Math.max(6, X(SEAT - 30)), Y(AXIS + 8)]);
    view.put('suction', X(338) + 14, Y(wide ? 110 : 60), ramp(on.suction, 0.1, 0.4) * seen(300), 0, wide ? null : [X(290), Math.max(view.top + 26, Y(70))]);
    view.put('nozzle', X(318), Y(352), (1 - ramp(p, 0.58, 0.64) * (1 - ramp(p, 0.84, 0.9))) * seen(318), 0.5, [X(318), Y(247)]);
    view.put('tube', X(560), Y(wide ? 140 : 120), seen(560) * (p > 0.2 && p < 0.6 ? 1 - ramp(p, 0.2, 0.25) * (1 - ramp(p, 0.56, 0.6)) : 1), 0.5, [X(560), Y(196)]);
    view.put('diffuser', X(790), Y(352), seen(790), 0.5, [X(790), Y(273)]);
    view.put('out', Math.min(X(1000), view.W * (wide ? 0.9 : 0.98)), Y(AXIS), ramp(p, 0.81, 0.86) * (on.mix > 0.5 ? 1 : 0), 0.5, wide ? null : [Math.min(X(860), view.W - 16), Y(AXIS)]);
  }

  window.litScene(stage, {
    camera: [[0, 490, 196, 1060, 760, 400], [0.15, 490, 196, 1000, 720, 400], [0.25, 345, 222, 470, 300], [0.39, 365, 226, 430, 280], [0.47, 330, 176, 600, 340], [0.57, 345, 184, 560, 320], [0.66, 520, 226, 470, 290], [0.77, 600, 226, 500, 300], [0.88, 640, 212, 860, 560], [1, 570, 198, 1020, 760, 400]],
    still: [500, 208, 1120, 1000, 400],
    strips: { above: [['suction', 'tube', 'out']], below: [['motive', 'nozzle', 'diffuser']] },
    paint: paint, step: step, draw: draw, names: names
  });
})();
