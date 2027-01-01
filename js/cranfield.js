/* Cranfield page: a road car held upside down against a ceiling by fans, and the UNet, both built up by
   the scroll. Illustrations, not simulation results. */
(function () {
  'use strict';

  const K = window.sceneKit, clamp = K.clamp, ramp = K.ramp, mix = K.mix, rnd = K.rnd, between = K.between;
  const toward = function (v, target, rate) { return v < target ? Math.min(target, v + rate) : Math.max(target, v - rate * 2); };

  /* The suction scene. Units are the scene's own: the ceiling is at y = 70 and the car hangs below it. */
  function suction(stage) {
    const CEILING = 70, SILL = 121.6, SKIRT = 94, FRONT = 319.4, REAR = 680.6, FANS = [414, 586], DUCT = 44.7, DEEP = 186, ROTOR = 154;
    const LEFT = -420, TOP = -160, WIDE = 1840, HIGH = 820;
    const shell = new Path2D('M 80.3 156 C 70 190.4 73.4 220.5 95.8 229.1 C 156 250.6 233.4 263.5 306.5 276.4 C 353.8 306.5 396.8 336.6 439.8 346.9 C 500 358.1 568.8 358.1 620.4 343.5 C 706.4 319.4 792.4 285 861.2 272.1 C 887 267.8 908.5 263.5 921.4 254.9 C 930 233.4 925.7 190.4 917.1 164.6 C 908.5 149.1 882.7 133.6 850.2 121.6 A 75.7 75.7 0 0 1 700.2 121.6 L 299.8 121.6 A 75.7 75.7 0 0 1 149.8 121.6 C 121.6 123.3 95.8 128.5 87.2 137.1 C 82.9 143.1 81.2 149.1 80.3 156 Z');
    const glass = new Path2D('M 326.3 280.7 C 366.7 309.1 405.4 330.6 444.1 338.3 C 500 347.8 568.8 347.8 616.1 334.9 C 663.4 322 706.4 304.8 733.9 291.9 Z');
    const lamp = new Path2D('M 84 206 C 108 209 138 214 166 222 C 150 228 118 227 92 221 C 86 217 84 211 84 206 Z');
    const tail = new Path2D('M 866 268 C 888 262 908 253 922 240 C 924 250 922 255 917 257 C 902 264 884 268 866 268 Z');
    const window0 = new Path2D('M352 121.6H648V196C648 204 644 208 636 208H364C356 208 352 204 352 196Z');
    let room = null, car = null, cut = null;

    /* Many faint strokes of falling width make a soft band of light. */
    function soft(g, path, colour, width, alpha) {
      const n = 9;
      for (let i = 0; i < n; i++) { g.lineWidth = width * (1 - i / n); g.strokeStyle = K.rgba(colour, alpha / n * (1 + i * 0.25)); g.stroke(path); }
    }

    function wheel(g, x) {
      const y = 131.9, disc = function (r, list) { g.fillStyle = K.stops(g.createRadialGradient(x - r * 0.1, y + r * 0.25, r * 0.1, x, y, r), list); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      disc(61.9, [[0, '#0B0F12'], [0.66, '#14191D'], [0.8, '#222A30'], [0.93, '#12171B'], [1, '#050708']]);
      for (let i = 0; i < 96; i++) { const a = i / 96 * 6.283; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x + Math.cos(a) * 58.6, y + Math.sin(a) * 58.6); g.lineTo(x + Math.cos(a + 0.03) * 61.9, y + Math.sin(a + 0.03) * 61.9); g.stroke(); }
      [56, 47].forEach(function (r) { g.strokeStyle = 'rgba(160,180,192,0.14)'; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); });
      g.strokeStyle = 'rgba(210,226,236,0.4)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 61.2, 0.5, 2.6); g.stroke();
      disc(42, [[0, '#0A0E11'], [0.9, '#10161A'], [1, '#2A353D']]);
      disc(27, [[0, '#3A4750'], [0.7, '#5A6871'], [1, '#27313A']]);
      for (let r = 14; r < 27; r += 2.2) { g.strokeStyle = 'rgba(10,16,20,0.35)'; g.lineWidth = 0.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
      for (let i = 0; i < 5; i++) {
        g.save(); g.translate(x, y); g.rotate(i * 1.2566 + 0.31);
        [-1, 1].forEach(function (s) {
          g.fillStyle = K.stops(g.createLinearGradient(0, s * 2, 0, s * 11), [[0, '#76878F'], [0.5, '#C9D6DD'], [1, '#54646E']]);
          g.beginPath(); g.moveTo(6, s * 1.5); g.lineTo(39.5, s * 7); g.lineTo(39.5, s * 12.5); g.lineTo(6, s * 6.5); g.closePath(); g.fill();
          g.strokeStyle = 'rgba(5,9,12,0.7)'; g.lineWidth = 0.5; g.stroke();
        });
        g.restore();
      }
      g.lineWidth = 3.2; g.strokeStyle = K.stops(g.createLinearGradient(0, y - 42, 0, y + 42), [[0, '#35434C'], [0.5, '#7D8F99'], [1, '#DCE8EF']]); g.beginPath(); g.arc(x, y, 40.6, 0, 7); g.stroke();
      disc(10.5, [[0, '#C2D0D8'], [0.6, '#74868F'], [1, '#2C3840']]);
      for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.94; g.fillStyle = '#131A1F'; g.beginPath(); g.arc(x + Math.cos(a) * 6.6, y + Math.sin(a) * 6.6, 1.3, 0, 7); g.fill(); }
    }

    function paint(view) {
      room = view.layer(LEFT, TOP, WIDE, HIGH, 2600); car = view.layer(40, 50, 920, 330, 3200); cut = view.layer(340, 110, 320, 110, 1600);
      let g = room.g;
      /* The hall below, lit from the floor, so the roof of the car catches the light. */
      g.fillStyle = K.stops(g.createRadialGradient(500, 470, 30, 500, 420, 640), [[0, 'rgba(92,122,142,0.5)'], [0.35, 'rgba(52,76,94,0.34)'], [1, 'rgba(' + K.TUNNEL + ',0)']]);
      g.fillRect(LEFT, CEILING, WIDE, HIGH);
      g.fillStyle = K.stops(g.createLinearGradient(0, TOP, 0, CEILING), [[0, '#0E171D'], [0.5, '#1B262D'], [0.86, '#37444B'], [1, '#4A5860']]);
      g.fillRect(LEFT, TOP, WIDE, CEILING - TOP);
      for (let i = 0; i < 5200; i++) {
        const x = between(LEFT, LEFT + WIDE), y = between(TOP, CEILING - 1), r = rnd() < 0.06 ? between(1.6, 3.8) : between(0.3, 1.3);
        g.fillStyle = rnd() > 0.5 ? 'rgba(200,214,220,' + between(0.03, 0.12).toFixed(3) + ')' : 'rgba(5,10,14,' + between(0.08, 0.26).toFixed(3) + ')';
        g.beginPath(); g.ellipse(x, y, r, r * between(0.6, 1), between(0, 3), 0, 7); g.fill();
      }
      g.fillStyle = K.stops(g.createLinearGradient(0, CEILING - 16, 0, CEILING), [[0, 'rgba(200,216,224,0)'], [1, 'rgba(200,216,224,0.16)']]); g.fillRect(LEFT, CEILING - 16, WIDE, 16);
      /* A tall window sees past both ends of the hall, so it fades out instead of stopping. */
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = K.stops(g.createLinearGradient(0, TOP, 0, TOP + HIGH), [[0, '#000'], [0.14, 'rgba(0,0,0,0)'], [0.7, 'rgba(0,0,0,0)'], [1, '#000']]); g.fillRect(LEFT, TOP, WIDE, HIGH);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = K.stops(g.createLinearGradient(-100, 0, 1100, 0), [[0, 'rgba(226,238,244,0.15)'], [0.5, 'rgba(226,238,244,0.85)'], [1, 'rgba(226,238,244,0.15)']]); g.fillRect(LEFT, CEILING - 0.9, WIDE, 1.3);
      g.fillStyle = K.stops(g.createLinearGradient(0, CEILING, 0, CEILING + 60), [[0, 'rgba(3,7,10,0.75)'], [1, 'rgba(3,7,10,0)']]); g.fillRect(100, CEILING + 0.6, 800, 60);

      g = car.g;
      g.fillStyle = '#04070A'; [224.8, 775.2].forEach(function (x) { g.beginPath(); g.arc(x, 131.9, 76, 0, 7); g.fill(); });
      g.save(); g.globalCompositeOperation = 'destination-in'; const keep = new Path2D(shell); keep.rect(140, 121, 720, 90); g.fill(keep); g.restore();
      g.save(); g.clip(shell);
      g.fillStyle = K.stops(g.createLinearGradient(0, SILL, 0, 356), [[0, '#0C1318'], [0.1, '#1D2931'], [0.3, '#34454F'], [0.44, '#50646F'], [0.53, '#9DB2BE'], [0.57, '#C6D6DF'], [0.61, '#7F95A1'], [0.75, '#556974'], [1, '#93A8B4']]);
      g.fillRect(40, 50, 920, 330);
      /* The nose and tail turn away from the light. */
      g.fillStyle = K.stops(g.createLinearGradient(74, 0, 930, 0), [[0, 'rgba(6,11,15,0.72)'], [0.12, 'rgba(6,11,15,0.12)'], [0.3, 'rgba(6,11,15,0)'], [0.75, 'rgba(6,11,15,0)'], [0.92, 'rgba(6,11,15,0.2)'], [1, 'rgba(6,11,15,0.75)']]);
      g.fillRect(40, 50, 920, 330);
      const shoulder = new Path2D('M 92 200 C 200 222 320 236 460 240 C 620 244 800 238 922 214');
      soft(g, shoulder, [232, 244, 250], 26, 0.34); g.strokeStyle = 'rgba(8,14,18,0.35)'; g.lineWidth = 1.1; g.stroke(new Path2D('M 96 194 C 200 216 320 229 460 233 C 620 237 800 231 920 207'));
      const sill = new Path2D('M 302 139 H 698'); soft(g, sill, [190, 210, 222], 7, 0.3);
      soft(g, shell, [236, 246, 252], 15, 0.5);
      [149.8, 700.2].forEach(function (x) { g.strokeStyle = 'rgba(4,8,11,0.55)'; g.lineWidth = 5; g.beginPath(); g.arc(x + 75, 131.9, 77.5, 0, 7); g.stroke(); });
      g.restore();
      /* Glass, with the hall reflected in it. */
      g.save(); g.fillStyle = K.stops(g.createLinearGradient(0, 280, 0, 346), [[0, '#05090C'], [0.5, '#101B22'], [1, '#31444F']]); g.fill(glass); g.clip(glass);
      g.fillStyle = 'rgba(190,214,228,0.13)'; g.beginPath(); g.moveTo(400, 350); g.lineTo(452, 276); g.lineTo(520, 276); g.lineTo(470, 350); g.fill(); g.beginPath(); g.moveTo(628, 350); g.lineTo(668, 276); g.lineTo(690, 276); g.lineTo(652, 350); g.fill();
      soft(g, glass, [180, 210, 226], 7, 0.5);
      g.fillStyle = '#1A252C'; g.fillRect(471, 276, 7, 74); g.fillRect(596, 276, 6, 74);
      g.restore(); g.strokeStyle = 'rgba(210,226,236,0.6)'; g.lineWidth = 1; g.stroke(glass);
      /* Panel gaps are dark, with a fine bright edge beside them. */
      const gaps = new Path2D('M 457 285 L 457 143.1 M 607.5 288.4 L 607.5 143.1 M 302.2 143.1 L 697.8 143.1 M 300.5 273 L 295.3 156');
      g.strokeStyle = 'rgba(5,9,12,0.8)'; g.lineWidth = 1.3; g.stroke(gaps); g.save(); g.translate(1.2, 0.9); g.strokeStyle = 'rgba(226,240,248,0.28)'; g.lineWidth = 0.6; g.stroke(gaps); g.restore();
      [[420, 226], [572, 226]].forEach(function (h) { g.fillStyle = K.stops(g.createLinearGradient(0, h[1], 0, h[1] + 4.5), [[0, '#2A3740'], [1, '#DDE9F0']]); g.fillRect(h[0], h[1], 27, 4.2); });
      g.fillStyle = '#40525D'; g.strokeStyle = 'rgba(226,240,248,0.7)'; g.lineWidth = 0.9; const mirror = new Path2D('M 318 275 L 297 289 C 300 297 314 298 330 295 Z'); g.fill(mirror); g.stroke(mirror);
      g.fillStyle = K.stops(g.createLinearGradient(84, 0, 166, 0), [[0, '#F4FAFF'], [0.5, '#A9C2D2'], [1, '#3B4E5A']]); g.fill(lamp); g.strokeStyle = 'rgba(5,9,12,0.7)'; g.lineWidth = 0.9; g.stroke(lamp);
      g.fillStyle = K.stops(g.createLinearGradient(866, 0, 924, 0), [[0, '#4A0F12'], [0.6, '#B2242A'], [1, '#FF6A5C']]); g.fill(tail); g.stroke(tail);
      g.strokeStyle = 'rgba(226,240,248,0.5)'; g.lineWidth = 0.8; g.stroke(shell);
      wheel(g, 224.8); wheel(g, 775.2);

      /* The cut through the side of the car that shows the two ducts. */
      g = cut.g; g.save(); g.clip(window0);
      g.fillStyle = '#0A1014'; g.fillRect(340, 110, 320, 110);
      g.strokeStyle = 'rgba(140,164,178,0.08)'; g.lineWidth = 1; for (let x = 250; x < 760; x += 7) { g.beginPath(); g.moveTo(x, 215); g.lineTo(x + 100, 115); g.stroke(); }
      FANS.forEach(function (f) {
        g.fillStyle = K.stops(g.createLinearGradient(f - DUCT - 5, 0, f + DUCT + 5, 0), [[0, '#4B5C67'], [0.05, '#C5D5DE'], [0.06, '#0A1116'], [0.22, '#33444F'], [0.34, '#6F8592'], [0.5, '#293842'], [0.8, '#131D24'], [0.94, '#25343E'], [0.95, '#C5D5DE'], [1, '#4B5C67']]);
        g.fillRect(f - DUCT - 5, 115, DUCT * 2 + 10, DEEP - 115);
      });
      g.fillStyle = K.stops(g.createLinearGradient(0, 168, 0, 200), [[0, 'rgba(10,16,20,0)'], [1, 'rgba(10,16,20,1)']]); g.fillRect(340, 168, 320, 52);
      g.restore(); g.strokeStyle = 'rgba(214,230,240,0.55)'; g.lineWidth = 0.9; g.stroke(window0);
    }

    /* ---- What moves ---- */
    const on = { seal: 0, fans: 0, pull: 0, force: 0 };
    let time = 0, turn = 0;
    const air = [], dust = [];
    function breathe(a, anywhere) {
      const fan = rnd() < 0.5 ? 0 : 1, outer = rnd() < 0.68, k = rnd(), m = function (x) { return fan ? 1000 - x : x; };
      const y = CEILING + (outer ? between(2, 20) : between(2, 34)), to = FANS[0] + (outer ? -1 : 1) * mix(0.9, 0.06, k) * (DUCT - 4);
      a.pts = K.curve(outer ? [[m(286), y], [m(355), y], [m(to), y - 1], [m(to), DEEP + 6]] : [[m(498), y], [m(462), y], [m(to), y], [m(to), DEEP + 6]], 40);
      a.t = anywhere ? rnd() : 0; a.rate = between(0.55, 0.9); a.w = between(0.45, 1); return a;
    }
    for (let i = 0; i < (window.innerWidth < 860 ? 110 : 190); i++) air.push(breathe({}, true));
    for (let i = 0; i < 46; i++) dust.push({ x: between(-100, 1100), y: between(90, 480), r: between(0.4, 1.3), v: between(3, 9), a: between(0.1, 0.4), w: between(0, 6) });

    function step(dt, p) {
      time += dt;
      on.seal = toward(on.seal, p > 0.22 ? 1 : 0, dt / 1.1);
      on.fans = toward(on.fans, p > 0.43 ? 1 : 0, dt / 1.2);
      on.pull = toward(on.pull, p > 0.46 ? 1 : 0, dt / 2.2);
      on.force = toward(on.force, p > 0.69 ? 1 : 0, dt / 1.3);
      turn += dt * (on.fans * 3 + on.pull * 16);
      air.forEach(function (a) { a.t += dt * a.rate * (0.35 + a.t * 1.1) * (0.3 + 0.7 * on.pull); if (a.t >= 1) breathe(a, false); });
      dust.forEach(function (d) { d.x += d.v * dt; d.y += Math.sin(time * 0.5 + d.w) * dt * 2; if (d.x > 1120) d.x = -120; });
    }

    function rotor(ctx, f, way) {
      const rx = DUCT - 2.5, ry = 9.5, n = 11, low = ctx.createLinearGradient(f - rx, 0, f + rx, 0);
      K.stops(low, [[0, '#33434D'], [0.35, '#DCE8EF'], [0.6, '#8496A1'], [1, '#2C3A43']]);
      const blades = [];
      for (let i = 0; i < n; i++) blades.push(turn * way + i * 6.2832 / n);
      blades.sort(function (a, b) { return Math.sin(a) - Math.sin(b); });
      blades.forEach(function (a) {
        const deep = Math.sin(a), b = a + 0.3;
        ctx.globalAlpha = mix(0.35, 0.92, deep * 0.5 + 0.5) * (1 - on.pull * 0.78);
        ctx.fillStyle = low; ctx.beginPath();
        ctx.moveTo(f + Math.cos(a) * 9, ROTOR - 3 + Math.sin(a) * 2); ctx.lineTo(f + Math.cos(a) * rx, ROTOR - 4 + Math.sin(a) * ry);
        ctx.lineTo(f + Math.cos(b) * rx, ROTOR + 4 + Math.sin(b) * ry); ctx.lineTo(f + Math.cos(b) * 9, ROTOR + 4 + Math.sin(b) * 2); ctx.closePath(); ctx.fill();
      });
      /* At speed the blades blur into a bright disc. */
      ctx.fillStyle = low; ctx.strokeStyle = 'rgba(232,242,248,0.5)'; ctx.lineWidth = 0.5;
      [1, 0.8, 0.58].forEach(function (k) { ctx.globalAlpha = on.pull * 0.24; ctx.beginPath(); ctx.ellipse(f, ROTOR, rx * k, ry * k, 0, 0, 7); ctx.fill(); ctx.globalAlpha = on.pull * 0.6; ctx.stroke(); });
      ctx.globalAlpha = 1;
      ctx.fillStyle = K.stops(ctx.createLinearGradient(f - 10, 0, f + 10, 0), [[0, '#27333B'], [0.35, '#E4EEF4'], [1, '#2A363E']]);
      ctx.beginPath(); ctx.moveTo(f - 9.5, ROTOR - 2); ctx.bezierCurveTo(f - 9, ROTOR - 15, f + 9, ROTOR - 15, f + 9.5, ROTOR - 2); ctx.lineTo(f + 8, DEEP - 6); ctx.lineTo(f - 8, DEEP - 6); ctx.closePath(); ctx.fill();
    }

    function arrow(ctx, x, from, to, colour, k) {
      const end = mix(from, to, k), way = Math.sign(to - from), g = ctx.createLinearGradient(0, from, 0, to);
      if (k < 0.03) return;
      K.stops(g, [[0, K.rgba(colour, 0.12)], [1, K.rgba(colour, 0.95)]]);
      ctx.fillStyle = g; const neck = end - way * 15;
      ctx.beginPath(); ctx.moveTo(x - 4.5, from); ctx.lineTo(x - 4.5, neck); ctx.lineTo(x - 12, neck); ctx.lineTo(x, end); ctx.lineTo(x + 12, neck); ctx.lineTo(x + 4.5, neck); ctx.lineTo(x + 4.5, from); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) { const y = from + way * ((time * 38 + i * 36) % 108); ctx.fillStyle = K.stops(ctx.createLinearGradient(0, y - 13, 0, y + 13), [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(x - 13, y - 13, 26, 26); }
      ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = K.stops(ctx.createRadialGradient(x, end, 1, x, end, 46), [[0, K.rgba(colour, 0.3 * k)], [1, K.rgba(colour, 0)]]); ctx.fillRect(x - 46, end - 46, 92, 92); ctx.restore();
    }

    function draw(view) {
      const ctx = view.ctx;
      room.show();
      ctx.fillStyle = '#CFE0EA'; dust.forEach(function (d) { ctx.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(time + d.w)); ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
      car.show();
      /* The ends of the seal and the panel along the side, lowered from the car towards the ceiling. */
      const s = ramp(on.seal, 0, 1), edge = mix(SILL, SKIRT, s), low = on.pull * (0.94 + 0.06 * Math.sin(time * 1.7));
      if (on.fans > 0) { ctx.globalAlpha = ramp(on.fans, 0, 0.7); cut.show(); ctx.globalAlpha = 1; }
      if (s > 0) {
        ctx.fillStyle = K.rgba([5, 9, 13], 0.82 * s); ctx.fillRect(FRONT, CEILING + 0.6, REAR - FRONT, SILL - CEILING);
      }
      if (low > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(FRONT, 0, REAR, 0), c = [72, 118, 255];
        K.stops(g, [[0, K.rgba(c, 0.42 * low)], [0.2, K.rgba(c, 0.66 * low)], [0.5, K.rgba(c, 0.72 * low)], [0.8, K.rgba(c, 0.66 * low)], [1, K.rgba(c, 0.42 * low)]]);
        ctx.fillStyle = g; ctx.fillRect(FRONT, CEILING + 0.5, REAR - FRONT, SILL - CEILING);
        FANS.forEach(function (f) { ctx.fillStyle = K.stops(ctx.createLinearGradient(0, SILL, 0, DEEP), [[0, K.rgba(c, 0.7 * low)], [0.5, K.rgba(c, 0.34 * low)], [1, K.rgba(c, 0)]]); ctx.fillRect(f - DUCT, SILL - 1, DUCT * 2, DEEP - SILL); });
        ctx.restore();
      }
      if (on.fans > 0) { ctx.save(); ctx.globalAlpha = on.fans; rotor(ctx, FANS[0], 1); rotor(ctx, FANS[1], -1); ctx.restore(); }
      if (low > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(0.6, 1.2 / view.s);
        air.forEach(function (a) {
          const i = Math.floor(a.t * 40), n = 2 + Math.floor(a.t * 7), alpha = Math.min(1, a.t * 6, (1 - a.t) * 3.4) * a.w * low; if (alpha < 0.02) return;
          ctx.strokeStyle = K.rgba([206, 226, 255], alpha * 0.85); ctx.beginPath();
          for (let k = Math.max(0, i - n); k <= i; k++) ctx.lineTo(a.pts[k][0], a.pts[k][1]);
          ctx.stroke();
        });
        ctx.restore();
      }
      if (s > 0) {
        /* The side skirt is drawn as a clear dark panel, so the pocket behind it stays in view. */
        ctx.fillStyle = K.rgba([16, 24, 30], mix(0.9, 0.34, on.fans)); ctx.fillRect(FRONT, edge, REAR - FRONT, SILL - edge);
        ctx.fillStyle = K.stops(ctx.createLinearGradient(FRONT, 0, REAR, 0), [[0, 'rgba(200,220,232,0.05)'], [0.3, 'rgba(200,220,232,0.2)'], [0.42, 'rgba(200,220,232,0.05)'], [0.7, 'rgba(200,220,232,0.16)'], [1, 'rgba(200,220,232,0.04)']]); ctx.fillRect(FRONT, edge, REAR - FRONT, SILL - edge);
        ctx.fillStyle = K.rgba([226, 238, 246], 0.9 * s); ctx.fillRect(FRONT, edge - 0.6, REAR - FRONT, 1.2);
        [FRONT, REAR].forEach(function (x) {
          ctx.fillStyle = K.stops(ctx.createLinearGradient(x - 4, 0, x + 4, 0), [[0, '#1B252C'], [0.35, '#D3E0E8'], [0.55, '#7C8F9A'], [1, '#1B252C']]);
          ctx.fillRect(x - 3.6, edge - 1, 7.2, SILL - edge + 3);
        });
      }
      if (on.force > 0) { arrow(ctx, 396.8, 364, 437, [214, 226, 234], ramp(on.force, 0, 0.7)); arrow(ctx, 603.2, 444, 364, [240, 168, 98], ramp(on.force, 0.25, 1)); }
      /* A light that passes slowly along the bodywork. */
      const sweep = 500 + 420 * Math.sin(time * 0.3 + 2.6);
      ctx.save(); ctx.clip(shell); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = K.stops(ctx.createRadialGradient(sweep, 245, 4, sweep, 245, 150), [[0, 'rgba(210,230,242,0.17)'], [1, 'rgba(210,230,242,0)']]); ctx.fillRect(sweep - 150, 95, 300, 300); ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = K.stops(ctx.createRadialGradient(86, 213, 1, 86, 213, 90), [[0, 'rgba(206,230,248,0.55)'], [0.15, 'rgba(190,218,240,0.2)'], [1, 'rgba(190,218,240,0)']]); ctx.fillRect(-10, 120, 190, 190);
      ctx.fillStyle = K.stops(ctx.createRadialGradient(920, 248, 1, 920, 248, 60), [[0, 'rgba(255,86,74,0.4)'], [1, 'rgba(255,86,74,0)']]); ctx.fillRect(860, 188, 120, 120);
    }

    function names(view) {
      const p = view.p, X = view.sx, Y = view.sy, phone = view.phone, roof = Y(36);
      const left = Math.max(X(40), view.W * 0.045);
      view.put('ceiling', left, roof, mix(1, ramp(X(FRONT) - left, 160, 200), ramp(on.seal, 0, 0.5)), 0, phone ? [left + 24, Y(CEILING) - 8] : null);
      view.put('walls', X(FRONT), roof, ramp(on.seal, 0.5, 1) * (phone ? ramp(X(FRONT), 2, 16) : 1), 0.5, [X(FRONT), Y(101)]);
      view.put('skirts', X(500), roof, ramp(on.seal, 0.7, 1), 0.5, [X(500), Y(107)]);
      view.put('fans', X(FANS[1]), roof, ramp(on.fans, 0.5, 1), 0.5, [X(FANS[1]), Y(147)]);
      view.put('pressure', view.W * 0.045, view.H * 0.9, ramp(on.pull, 0.2, 0.6), 0);
      /* The two forces are named once the camera is far enough back to show their arrows. */
      const room0 = ramp(view.bottom - Y(440), 0, 24);
      view.put('required', X(396.8) - 24, Y(402), ramp(on.force, 0.3, 0.7) * room0, 1, phone ? [X(396.8), Y(447)] : null);
      view.put('downforce', X(603.2) + 24, Y(402), ramp(on.force, 0.6, 1) * room0, 0, phone ? [X(603.2), Y(446)] : null);
    }

    window.litScene(stage, {
      camera: [[0, 500, 212, 1060, 900, 440], [0.19, 500, 212, 1010, 880, 440], [0.31, 470, 142, 590, 420], [0.42, 490, 142, 560, 410], [0.53, 500, 132, 440, 380], [0.67, 512, 132, 420, 370], [0.8, 500, 216, 1000, 900, 580], [1, 500, 219, 1040, 900, 580]],
      strips: { above: [['ceiling', 'walls', 'skirts', 'fans']], below: [['required', 'downforce'], ['pressure']] },
      top: CEILING, fade: [[0, 1], [0.1, 0.6], [0.22, 0], [0.92, 0], [1, 1]],
      still: [500, 219, 1060, 1040, 450],
      paint: paint, step: step, draw: draw, names: names
    });
  }
  const held = document.querySelector('.stage--suction');
  if (held) suction(held);

  /* The UNet as solid blocks. Its plan is the sketch in the page itself, which stays there for anyone
     who cannot see the canvas: every block, arrow and number is read from it. The camera follows the
     image down the encoder, through the bottleneck and back up, and then shows the whole network. A pulse
     of data keeps running through the part that has been built. */
  function unet(stage) {
    const LINES = { conv: [[226, 234, 238], 1], skip: [[150, 178, 196], 0.55], pool: [[226, 142, 122], 1], up: [[116, 206, 174], 1], one: [[141, 185, 236], 1] };
    const num = function (el, k) { return parseFloat(el.getAttribute(k)); };
    const when = function (el) { return parseFloat(el.closest('[data-at]').dataset.at); };
    const sketch = stage.querySelector('.unet__sketch');
    const blocks = [], lines = [], heads = [], texts = [], panels = [];
    sketch.querySelectorAll('rect').forEach(function (r) { blocks.push({ x: num(r, 'x'), y: num(r, 'y'), w: num(r, 'width'), h: num(r, 'height'), at: when(r), open: r.classList.contains('u-block--open'), k: 0 }); });
    sketch.querySelectorAll('.u-line').forEach(function (l) {
      const kind = LINES[l.getAttribute('class').match(/u-line--(\w+)/)[1]], d = l.getAttribute('d'), at = when(l), skip = kind === LINES.skip;
      if (!l.classList.contains('draw')) { heads.push({ path: new Path2D(d), at: at, kind: kind }); return; }
      const n = d.match(/[\d.]+/g).map(Number), flat = d.includes('H');
      lines.push({ x0: n[0], y0: n[1], x1: flat ? n[2] : n[0], y1: flat ? n[1] : n[2], at: at, dur: parseFloat(l.dataset.dur), kind: kind, skip: skip });
    });
    sketch.querySelectorAll('text').forEach(function (t) {
      const turned = /translate\(([\d.]+) ([\d.]+)\)/.exec(t.getAttribute('transform') || '');
      texts.push({ text: t.textContent, x: turned ? +turned[1] : num(t, 'x'), y: turned ? +turned[2] : num(t, 'y'), turned: !!turned, at: when(t), cap: t.classList.contains('u-cap'), side: t.classList.contains('u-start') ? 'left' : t.classList.contains('u-end') ? 'right' : 'center' });
    });
    sketch.querySelectorAll('image').forEach(function (m) { const img = new Image(); img.src = m.getAttribute('href'); panels.push({ img: img, x: num(m, 'x'), y: num(m, 'y'), w: num(m, 'width'), h: num(m, 'height'), at: when(m) }); });
    /* The canvas draws it from here on, so the scroll has nothing left to do to the sketch. */
    sketch.querySelectorAll('[data-at]').forEach(function (el) { el.removeAttribute('data-at'); });
    stage.classList.add('is-lit');

    let front = 0, wave = 0, time = 0, room = null;
    const motes = []; for (let i = 0; i < 70; i++) motes.push({ x: between(-200, 1400), y: between(-60, 700), r: between(0.4, 1.3), v: between(2, 9), a: between(0.06, 0.3) });
    const until = function (p) { return p < 0.25 ? mix(0.1, 0.285, p / 0.25) : p + 0.025; };

    /* The last view takes in the whole network, clear of the menu and the fades at the edges. */
    const first = [0, 300, 136, 720, 690, 331], second = [0.08, 250, 170, 660, 580, 304];
    const whole = [0.97, 600, 278, 1300, 1270, 740], still = [600, 300, 1300, 1230, 690];
    function paint(view) {
      const clear = view.moving ? Math.min(0.36, (window.innerHeight < 500 ? 60 : 108) / view.H) : 0.14;
      whole[5] = still[4] = 551 / (0.94 - clear); whole[2] = still[1] = 34 + whole[5] * (0.5 - clear);
      /* The first views keep the noised image clear of the menu. */
      [first, second].forEach(function (c, i) { const s = Math.min(view.W / c[view.phone ? 4 : 3], view.H / c[5]); c[2] = Math.min([136, 170][i], 34 + (view.H / 2 - (view.moving ? window.innerHeight < 500 ? 56 : view.phone ? 84 : 112 : 20)) / s); });
      room = view.layer(-500, -260, 2200, 1140, 1100);
      const g = room.g;
      g.fillStyle = K.stops(g.createRadialGradient(600, 360, 40, 600, 330, 860), [[0, 'rgba(50,80,102,0.5)'], [0.5, 'rgba(28,48,64,0.3)'], [1, 'rgba(' + K.TUNNEL + ',0)']]); g.fillRect(-500, -260, 2200, 1140);
      /* One faint shelf of light for each resolution. */
      [[150, 110], [272, 82], [372, 60], [456, 44], [530, 34]].forEach(function (r) { g.fillStyle = K.stops(g.createRadialGradient(600, 0, 10, 600, 0, 760), [[0, 'rgba(160,196,220,0.17)'], [1, 'rgba(160,196,220,0)']]); g.save(); g.translate(0, r[0] + 4); g.scale(1, 0.016); g.fillRect(-300, -760, 1800, 1520); g.restore(); });
    }

    function step(dt, p) {
      time += dt;
      const target = until(p); front += clamp(target - front, -0.9 * dt, Math.max(0.3, (target - front) * 2.4) * dt);
      wave += dt * mix(0.1, 0.17, clamp(front, 0, 1)); if (wave > Math.min(front, 1) + 0.05) wave = -0.02;
      blocks.forEach(function (b) {
        b.k = toward(b.k, front > b.at ? 1 : 0, dt * 2.6);
        b.hot = Math.exp(-Math.pow((wave - b.at - 0.014) / 0.017, 2)) + Math.exp(-Math.pow((front - b.at - 0.02) / 0.02, 2)) * 0.5 * (front < 0.95 ? 1 : 0);
      });
      motes.forEach(function (m) { m.x += m.v * dt; if (m.x > 1400) m.x = -200; });
    }

    function slab(ctx, b) {
      const e = 1 - Math.pow(1 - b.k, 3), h = b.h * e, y = b.y + b.h - h, x = b.x, w = b.w, dx = w < 5 ? 6 : Math.max(3, b.h * 0.15), dy = -Math.max(2, b.h * 0.045), hot = Math.min(1, b.hot);
      if (e < 0.01) return;
      ctx.globalAlpha = Math.min(1, b.k * 3);
      /* Side, top, then the face towards us. */
      const flank = ctx.createLinearGradient(x + w, 0, x + w + dx, 0);
      K.stops(flank, b.open ? [[0, 'rgba(70,98,116,0.42)'], [1, 'rgba(40,60,74,0.25)']] : [[0, K.rgba(K.blend([92, 116, 130], [120, 176, 236], hot), 1)], [1, K.rgba(K.blend([40, 56, 68], [60, 110, 176], hot), 1)]]);
      ctx.fillStyle = flank; ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + dx, y + dy); ctx.lineTo(x + w + dx, y + h + dy); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = b.open ? 'rgba(190,214,228,0.3)' : K.rgba(K.blend([226, 238, 244], [236, 248, 255], hot), 1);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.lineTo(x + w + dx, y + dy); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
      const face = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
      if (b.open) K.stops(face, [[0, 'rgba(60,88,106,0.5)'], [1, 'rgba(24,40,52,0.6)']]);
      else K.stops(face, [[0, K.rgba(K.blend([206, 222, 230], [224, 242, 255], hot), 1)], [0.35, K.rgba(K.blend([150, 172, 184], [150, 204, 255], hot), 1)], [1, K.rgba(K.blend([84, 106, 120], [84, 146, 232], hot), 1)]]);
      ctx.fillStyle = face; ctx.fillRect(x, y, w, h);
      /* Fine lines for the layers of channels. */
      if (w > 8) { ctx.strokeStyle = b.open ? 'rgba(200,222,234,0.14)' : 'rgba(18,32,42,0.24)'; ctx.lineWidth = 0.35; ctx.beginPath(); for (let i = x + 2.2; i < x + w - 0.5; i += 2.2) { ctx.moveTo(i, y); ctx.lineTo(i, y + h); } ctx.stroke(); }
      ctx.strokeStyle = b.open ? 'rgba(190,214,228,0.75)' : 'rgba(244,250,253,0.7)'; ctx.lineWidth = 0.6; ctx.strokeRect(x, y, w, h);
      if (hot > 0.03) {
        const cx = x + w / 2, cy = y + h / 2, r = Math.max(w, h) * 0.5 + 26;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hot;
        ctx.translate(cx, cy); ctx.scale((w / 2 + 30) / r, 1); ctx.fillStyle = K.stops(ctx.createRadialGradient(0, 0, 1, 0, 0, r), [[0, 'rgba(96,160,255,0.42)'], [1, 'rgba(96,160,255,0)']]); ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
      }
    }

    function draw(view) {
      const ctx = view.ctx;
      room.show();
      ctx.fillStyle = '#BCD3E0'; motes.forEach(function (m) { ctx.globalAlpha = m.a; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.fill(); });
      ctx.lineCap = 'round';
      lines.forEach(function (l) {
        const k = clamp((front - l.at) / l.dur, 0, 1); if (k <= 0) return;
        /* A path runs out of the near side of a block, past its depth, and stops short of the next. */
        const x1 = mix(l.x0, l.x1, k), y1 = mix(l.y0, l.y1, k), c = l.kind[0];
        ctx.globalAlpha = l.kind[1]; ctx.strokeStyle = K.rgba(c, l.skip ? 0.5 : 0.85); ctx.lineWidth = l.skip ? 1.1 : 1.4;
        ctx.beginPath(); ctx.moveTo(l.x0, l.y0); ctx.lineTo(x1, y1); ctx.stroke();
        const t = (wave - l.at) / l.dur;
        if (k === 1 && t > 0 && t < 1.25) {
          const a = clamp(t, 0, 1), b = clamp(t - (l.skip ? 0.3 : 0.6), 0, 1), px = mix(l.x0, l.x1, a), py = mix(l.y0, l.y1, a), qx = mix(l.x0, l.x1, b), qy = mix(l.y0, l.y1, b);
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - clamp((t - 1) * 4, 0, 1);
          ctx.strokeStyle = K.stops(ctx.createLinearGradient(qx, qy, px + 0.01, py + 0.01), [[0, 'rgba(120,180,255,0)'], [1, 'rgba(214,234,255,1)']]); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(px, py); ctx.stroke();
          ctx.fillStyle = K.stops(ctx.createRadialGradient(px, py, 0.5, px, py, 15), [[0, 'rgba(190,220,255,0.95)'], [0.25, 'rgba(120,176,255,0.45)'], [1, 'rgba(120,176,255,0)']]); ctx.fillRect(px - 15, py - 15, 30, 30); ctx.restore();
        }
      });
      ctx.lineWidth = 1.4;
      panels.forEach(function (m) {
        const k = ramp(front, m.at, m.at + 0.05); if (k <= 0) return;
        ctx.globalAlpha = k;
        ctx.fillStyle = K.stops(ctx.createRadialGradient(m.x + m.w / 2, m.y + m.h / 2, 20, m.x + m.w / 2, m.y + m.h / 2, 96), [[0, 'rgba(150,190,216,0.3)'], [1, 'rgba(150,190,216,0)']]); ctx.fillRect(m.x - 56, m.y - 56, m.w + 112, m.h + 112);
        ctx.fillStyle = '#4C6170'; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + 4, m.y - 3); ctx.lineTo(m.x + m.w + 4, m.y - 3); ctx.lineTo(m.x + m.w + 4, m.y + m.h - 3); ctx.lineTo(m.x + m.w, m.y + m.h); ctx.lineTo(m.x + m.w, m.y); ctx.closePath(); ctx.fill();
        if (m.img.complete && m.img.naturalWidth) ctx.drawImage(m.img, m.x, m.y, m.w, m.h);
        ctx.strokeStyle = 'rgba(230,240,246,0.75)'; ctx.lineWidth = 0.7; ctx.strokeRect(m.x, m.y, m.w, m.h);
      });
      blocks.forEach(function (b) { slab(ctx, b); });
      ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
      heads.forEach(function (h) { const k = ramp(front, h.at, h.at + 0.01); if (k > 0) { ctx.globalAlpha = k * (h.kind[1] === 1 ? 1 : 0.8); ctx.strokeStyle = K.rgba(h.kind[0], 1); ctx.stroke(h.path); } });
    }

    /* The sketch's own numbers and captions, at a readable size however close the camera is. */
    function names(view) {
      const ctx = view.ctx, px = 13 * view.s;
      if (px < 7) return;
      view.screen(); ctx.textBaseline = 'alphabetic';
      texts.forEach(function (t) {
        const k = ramp(front, t.at, t.at + 0.02); if (k <= 0) return;
        const x = view.sx(t.x), y = view.sy(t.y); if (x < -80 || x > view.W + 80 || y < -20 || y > view.H + 20) return;
        if (px < 9 && !t.cap) return;
        ctx.globalAlpha = k * ramp(y, view.moving ? 74 : 4, view.moving ? 104 : 16) * (1 - ramp(y, view.H * 0.86, view.H * 0.93)); ctx.fillStyle = t.cap ? '#E6ECEE' : '#B4C2C9'; ctx.textAlign = t.side;
        ctx.font = (t.cap ? 500 : 400) + ' ' + clamp(px * (t.cap ? 0.94 : 1), 8, 15).toFixed(1) + 'px "Instrument Sans", Arial, sans-serif';
        /* On a phone a word shows only while all of it is on the screen. */
        if (view.phone && !t.turned) {
          const w = ctx.measureText(t.text).width, left = x - w * ({ right: 1, end: 1, center: 0.5 }[t.side] || 0);
          ctx.globalAlpha *= ramp(Math.min(left, view.W - left - w), 2, 14);
        }
        if (t.turned) { ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 2); ctx.fillText(t.text, 0, 0); ctx.restore(); } else ctx.fillText(t.text, x, y);
      });
    }

    panels.forEach(function (m) { if (!view0.moving) m.img.addEventListener('load', function () { if (view0.again) view0.again(); }); });
    view0.again = window.litScene(stage, {
      camera: [first, second, [0.23, 340, 400, 640, 300], [0.3, 470, 490, 560, 300], [0.39, 540, 500, 560, 300], [0.5, 640, 470, 620, 300], [0.66, 800, 330, 700, 320], [0.8, 920, 200, 640, 300], [0.9, 1000, 114, 580, 290], [0.92, 1000, 116, 600, 300], whole].map(function (c) { if (!c[5]) c[5] = c[3] * 0.46; return c; }),
      still: still, fade: [[0, 1], [0.06, 0.5], [0.14, 0], [0.93, 0], [1, 1]],
      paint: paint, step: step, draw: draw, names: names
    });
  }
  const view0 = { moving: document.documentElement.classList.contains('has-motion'), again: null };
  const network = document.querySelector('.stage--unet');
  if (network) unet(network);
})();
