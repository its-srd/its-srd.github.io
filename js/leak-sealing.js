/* Leak sealing scene. A lit side view of the pipe wall, the leak hole and the sand, drawn on a canvas.
   The scroll sets the chapter (water, gel, filling, smaller pieces) and the camera; the flow and the
   pieces then move in real time, so nothing freezes when the scroll stops. It is an illustration, not
   a CFD result. Units: 15 to the millimetre, x = 0 at the middle of the hole, y = 0 where sand meets wall. */
(function () {
  'use strict';

  const stage = document.querySelector('.stage--leak');
  const canvas = stage && stage.querySelector('.leak__scene');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;
  const moving = document.documentElement.classList.contains('has-motion');

  const HOLE = 37.5, WALL = 120, FLOOR = 390, R = 7.5;
  const VIEW = 560, MIDDLE = 130, ZOOM = 1.95;
  const TUNNEL = '10, 20, 27';
  /* Resting places in the hole as x, y: 1 mm pieces behind and in front, then the smaller sizes. */
  const BACK = [[24.8,8.0],[26.2,23.6],[22.9,38.8],[-24.3,8.0],[5.4,8.0],[-4.5,20.0],[1.8,34.0],[-21.6,23.2],[-18.0,38.4],[-3.2,48.8],[-16.3,56.8],[-2.6,64.4],[-27.8,67.2],[-24.2,82.4],[12.3,68.0],[-4.6,79.6],[0.7,94.0],[13.7,102.4],[-8.2,106.4],[-25.8,98.0],[5.2,115.2],[27.5,109.2],[-24.2,113.6]];
  const FRONT = [[-10.3,8.0],[-20.4,19.6],[8.8,8.0],[-25.0,34.4],[2.1,22.0],[-7.8,34.0],[-25.8,50.0],[0.4,47.2],[-27.0,65.6],[-3.9,62.0],[-25.1,80.8],[-23.9,96.4],[-4.4,77.6],[19.1,19.6],[-22.0,111.6],[7.4,87.6],[26.1,33.2],[4.5,102.8],[-6.0,114.0],[27.8,48.8],[20.9,95.2],[18.5,110.4]];
  const MID = [[-15.5,67.1],[16.2,71.2],[19.2,9.2],[-32.0,24.9],[12.2,66.6],[29.2,101.1],[11.0,74.1],[8.8,53.6],[30.2,5.6],[-10.6,51.1],[14.3,50.1],[14.0,58.3],[-29.9,15.0],[7.9,36.9],[32.1,11.0],[-11.8,92.6],[16.2,82.8],[33.2,106.9],[27.6,83.3],[6.7,115.1],[-32.4,107.4],[-28.8,4.8],[-10.9,22.0],[7.7,60.7],[30.5,76.3],[29.3,19.9],[14.5,29.6],[-12.6,72.3],[22.9,61.6],[30.4,69.8],[-16.3,102.7],[-32.5,91.8],[-2.7,89.2],[19.5,77.3],[-7.1,102.9],[31.5,94.2],[-32.6,101.1],[-1.2,12.1],[15.8,37.3],[31.6,63.9],[-9.3,43.9],[23.9,69.5],[5.3,76.4],[-16.2,47.1],[-13.7,82.5],[-18.3,87.8],[-20.3,8.7],[-15.2,41.0],[-6.5,95.3],[-31.1,116.1],[22.0,3.2],[-16.3,54.5],[-33.1,43.3],[14.1,43.1],[2.6,35.0],[-14.6,59.9],[-33.7,55.8],[-33.9,9.3],[32.0,25.4],[31.9,114.5],[32.3,87.6],[7.9,31.1],[5.8,70.1],[33.4,40.5],[-11.1,98.4],[17.5,63.9],[20.2,54.9],[25.3,11.6],[34.2,16.6],[-0.7,5.1],[-7.8,86.8],[-33.6,73.6],[-19.0,71.4],[32.4,58.1],[33.3,81.1],[21.3,85.2],[-16.0,76.9],[-26.1,10.3],[-33.8,86.3],[-34.0,19.8],[-16.3,29.3],[-0.1,94.1],[25.0,76.9],[-6.3,17.0],[19.8,42.9],[27.6,106.4],[-34.2,3.2],[-23.1,3.7],[-33.9,30.3]];
  const FINE = [[17.1,67.4],[-11.5,89.0],[12.4,95.3],[25.7,73.3],[9.3,69.0],[3.6,112.4],[12.9,34.4],[10.4,17.4],[-28.2,104.3],[-7.7,23.8],[-17.2,3.3],[17.3,32.0],[11.5,77.6],[-35.1,69.1],[-34.8,60.2],[11.2,62.6],[12.8,102.8],[28.5,15.6],[34.9,70.4],[-30.0,20.2],[-34.7,77.3],[-12.1,102.5],[14.1,77.2],[35.5,44.5],[-11.3,16.2],[-20.0,42.9],[2.8,117.7],[-11.1,57.5],[-29.7,9.4],[24.4,65.4],[4.4,39.9],[11.3,31.8],[12.7,46.8],[4.4,64.6],[-5.1,92.0],[11.9,38.5],[-35.5,112.3],[22.8,72.9],[34.6,66.1],[11.3,24.7],[-16.2,34.4],[34.9,54.2],[-29.8,73.7],[1.8,69.6],[29.5,110.8],[13.8,117.2],[2.8,30.5],[-13.2,48.8],[-15.1,105.9],[-19.4,62.3],[34.1,4.9],[10.2,45.4],[11.1,117.0],[32.9,97.8],[26.5,114.2],[8.7,57.2],[4.5,58.9],[35.2,28.3],[24.6,103.2],[-30.1,57.9],[19.2,46.3],[-14.3,115.6],[-35.1,40.1],[20.3,69.8],[34.4,21.5],[-35.5,12.6],[28.6,2.1],[26.1,3.7],[-35.0,81.4],[-11.4,66.3],[34.7,84.4],[-10.8,84.8],[35.4,90.3],[-33.3,97.1],[35.5,77.2],[28.5,90.8],[-35.1,63.2],[-30.4,88.2],[15.1,53.9],[32.9,102.8],[16.2,3.3],[-34.5,51.9],[25.3,58.8],[26.9,24.3],[-15.6,96.3],[26.1,7.3],[11.0,48.6],[-13.1,63.6],[23.5,8.1],[-7.2,53.3],[-32.8,111.9],[-14.3,51.2],[34.5,36.7],[3.0,115.2],[19.4,50.1],[12.7,55.0],[35.4,24.0],[35.3,101.3],[9.8,40.1],[-10.1,69.2],[28.0,64.9],[-10.1,54.9],[34.3,74.3],[19.6,59.0],[-25.9,26.2],[-34.9,36.5],[25.1,87.9],[-33.7,46.9],[-34.7,94.9],[26.4,61.7],[35.2,12.9],[28.6,116.6],[35.3,9.8],[25.4,117.3],[10.1,111.1],[-20.3,58.2],[-28.2,22.9],[0.6,38.5],[13.0,98.6],[-15.3,92.2],[-35.3,34.0],[18.9,73.8],[-12.3,26.7],[1.7,55.8],[-26.4,1.9],[11.3,27.6],[21.9,81.2],[16.3,46.9],[28.0,9.0],[7.1,65.1],[-5.6,25.5],[-32.5,39.9],[-27.9,88.6],[-10.9,107.1],[10.5,21.2],[-23.3,58.1],[-12.3,46.4],[-22.4,42.4],[-4.0,14.1],[10.7,113.6],[28.0,88.1],[23.8,41.1],[-13.0,108.7],[35.2,62.0],[35.5,98.4],[27.6,57.9],[4.9,54.8],[-35.5,115.0],[13.3,80.4],[7.9,43.4],[23.2,56.8],[-22.5,72.8],[17.3,87.7],[-3.5,1.9],[26.7,109.8],[-14.5,99.2],[35.4,2.1],[16.7,55.9],[34.5,33.6],[35.1,30.9],[29.5,60.7],[-14.9,25.7],[-12.9,78.8],[-17.0,50.7],[-17.2,84.1],[-3.7,101.2],[18.2,29.0],[2.6,73.3],[-19.0,5.3],[35.1,117.4],[-9.0,90.2],[20.7,66.6],[-35.4,104.6],[-12.5,105.0],[-8.7,48.1],[-14.7,86.1],[26.8,67.5],[-7.3,99.4],[35.0,94.4],[25.3,80.4],[3.4,67.2],[0.7,32.0],[-4.3,105.4],[-3.1,96.2],[-1.9,8.5],[-33.8,15.7],[9.3,96.0],[29.9,80.2],[32.2,2.1],[32.1,110.2],[7.7,79.2],[-12.8,55.4],[2.0,2.2],[19.3,38.2],[19.1,5.4],[29.1,96.8],[-16.8,80.9],[-14.1,89.0],[-15.7,37.6],[-35.4,117.7],[12.4,70.3],[-4.0,85.9],[35.2,111.4],[35.5,103.9],[32.1,73.1],[-4.0,98.6],[-18.7,65.5],[13.5,61.8],[33.5,7.4],[15.8,101.8],[-35.2,26.7],[8.8,27.0],[-18.7,40.4],[7.6,110.6],[-35.6,98.5],[-30.2,112.7],[-9.5,18.8],[-6.6,20.7],[-29.2,42.0],[-9.6,25.5]];

  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const ramp = function (v, a, b) { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = function (a, b, t) { return a + (b - a) * t; };
  let seed = 11;
  const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const between = function (a, b) { return a + (b - a) * rnd(); };

  /* ---- Materials, drawn once ---- */
  const make = function (w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

  function stone(tone, dark) {
    const c = make(96, 96), g = c.getContext('2d');
    g.beginPath(); g.arc(48, 48, 46, 0, 7); g.clip();
    const body = g.createRadialGradient(34, 28, 2, 48, 50, 50);
    body.addColorStop(0, 'rgb(' + tone.map(function (v) { return Math.min(255, v + 22); }) + ')');
    body.addColorStop(0.42, 'rgb(' + tone + ')');
    body.addColorStop(0.8, 'rgb(' + tone.map(function (v) { return Math.round(v * 0.55); }) + ')');
    body.addColorStop(1, 'rgb(' + tone.map(function (v) { return Math.round(v * 0.25); }) + ')');
    g.fillStyle = body; g.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(40,46,52,0.1)';
      g.beginPath(); g.arc(rnd() * 96, rnd() * 96, 1 + rnd() * 4, 0, 7); g.fill();
    }
    /* Light bounced back from the fluid around it. */
    const rim = g.createRadialGradient(44, 42, 36, 50, 52, 48);
    rim.addColorStop(0, 'rgba(255,196,130,0)'); rim.addColorStop(1, 'rgba(255,196,130,0.3)');
    g.fillStyle = rim; g.fillRect(0, 0, 96, 96);
    if (dark) { g.fillStyle = 'rgba(' + TUNNEL + ',' + dark + ')'; g.fillRect(0, 0, 96, 96); }
    return c;
  }
  const chalk = [[222, 222, 216], [212, 214, 210], [228, 224, 214]];
  const near = chalk.map(function (t) { return stone(t, 0); });
  const far = chalk.map(function (t) { return stone(t, 0.5); });
  const small = [stone([232, 206, 168], 0), stone([224, 194, 152], 0)];

  function grain() {
    const warm = between(0.78, 1.12), c = make(40, 40), g = c.getContext('2d');
    g.translate(20, 20); g.rotate(rnd() * 6.3); g.scale(1, between(0.78, 1)); g.rotate(-0.6);
    const s = g.createRadialGradient(-6, -7, 1, 0, 0, 19);
    const tone = function (k) { return 'rgb(' + [196, 164, 122].map(function (v) { return Math.round(v * k * warm); }) + ')'; };
    s.addColorStop(0, tone(1.1)); s.addColorStop(0.5, tone(0.74)); s.addColorStop(1, tone(0.24));
    g.fillStyle = s; g.beginPath(); g.arc(0, 0, 18.5, 0, 7); g.fill();
    return c;
  }
  const grains = []; for (let i = 0; i < 14; i++) grains.push(grain());

  /* ---- View ---- */
  /* On a phone the names stand in plain strips above and below, and the picture fills what is left. */
  const arrange = window.nameRows();
  let strips = false, top = 0, bottom = 0;
  let W = 0, H = 0, dpr = 1, unit = 1, set = null, setScale = 1, halfWide = 600, shade = null;
  const cam = { z: 1, y: 118 };

  function paintSet() {
    halfWide = W / unit / 2 + 12;
    setScale = Math.min(unit * dpr * ZOOM, 3400 / (halfWide * 2));
    set = make(halfWide * 2 * setScale, (VIEW + 24) * setScale);
    const g = set.getContext('2d');
    const top = MIDDLE - VIEW / 2 - 12, bottom = MIDDLE + VIEW / 2 + 12;
    g.setTransform(setScale, 0, 0, setScale, halfWide * setScale, -top * setScale);
    seed = 29;

    /* Water in a round pipe: bright along the middle, falling away to the top and bottom. */
    let f = g.createLinearGradient(0, WALL, 0, FLOOR);
    f.addColorStop(0, '#0B2230'); f.addColorStop(0.3, '#17465C'); f.addColorStop(0.5, '#1C5168'); f.addColorStop(0.78, '#123648'); f.addColorStop(1, '#081A25');
    g.fillStyle = f; g.fillRect(-halfWide, WALL, halfWide * 2, FLOOR - WALL);
    f = g.createLinearGradient(-HOLE, 0, HOLE, 0);
    f.addColorStop(0, '#071722'); f.addColorStop(0.5, '#1A4C62'); f.addColorStop(1, '#071722');
    g.fillStyle = f; g.fillRect(-HOLE, 0, HOLE * 2, WALL + 1);

    /* Sand: packed grains, no two rows alike. */
    g.fillStyle = '#17130E'; g.fillRect(-halfWide, top, halfWide * 2, -top);
    for (let y = top - 4, row = 0; y < -3.4; y += 6.1, row++) {
      for (let x = -halfWide - 6 + (row % 2) * 3.7; x < halfWide + 6; x += 7.4) {
        const r = between(3.5, 4.7), px = x + between(-1, 1), py = Math.min(y + between(-0.9, 0.9), -r + 0.5);
        g.drawImage(grains[Math.floor(rnd() * 14)], px - r, py - r, r * 2, r * 2);
      }
    }
    f = g.createLinearGradient(0, top, 0, 0);
    f.addColorStop(0, 'rgba(' + TUNNEL + ',0.9)'); f.addColorStop(0.55, 'rgba(' + TUNNEL + ',0.42)'); f.addColorStop(1, 'rgba(' + TUNNEL + ',0.12)');
    g.fillStyle = f; g.fillRect(-halfWide, top, halfWide * 2, -top);

    /* Steel wall, cut through. */
    const plate = function (x0, x1, y0, y1) {
      const m = g.createLinearGradient(0, y0, 0, y0 + WALL);
      m.addColorStop(0, '#5C6E79'); m.addColorStop(0.07, '#3E4F5A'); m.addColorStop(0.5, '#2B3A44'); m.addColorStop(0.92, '#22303A'); m.addColorStop(1, '#3B4C57');
      g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
      g.fillStyle = m; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      for (let i = 0; i < (x1 - x0) * 2.2; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.07)';
        g.fillRect(between(x0 - 30, x1), between(y0, y1), between(6, 60), between(0.3, 0.9));
      }
      g.restore();
    };
    plate(-halfWide, -HOLE, 0, WALL); plate(HOLE, halfWide, 0, WALL); plate(-halfWide, halfWide, FLOOR, bottom);
    /* Light catches the edges, most of all around the hole. */
    [-1, 1].forEach(function (s) {
      const glow = g.createLinearGradient(s * HOLE, 0, s * (HOLE + 90), 0);
      glow.addColorStop(0, 'rgba(206,226,236,0.2)'); glow.addColorStop(0.12, 'rgba(206,226,236,0.08)'); glow.addColorStop(1, 'rgba(206,226,236,0)');
      g.fillStyle = glow; g.fillRect(s > 0 ? HOLE : -HOLE - 90, 0, 90, WALL);
      const line = g.createLinearGradient(s * HOLE, 0, s * halfWide, 0);
      line.addColorStop(0, 'rgba(226,238,244,0.72)'); line.addColorStop(0.35, 'rgba(190,208,218,0.4)'); line.addColorStop(1, 'rgba(190,208,218,0.1)');
      g.strokeStyle = line; g.lineWidth = 1.1; g.beginPath();
      g.moveTo(s * halfWide, WALL); g.lineTo(s * (HOLE + 2), WALL); g.lineTo(s * HOLE, WALL - 2); g.lineTo(s * HOLE, 1); g.lineTo(s * halfWide, 0.6); g.stroke();
    });
    g.fillStyle = 'rgba(190,208,218,0.35)'; g.fillRect(-halfWide, FLOOR - 0.5, halfWide * 2, 1);
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    W = box.width; H = box.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2400000 / (W * H)));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    strips = window.innerWidth < 860 || window.innerHeight < 500;
    top = strips ? (moving ? (window.innerHeight < 500 ? 52 : 86) : 4) + 32 : 0; bottom = H - (strips ? 32 : 0);
    unit = (bottom - top) / (strips ? VIEW * 0.78 : VIEW);
    paintSet();
    shade = make(canvas.width, canvas.height);
    const g = shade.getContext('2d'), w = shade.width, h = shade.height;
    const fade = function (x0, y0, x1, y1, stops) {
      const l = g.createLinearGradient(x0, y0, x1, y1);
      stops.forEach(function (s) { l.addColorStop(s[0], 'rgba(' + TUNNEL + ',' + s[1] + ')'); });
      g.fillStyle = l; g.fillRect(0, 0, w, h);
    };
    if (strips) fade(0, 0, 0, h, [[0, 1], [top / H, 1], [top / H + 0.07, 0], [bottom / H - 0.08, 0], [bottom / H, 1], [1, 1]]);
    else fade(0, 0, 0, h, [[0, 1], [0.1, 0.55], [0.24, 0], [0.84, 0], [0.95, 0.72], [1, 1]]);
    if (W > 860) fade(0, 0, w, 0, [[0, 0.96], [0.2, 0.3], [0.36, 0], [0.64, 0], [0.8, 0.3], [1, 0.96]]);
    else fade(0, 0, w, 0, [[0, 0.5], [0.2, 0], [0.8, 0], [1, 0.5]]);
  }

  /* ---- What moves ---- */
  const scroll = { p: moving ? 0 : 1 };
  const phone = window.innerWidth < 860;
  let front = -900, gel = 0, leak = 1, gate = 0;
  const reach = phone ? 380 : 760;

  /* Speed of the fluid: along the pipe, towards the hole, up through it and out into the sand. */
  const vel = { x: 0, y: 0 };
  function flowAt(x, y) {
    const pull = 3600 * leak;
    if (y > WALL) {
      const e = (y - (WALL + FLOOR) / 2) / ((FLOOR - WALL) / 2), rise = y - WALL + 32, d = x * x + rise * rise;
      vel.x = 64 * (1 - e * e * e * e) - pull * x / d; vel.y = -pull * rise / d;
    } else if (y > 0) {
      vel.x = -x * 0.6; vel.y = -pull * 3.1416 / (HOLE * 2) * (1.25 - 0.5 * x * x / (HOLE * HOLE));
    } else {
      const d = Math.max(700, x * x + (y - 14) * (y - 14));
      vel.x = pull * 1.1 * x / d; vel.y = pull * 1.1 * (y - 14) / d;
    }
  }
  const streaks = [];
  function launch(s, anywhere) {
    if (rnd() < 0.4) { s.x = between(-190, 30); s.y = between(WALL + 6, WALL + 120); } else { s.x = between(-reach, reach); s.y = between(WALL + 8, FLOOR - 8); }
    s.age = anywhere ? between(0, 3) : 0; s.life = between(2.4, 5.5);
  }
  for (let i = 0; i < (phone ? 150 : 280); i++) { const s = {}; launch(s, true); streaks.push(s); }

  /* Pieces in plain water drift in, sink and settle on the bottom. */
  const sinkers = [];
  function drop(s, first) { s.x = between(-reach * 0.75, reach * 0.35); s.y = between(WALL + 22, WALL + 90); s.age = first ? -between(0, 1.6) : -between(0, 0.8); s.rest = 0; s.fall = 0; s.k = Math.floor(rnd() * 3); }
  for (let i = 0; i < (phone ? 12 : 22); i++) { const s = {}; drop(s, true); sinkers.push(s); }

  /* Pieces held up by the gel. Depth sets their size and how much light they get. */
  const carried = [];
  for (let i = 0; i < (phone ? 46 : 88); i++) {
    const d = i / (phone ? 46 : 88);
    carried.push({ x: between(-reach, reach), y: between(WALL + 14, FLOOR - 12), r: R * mix(0.66, 1.06, d), img: (d < 0.4 ? far : near)[i % 3], a: d < 0.4 ? 0.8 : 1 });
  }

  /* Pieces that end up in the hole, the ones nearest the sand first. */
  const fillers = BACK.map(function (p) { return { p: p, back: true }; }).concat(FRONT.map(function (p) { return { p: p, back: false }; }));
  fillers.sort(function (a, b) { return a.p[1] - b.p[1]; });
  fillers.forEach(function (f, i) { f.t = 0; f.on = false; f.x0 = between(-330, -210); f.y0 = between(WALL + 40, WALL + 190); f.img = (f.back ? far : near)[i % 3]; f.len = between(1.7, 2.4); });
  const fines = MID.map(function (p) { return { p: p, r: 2.7, t: 0 }; }).concat(FINE.map(function (p) { return { p: p, r: 1.25, t: 0 }; }));
  fines.sort(function (a, b) { return a.p[1] + a.p[0] * 0.15 - b.p[1] - b.p[0] * 0.15; });

  const wanted = function () {
    const p = scroll.p;
    return {
      front: p < 0.27 ? -900 : mix(-760, 900, clamp((p - 0.27) / 0.1, 0, 1)),
      big: Math.round(fillers.length * clamp((p - 0.42) / 0.22, 0, 1)),
      fine: Math.round(fines.length * clamp((p - 0.75) / 0.17, 0, 1))
    };
  };

  function step(dt) {
    const want = wanted();
    front += clamp(want.front - front, -1500 * dt, 900 * dt);
    gel = ramp(front, -60, 120);

    gate -= dt;
    fillers.forEach(function (f, i) {
      if (i < want.big) { if (!f.on && gate <= 0) { f.on = true; gate = 0.045; } } else f.on = false;
      f.t = clamp(f.t + (f.on ? dt / f.len : -dt * 1.6), 0, 1);
    });
    let landed = 0, closed = 0;
    fillers.forEach(function (f) { if (f.t > 0.95) landed++; });
    fines.forEach(function (f, i) { f.t = clamp(f.t + (i < want.fine ? dt * 1.5 : -dt * 3), 0, 1); closed += f.t; });
    /* The leak falls as the hole fills, most of all with the smaller pieces. It never quite stops. */
    const target = (1 - 0.5 * landed / fillers.length) * (1 - 0.9 * closed / fines.length);
    leak += (target - leak) * Math.min(1, dt * 2.5);

    streaks.forEach(function (s) {
      flowAt(s.x, s.y); s.vx = vel.x; s.vy = vel.y;
      s.x += s.vx * dt; s.y += s.vy * dt; s.age += dt;
      if (s.y < 0) s.age += dt * 1.2;
      if (s.y < WALL + 1 && s.y > 0 && Math.abs(s.x) > HOLE - 1.5) { if (s.y > WALL - 14) s.y = WALL + 2; else s.x = clamp(s.x, -HOLE + 2, HOLE - 2); }
      if (s.age > s.life || s.x > reach + 20) launch(s, false);
    });
    if (scroll.p > 0.16 || sinkers[0].seen) sinkers.forEach(function (s) {
      s.seen = scroll.p > 0.16;
      if (!s.seen) { drop(s, true); return; }
      s.age += dt; if (s.age < 0) return;
      const bed = FLOOR - R;
      if (s.y < bed) { s.fall = Math.min(95, s.fall + 130 * dt); s.y = Math.min(bed, s.y + s.fall * dt); s.x += 46 * dt; } else { s.rest += dt; s.x += 46 * Math.exp(-s.rest * 2.2) * dt; if (s.rest > 3.4) drop(s, false); }
    });
    carried.forEach(function (c) {
      const e = (c.y - (WALL + FLOOR) / 2) / ((FLOOR - WALL) / 2);
      c.x += 61 * (1 - e * e * e * e) * dt + 4 * dt;
      if (c.x > reach + 20) { c.x = -reach - 20; c.y = between(WALL + 14, FLOOR - 12); }
    });
  }
  /* Arriving from elsewhere on the page: be where the scroll says at once. */
  function settle() {
    const want = wanted();
    front = want.front;
    fillers.forEach(function (f, i) { f.on = i < want.big; f.t = f.on ? 1 : 0; });
    fines.forEach(function (f, i) { f.t = i < want.fine ? 1 : 0; });
    for (let i = 0; i < 70; i++) step(0.05);
  }

  /* ---- Drawing ---- */
  function aim() {
    const p = scroll.p;
    if (!moving) { cam.z = 1.12; cam.y = 102; return; }
    const a = ramp(p, 0.38, 0.56), b = ramp(p, 0.7, 0.82);
    cam.z = 1 + 0.03 * Math.min(1, p / 0.38) + 0.5 * a + (ZOOM - 1.53) * b;
    cam.y = mix(mix(118, 72, a), 50, b);
  }
  const ball = function (img, x, y, r) { ctx.drawImage(img, x - r, y - r, r * 2, r * 2); };
  function gelShape() {
    const bulge = 70;
    ctx.beginPath(); ctx.moveTo(-halfWide, WALL); ctx.lineTo(Math.min(front, halfWide) - bulge, WALL);
    ctx.bezierCurveTo(front + bulge * 0.5, WALL + 40, front + bulge * 0.5, FLOOR - 40, Math.min(front, halfWide) - bulge, FLOOR);
    ctx.lineTo(-halfWide, FLOOR); ctx.closePath();
  }

  function draw() {
    aim();
    const k = unit * cam.z * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgb(' + TUNNEL + ')'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, canvas.width / 2, (top + bottom) / 2 * dpr - cam.y * k);
    ctx.drawImage(set, -halfWide, MIDDLE - VIEW / 2 - 12, set.width / setScale, set.height / setScale);

    if (front > -700) {
      let g = ctx.createLinearGradient(0, WALL, 0, FLOOR);
      g.addColorStop(0, 'rgba(70,40,18,0.9)'); g.addColorStop(0.28, 'rgba(146,88,40,0.86)'); g.addColorStop(0.5, 'rgba(170,106,52,0.84)'); g.addColorStop(0.78, 'rgba(112,66,30,0.88)'); g.addColorStop(1, 'rgba(46,26,14,0.92)');
      ctx.fillStyle = g; gelShape(); ctx.fill();
      if (front < halfWide + 60) { ctx.strokeStyle = 'rgba(255,214,164,0.5)'; ctx.lineWidth = 1.4; ctx.stroke(); }
      if (gel > 0) {
        g = ctx.createLinearGradient(-HOLE, 0, HOLE, 0);
        g.addColorStop(0, 'rgba(52,29,14,0.94)'); g.addColorStop(0.5, 'rgba(166,102,48,0.9)'); g.addColorStop(1, 'rgba(52,29,14,0.94)');
        ctx.globalAlpha = gel; ctx.fillStyle = g; ctx.fillRect(-HOLE + 0.5, 0, HOLE * 2 - 1, WALL + 0.5); ctx.globalAlpha = 1;
      }
    }

    const shown = function (c) { return clamp((front - 30 - c.x) / 70, 0, 1) * c.a; };
    carried.forEach(function (c) { if (c.a < 1) { ctx.globalAlpha = shown(c); if (ctx.globalAlpha > 0.01) ball(c.img, c.x, c.y, c.r); } });

    /* Light where the leak meets the sand. */
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1;
    const tint = [mix(96, 240, gel), mix(178, 160, gel), mix(214, 84, gel)].map(Math.round).join(',');
    const spot = ctx.createRadialGradient(0, -4, 2, 0, -4, 130);
    spot.addColorStop(0, 'rgba(' + tint + ',' + (0.1 + 0.5 * leak).toFixed(3) + ')'); spot.addColorStop(0.35, 'rgba(' + tint + ',' + (0.03 + 0.17 * leak).toFixed(3) + ')'); spot.addColorStop(1, 'rgba(' + tint + ',0)');
    ctx.fillStyle = spot; ctx.fillRect(-130, -134, 260, 134);

    /* Flow lines. */
    ctx.lineCap = 'round';
    streaks.forEach(function (s) {
      const fade = Math.min(1, s.age * 2, (s.life - s.age) * 1.4); if (fade <= 0) return;
      const inGel = s.y > WALL ? s.x < front : gel > 0.5;
      const speed = Math.hypot(s.vx, s.vy), tail = s.y < 0 ? 0.16 : 0.2;
      ctx.strokeStyle = (inGel ? 'rgba(255,206,146,' : 'rgba(150,214,240,') + (fade * clamp(0.1 + speed / 420, 0.1, 0.55)).toFixed(3) + ')';
      ctx.lineWidth = s.y < WALL ? 1.2 : 1;
      ctx.beginPath(); ctx.moveTo(s.x - s.vx * tail, s.y - s.vy * tail); ctx.lineTo(s.x, s.y); ctx.stroke();
    });
    ctx.globalCompositeOperation = 'source-over';

    if (scroll.p > 0.16 && front < 900) sinkers.forEach(function (s) {
      if (s.age < 0) return;
      ctx.globalAlpha = Math.min(1, s.age * 2.5, Math.max(0, (3.4 - s.rest) * 2)) * clamp((s.x - front) / 60, 0, 1);
      if (ctx.globalAlpha > 0.01) ball(near[s.k], s.x, s.y, R);
    });

    const place = function (f) {
      if (f.t <= 0) return;
      const mx = f.p[0] * 0.8, my = WALL + 8;
      let x, y;
      if (f.t < 0.68) {
        const u = f.t / 0.68, v = 1 - u;
        x = v * v * f.x0 + 2 * v * u * (mx - 30) + u * u * mx; y = v * v * f.y0 + 2 * v * u * (f.y0 - 10) + u * u * my;
      } else {
        const u = (f.t - 0.68) / 0.32, e = 1 - (1 - u) * (1 - u);
        x = mix(mx, f.p[0], e); y = mix(my, f.p[1], e);
      }
      ctx.globalAlpha = Math.min(1, f.t * 7);
      ball(f.img, x, y, R);
    };
    fillers.forEach(function (f) { if (f.back) place(f); });
    fines.forEach(function (f, i) { if (f.t > 0) { const e = 1 - (1 - f.t) * (1 - f.t); ctx.globalAlpha = e; ball(small[i % 2], f.p[0], f.p[1] + 16 * (1 - e), f.r); } });
    fillers.forEach(function (f) { if (!f.back) place(f); });
    carried.forEach(function (c) { if (c.a === 1) { ctx.globalAlpha = shown(c); if (ctx.globalAlpha > 0.01) ball(c.img, c.x, c.y, c.r); } });

    /* The hole is a round bore: its sides fall into shadow. */
    ctx.globalAlpha = 1;
    const bore = ctx.createLinearGradient(-HOLE, 0, HOLE, 0);
    bore.addColorStop(0, 'rgba(' + TUNNEL + ',0.62)'); bore.addColorStop(0.2, 'rgba(' + TUNNEL + ',0)'); bore.addColorStop(0.8, 'rgba(' + TUNNEL + ',0)'); bore.addColorStop(1, 'rgba(' + TUNNEL + ',0.62)');
    ctx.fillStyle = bore; ctx.fillRect(-HOLE + 0.6, 0, HOLE * 2 - 1.2, WALL);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(shade, 0, 0);
    label();
  }

  /* ---- Names, which stay with their parts as the camera moves ---- */
  const names = {};
  stage.querySelectorAll('[data-name]').forEach(function (el) { names[el.dataset.name] = el; });
  function label() {
    const s = unit * cam.z, sy = function (y) { return (top + bottom) / 2 + (y - cam.y) * s; };
    const wide = W >= 860, side = wide ? Math.min(W * 0.27, 420) : W / 2 - 20;
    const put = function (el, x, y, a) { el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translateY(-50%)'; el.style.opacity = a.toFixed(3); };
    const p = scroll.p, low = Math.min(sy(FLOOR - 34), H * 0.86);
    if (strips) {
      const name = function (el, x, a, mark) { return { el: el, x: x, alpha: a, mark: mark }; };
      arrange(ctx, W, dpr, [
        { y: top - 20, names: [name(names.sand, W * 0.16, 1, [W * 0.16, Math.max(top + 22, sy(-22))]), name(names.hole, W / 2, 1, [W / 2, sy(WALL * 0.3)]), name(names.wall, W * 0.84, 1, [W * 0.84, sy(WALL / 2)])] },
        { y: bottom + 18, names: [name(names.gel, W * 0.2, moving ? ramp(front, -500, -100) : 1), name(names.pieces, W * 0.7, moving ? ramp(p, 0.17, 0.2) : 1)] }
      ]);
      return;
    }
    put(names.sand, W / 2 - side, Math.max(sy(0) - (wide ? 34 : 24), Math.min(sy(0) - 15, 104)), 1);
    put(names.wall, W / 2 - side, sy(WALL / 2), 1);
    put(names.hole, W / 2 + HOLE * s + 6, sy(WALL / 2), 1);
    put(names.gel, W / 2 - side, low, moving ? ramp(front, -500, -100) : 1);
    const cc = names.pieces; put(cc, W / 2 + side - cc.offsetWidth, low, moving ? ramp(p, 0.17, 0.2) : 1);
  }

  /* ---- Run ---- */
  resize();
  if (!moving) {
    settle(); draw();
    new ResizeObserver(function () { resize(); draw(); }).observe(canvas);
    return;
  }
  let last = 0, visible = false;
  function frame(now) {
    if (!visible) return;
    step(Math.min(0.05, (now - last) / 1000)); last = now;
    draw();
    requestAnimationFrame(frame);
  }
  /* Only when the size has really changed: the first call reports the size already drawn. */
  new ResizeObserver(function () {
    const box = canvas.getBoundingClientRect();
    if (Math.abs(box.width - W) < 1 && Math.abs(box.height - H) < 1) return;
    resize(); draw();
  }).observe(canvas);
  settle(); draw();
  /* Runs only while on screen: frames drawn out of sight pile up and then arrive as one long pause. */
  new IntersectionObserver(function (entries) {
    const was = visible;
    visible = entries[entries.length - 1].isIntersecting;
    if (visible && !was) { settle(); last = performance.now(); requestAnimationFrame(frame); }
  }).observe(canvas);

  buildStage(stage, function (tl, pos) {
    tl.fromTo(scroll, { p: 0 }, { p: 1, duration: 1 }, pos(0.16) - 0.16);
  });
})();
