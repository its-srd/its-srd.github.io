/* Second Caltec page: two gas streams through a generic gas driven jet pump, built up by the scroll.
   Everything is in the sketch's own units, with the flow running left to right along y = 230.
   An illustration of the principle, not a simulation result. */
(function () {
  'use strict';

  const canvas = document.querySelector('.jet__flow');
  if (!canvas) return;
  const hasMotion = document.documentElement.classList.contains('has-motion');
  const ctx = canvas.getContext('2d');
  const W = 1000, H = 420, AXIS = 230, START = 54, END = 985, EXIT = 350, TUBE = 450, MIXED = 600;
  const small = window.innerWidth < 860;
  const MOTIVE = [150, 182, 255], SUCTION = [240, 196, 146], BLEND = [200, 192, 198];

  /* How far each part of the flow has got. The scroll moves these from 0 to 1. */
  const front = hasMotion ? { motive: 0, suction: 0, mix: 0 } : { motive: 1, suction: 1, mix: 1 };

  const lerp = function (a, b, k) { return a + (b - a) * k; };
  const smooth = function (a, b, x) {
    const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  const rgba = function (a, b, k, alpha) {
    return 'rgba(' + [0, 1, 2].map(function (i) { return Math.round(lerp(a[i], b[i], k)); }).join(',') + ',' + alpha + ')';
  };

  /* Half height of the passage: mixing tube, then the two diffuser stages. */
  function tube(x) {
    if (x < 640) return 21;
    if (x < 780) return lerp(21, 32, (x - 640) / 140);
    if (x < 900) return lerp(32, 58, (x - 780) / 120);
    return 58;
  }
  /* Half height of the motive stream: pipe, nozzle throat, nozzle exit, jet spreading to fill the tube. */
  function jet(x) {
    if (x < 206) return 27;
    if (x < 290) return lerp(27, 6.5, smooth(206, 290, x));
    if (x < EXIT) return lerp(6.5, 12, (x - 290) / 60);
    return lerp(12, tube(x), smooth(EXIT, 560, x));
  }

  function sampleCurve(c) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, u = 1 - t;
      const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      pts.push([0, 1].map(function (d) { return k[0] * c[0][d] + k[1] * c[1][d] + k[2] * c[2][d] + k[3] * c[3][d]; }));
    }
    return pts;
  }
  /* Suction gas comes down the tee and over the nozzle. The lower lanes come out from behind it. */
  const LANES = [
    sampleCurve([[270, 74], [270, 184], [370, 186], [TUBE, 211]]),
    sampleCurve([[284, 74], [284, 182], [372, 190], [TUBE, 213]]),
    sampleCurve([[298, 74], [298, 180], [374, 194], [TUBE, 215]]),
    sampleCurve([[312, 74], [312, 178], [376, 200], [TUBE, 217]]),
    sampleCurve([[262, 274], [320, 280], [370, 274], [TUBE, 249]]),
    sampleCurve([[290, 266], [330, 272], [374, 264], [TUBE, 245]])
  ];
  const CHAMBER = new Path2D('M258 74H322V160C322 170 328 172 338 172H370C398 172 412 204 446 209V251C412 256 398 288 370 288H210V172H242C252 172 258 170 258 160Z M206 203V257C240 256 262 241 290 236.5L350 242V218L290 223.5C262 219 240 204 206 203Z');

  const streaks = [];
  function spawn(s, anywhere) {
    s.at = null;
    s.x = START;
    s.u = (Math.random() * 2 - 1) * 0.88;
    s.place = (Math.random() * 2 - 1) * 0.9;
    s.rate = 0.85 + Math.random() * 0.3;
    if (s.suction) {
      s.lane = Math.floor(Math.random() * LANES.length);
      s.at = anywhere ? Math.random() : 0;
      s.u = (LANES[s.lane][40][1] - AXIS) / tube(TUBE);
    }
    return s;
  }
  const COUNT = small ? 80 : 170;
  for (let i = 0; i < COUNT; i++) {
    const s = spawn({ suction: i % 5 < 2 }, true);
    /* Start spread along the whole pump, so the flow is full from its first frame. */
    if (s.suction ? Math.random() > 0.4 : true) {
      s.at = null;
      s.x = lerp(s.suction ? TUBE : START, END, Math.random());
    }
    streaks.push(s);
  }

  function yAt(s, x) {
    const settled = smooth(TUBE, MIXED, x);
    if (s.suction) return AXIS + lerp(s.u, s.place, settled) * tube(x);
    return AXIS + s.u * lerp(jet(x), tube(x), settled);
  }
  function speed(x) { return 150 * Math.pow(24 / jet(x), 0.85); }

  let scale = 1, last = 0, visible = false;
  const reachMotive = function () { return lerp(START, END, front.motive); };
  const reachMixed = function () { return lerp(TUBE, END, front.mix); };
  const edgeFade = function (x) { return 1 - smooth(930, END, x); };

  function drawTints() {
    if (front.suction > 0.001) {
      ctx.fillStyle = rgba(SUCTION, SUCTION, 0, 0.09 * front.suction);
      ctx.fill(CHAMBER, 'evenodd');
    }
    if (front.motive <= 0.001) return;
    const reach = reachMotive();
    const g = ctx.createLinearGradient(START, 0, END, 0);
    g.addColorStop(0, 'rgba(92,140,255,0.2)');
    g.addColorStop(0.25, 'rgba(92,140,255,0.4)');
    g.addColorStop(0.34, 'rgba(120,165,255,0.5)');
    g.addColorStop(0.6, rgba([92, 140, 255], [160, 160, 185], front.mix, 0.26));
    g.addColorStop(0.93, rgba([92, 140, 255], [160, 160, 185], front.mix, 0.18));
    g.addColorStop(1, 'rgba(160,160,185,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let x = START; x <= reach; x += 6) ctx.lineTo(x, AXIS - jet(x));
    for (let x = reach; x >= START; x -= 6) ctx.lineTo(x, AXIS + jet(x));
    ctx.closePath();
    ctx.fill();
    /* The repeating pattern of a supersonic jet, fading as it mixes. */
    ctx.lineWidth = small ? 2 : 1;
    for (let n = 0; n < 4; n++) {
      const x = EXIT + n * 30;
      if (x + 30 > reach) break;
      const h = 10 - n * 1.2;
      ctx.strokeStyle = 'rgba(226,236,255,' + (0.6 - n * 0.13) + ')';
      ctx.beginPath();
      ctx.moveTo(x, AXIS - h); ctx.lineTo(x + 30, AXIS + h);
      ctx.moveTo(x, AXIS + h); ctx.lineTo(x + 30, AXIS - h);
      ctx.stroke();
    }
  }

  function drawStreaks(dt) {
    ctx.lineCap = 'round';
    ctx.lineWidth = small ? 3 : 1.6;
    streaks.forEach(function (s) {
      const on = s.suction ? front.suction : Math.min(1, front.motive * 20);
      if (s.at !== null) {
        s.at += dt * (0.3 + s.at * 0.5) * s.rate;
        if (s.at >= 1) { s.at = null; s.x = TUBE; }
      } else {
        s.x += dt * speed(s.x) * s.rate;
        if (s.x >= END) spawn(s, false);
      }
      if (on <= 0.001) return;
      ctx.beginPath();
      if (s.at !== null) {
        const pts = LANES[s.lane];
        const i = Math.floor(s.at * 40);
        for (let k = Math.max(0, i - 4); k <= i; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.strokeStyle = rgba(SUCTION, SUCTION, 0, 0.85 * on * smooth(0, 0.15, s.at));
      } else {
        if (s.x > (s.suction ? reachMixed() : reachMotive())) return;
        const tail = Math.max(s.suction ? TUBE : START, s.x - speed(s.x) * 0.085);
        for (let k = 0; k <= 4; k++) {
          const x = lerp(tail, s.x, k / 4);
          ctx.lineTo(x, yAt(s, x));
        }
        const blend = smooth(TUBE, 760, s.x) * front.mix * 0.75;
        ctx.strokeStyle = rgba(s.suction ? SUCTION : MOTIVE, BLEND, blend, 0.8 * on * edgeFade(s.x));
      }
      ctx.stroke();
    });
  }

  function draw(dt) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawTints();
    drawStreaks(dt);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    const box = canvas.getBoundingClientRect();
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    scale = canvas.width / W;
    draw(0);
  }

  function frame(now) {
    if (!visible) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    draw(dt);
    requestAnimationFrame(frame);
  }

  resize();
  new ResizeObserver(resize).observe(canvas);
  if (!hasMotion) return;

  new IntersectionObserver(function (entries) {
    const was = visible;
    visible = entries[0].isIntersecting;
    if (visible && !was) { last = performance.now(); requestAnimationFrame(frame); }
  }).observe(canvas);

  buildStage(document.querySelector('.stage--jet'), function (tl, pos) {
    tl.fromTo(front, { motive: 0 }, { motive: 1, duration: 0.24, ease: 'power1.inOut' }, pos(0.18));
    tl.fromTo(front, { suction: 0 }, { suction: 1, duration: 0.12, ease: 'power1.inOut' }, pos(0.43));
    tl.fromTo(front, { mix: 0 }, { mix: 1, duration: 0.3, ease: 'power1.inOut' }, pos(0.6));
  });
})();
