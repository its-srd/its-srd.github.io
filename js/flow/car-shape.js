/* Formula 1 side profile in car lengths, y up, ground at y = 0, nose to the left. Proportions follow
   the current rules: about 5.5 m long, a 3.6 m wheelbase, 0.72 m tyres and about 0.97 m tall.
   BODY is the solver's solid mask, a centre line slice, so the parts that sit outboard of it (wheels,
   sidepods, endplates) are painted on top and do not touch the flow. An original design, no real team. */
window.CarShape = (function () {
  'use strict';

  /* Outline the air sees: nose, tub, halo and helmet, engine cover, underbody. */
  const CHASSIS =
    'M0.04 0.047 C0.07 0.062 0.11 0.074 0.17 0.086 C0.24 0.098 0.31 0.107 0.37 0.114 ' +
    'C0.395 0.124 0.41 0.148 0.44 0.156 C0.465 0.162 0.485 0.173 0.515 0.1745 ' +
    'C0.56 0.17 0.64 0.15 0.7 0.136 C0.75 0.124 0.8 0.1 0.85 0.085 L0.905 0.074 L0.905 0.058 ' +
    'C0.86 0.045 0.82 0.03 0.78 0.014 L0.3 0.014 L0.28 0.03 C0.25 0.044 0.22 0.048 0.19 0.049 ' +
    'C0.13 0.05 0.08 0.043 0.045 0.036 C0.036 0.037 0.034 0.043 0.04 0.047 Z ';
  const FRONT_WING =
    'M0 0.022 C0.025 0.014 0.05 0.014 0.072 0.02 L0.072 0.026 C0.05 0.021 0.025 0.022 0 0.028 Z ' +
    'M0.058 0.03 C0.075 0.031 0.09 0.04 0.104 0.056 L0.1 0.061 C0.088 0.047 0.073 0.039 0.056 0.037 Z ';
  /* Two element rear wing, upside down compared with an aircraft: it turns the air upward. */
  const REAR_WING =
    'M0.884 0.14 C0.895 0.127 0.928 0.124 0.949 0.136 C0.96 0.142 0.968 0.15 0.973 0.16 ' +
    'C0.954 0.147 0.93 0.142 0.908 0.143 C0.894 0.145 0.885 0.146 0.884 0.14 Z ' +
    'M0.958 0.162 C0.97 0.158 0.984 0.17 0.993 0.19 C0.98 0.18 0.966 0.173 0.957 0.17 Z';
  const BODY = CHASSIS + FRONT_WING + REAR_WING;

  /* Painted parts. */
  const SHELL =
    'M0.04 0.047 C0.07 0.062 0.11 0.074 0.17 0.086 C0.24 0.098 0.31 0.107 0.372 0.114 L0.384 0.119 ' +
    'L0.392 0.113 C0.41 0.108 0.445 0.108 0.468 0.113 L0.478 0.133 L0.493 0.143 L0.496 0.171 ' +
    'C0.504 0.1755 0.52 0.1745 0.535 0.171 C0.6 0.155 0.68 0.13 0.76 0.104 C0.81 0.089 0.86 0.081 0.905 0.074 ' +
    'L0.905 0.058 C0.86 0.045 0.82 0.038 0.78 0.034 L0.36 0.026 C0.3 0.03 0.25 0.045 0.19 0.049 ' +
    'C0.13 0.05 0.08 0.043 0.045 0.036 C0.036 0.037 0.034 0.043 0.04 0.047 Z';
  const FIN = 'M0.565 0.164 C0.62 0.157 0.69 0.144 0.762 0.13 C0.772 0.126 0.784 0.112 0.79 0.095 C0.72 0.117 0.64 0.143 0.565 0.164 Z';
  const INTAKE = 'M0.4925 0.146 L0.4955 0.17 C0.5 0.171 0.505 0.17 0.508 0.167 L0.503 0.147 C0.499 0.145 0.495 0.145 0.4925 0.146 Z';
  const SIDEPOD =
    'M0.384 0.088 C0.387 0.098 0.4 0.104 0.42 0.105 C0.5 0.105 0.58 0.097 0.66 0.081 C0.72 0.068 0.77 0.052 0.815 0.04 ' +
    'L0.8 0.032 C0.7 0.028 0.6 0.03 0.52 0.035 C0.46 0.039 0.42 0.046 0.402 0.058 C0.391 0.066 0.385 0.076 0.384 0.088 Z';
  const INLET = 'M0.3865 0.09 C0.389 0.098 0.4 0.102 0.415 0.1025 L0.41 0.09 C0.402 0.085 0.391 0.084 0.3865 0.09 Z';
  const FLOOR =
    'M0.285 0.034 C0.3 0.024 0.33 0.017 0.36 0.014 L0.76 0.012 C0.8 0.016 0.85 0.032 0.885 0.054 L0.878 0.059 ' +
    'C0.84 0.043 0.8 0.031 0.76 0.025 L0.36 0.024 C0.33 0.026 0.305 0.032 0.288 0.039 Z';
  const HALO = 'M0.387 0.116 C0.391 0.133 0.401 0.148 0.42 0.153 C0.446 0.158 0.472 0.156 0.494 0.149';
  const FRONT_PLATE = 'M0.003 0.012 L0.098 0.012 C0.106 0.02 0.11 0.04 0.105 0.063 C0.092 0.062 0.078 0.054 0.058 0.043 C0.036 0.034 0.014 0.032 0.002 0.028 Z';
  const REAR_PLATE =
    'M0.884 0.188 L0.99 0.191 C0.997 0.191 1 0.188 1 0.182 L0.998 0.136 C0.997 0.126 0.99 0.12 0.979 0.115 ' +
    'C0.962 0.107 0.953 0.094 0.949 0.076 L0.946 0.058 L0.902 0.058 L0.897 0.086 C0.893 0.106 0.879 0.118 0.876 0.138 ' +
    'L0.876 0.18 C0.876 0.185 0.879 0.188 0.884 0.188 Z';
  const WHEELS = [[0.17, 0.0655, 0.0655], [0.82, 0.0655, 0.0655]];
  const HELMET = [0.45, 0.133, 0.0175];

  const AMBER = '#F0A050';

  /* Draws the car into a context already scaled to car lengths. px is one screen pixel in those units. */
  function paint(ctx, px) {
    const path = function (d) { return new Path2D(d); };
    const disc = function (x, y, r) { const d = new Path2D(); d.arc(x, y, r, 0, Math.PI * 2); return d; };
    const ramp = function (x0, y0, x1, y1, stops) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
      return g;
    };
    const fill = function (d, style) { ctx.fillStyle = style; ctx.fill(d); };
    const line = function (d, style, w) { ctx.strokeStyle = style; ctx.lineWidth = w; ctx.stroke(d); };
    const inside = function (d, draw) { ctx.save(); ctx.clip(d); draw(); ctx.restore(); };
    const rod = function (d, w) { line(path(d), '#05090D', w + px * 1.6); line(path(d), '#5D7482', w); };
    const hair = Math.max(px, 0.0011);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    /* Shadow where the car sits on the floor. */
    fill(path('M0.02 0 L0.98 0 L0.98 0.014 L0.02 0.014 Z'), ramp(0.02, 0, 0.98, 0,
      [[0, 'rgba(0,0,0,0)'], [0.14, 'rgba(0,0,0,0.6)'], [0.85, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0)']]));

    /* Rear wing supports and beam wing, behind the bodywork. */
    rod('M0.915 0.072 C0.918 0.095 0.922 0.115 0.93 0.13', 0.0045);
    fill(path('M0.885 0.088 C0.905 0.08 0.93 0.082 0.952 0.096 L0.95 0.101 C0.93 0.09 0.905 0.089 0.887 0.094 Z'), '#0B141B');

    /* Floor, with its raised front edge and the diffuser rising at the back. */
    const floor = path(FLOOR);
    fill(floor, ramp(0, 0.05, 0, 0.012, [[0, '#24333D'], [0.5, '#0E171E'], [1, '#04080B']]));
    line(floor, 'rgba(170,200,215,0.45)', hair);

    /* Nose, tub and engine cover. Light falls from above. */
    const fin = path(FIN);
    fill(fin, ramp(0.56, 0, 0.79, 0, [[0, '#3D5F72'], [1, '#1D3440']]));
    line(fin, 'rgba(205,225,236,0.55)', hair);
    const shell = path(SHELL);
    fill(shell, ramp(0, 0.176, 0, 0.026, [[0, '#6C93A8'], [0.22, '#3A5B6D'], [0.5, '#1C323E'], [0.8, '#0C171E'], [1, '#060C10']]));
    inside(shell, function () {
      /* The nose turns away from the light towards its lower edge. */
      fill(path('M0.03 0.03 L0.04 0.044 C0.11 0.064 0.2 0.076 0.38 0.09 L0.38 0.02 Z'), 'rgba(3,8,12,0.42)');
      /* Highlight rolling along the nose and over the engine cover. */
      line(path('M0.05 0.0485 C0.11 0.071 0.2 0.088 0.37 0.1085'), 'rgba(215,236,246,0.5)', 0.0035);
      line(path('M0.51 0.168 C0.58 0.156 0.68 0.124 0.77 0.096 C0.82 0.082 0.86 0.076 0.9 0.07'), 'rgba(215,236,246,0.32)', 0.005);
      /* Amber livery: nose tip and a sweep along the engine cover. */
      fill(path('M0.03 0.03 L0.03 0.06 L0.085 0.075 L0.066 0.03 Z'), AMBER);
      fill(path('M0.505 0.14 C0.6 0.137 0.7 0.112 0.83 0.077 L0.83 0.084 C0.72 0.118 0.62 0.147 0.515 0.156 Z'), ramp(0.5, 0, 0.83, 0, [[0, 'rgba(240,160,80,0)'], [0.25, AMBER], [1, '#A85E22']]));
    });
    /* Panel joints. */
    line(path('M0.105 0.0705 C0.109 0.06 0.109 0.054 0.106 0.047 M0.285 0.1025 L0.29 0.034 M0.66 0.133 L0.672 0.083'), 'rgba(2,6,9,0.7)', hair);
    line(shell, 'rgba(225,240,248,0.85)', px * 1.25);

    /* Cockpit: headrest, driver, halo, air intake. */
    fill(path('M0.39 0.114 C0.41 0.108 0.445 0.108 0.468 0.113 L0.482 0.137 C0.46 0.128 0.41 0.121 0.39 0.114 Z'), '#04080B');
    const h = HELMET;
    const helmet = disc(h[0], h[1], h[2]);
    const shine = ctx.createRadialGradient(h[0] - 0.004, h[1] + 0.009, 0.001, h[0], h[1], h[2]);
    shine.addColorStop(0, '#FFFFFF'); shine.addColorStop(0.45, '#C9D6DD'); shine.addColorStop(1, '#5B6E79');
    fill(helmet, shine);
    inside(helmet, function () {
      fill(path('M0.428 0.1275 L0.452 0.1295 L0.454 0.1395 L0.428 0.141 Z'), '#0A0F13');
      line(path('M0.436 0.146 C0.45 0.15 0.462 0.148 0.47 0.142'), AMBER, 0.0035);
      fill(path('M0.43 0.11 L0.47 0.11 L0.47 0.1195 L0.43 0.1175 Z'), '#1A262E');
    });
    fill(path(INTAKE), '#030608');
    line(path(INTAKE), 'rgba(205,225,236,0.6)', hair);
    ctx.lineCap = 'butt';
    line(path(HALO), '#04080B', 0.0086);
    line(path(HALO), '#2C3E49', 0.0062);
    line(path('M0.3895 0.12 C0.394 0.135 0.403 0.15 0.421 0.1546 C0.446 0.1596 0.472 0.1576 0.492 0.151'), 'rgba(225,240,248,0.85)', hair);
    ctx.lineCap = 'round';
    /* Mirror. */
    line(path('M0.392 0.1 L0.384 0.111'), '#5D7482', hair * 1.4);
    fill(path('M0.374 0.11 L0.391 0.1105 C0.393 0.114 0.392 0.118 0.389 0.119 L0.376 0.1185 C0.373 0.116 0.373 0.112 0.374 0.11 Z'), '#142029');
    line(path('M0.376 0.1185 L0.389 0.119'), 'rgba(225,240,248,0.7)', hair);

    /* Sidepod: bright shoulder, deep undercut, and the inlet at the front. */
    fill(path('M0.36 0.026 L0.8 0.03 L0.8 0.042 C0.68 0.04 0.5 0.05 0.4 0.075 C0.38 0.06 0.365 0.04 0.36 0.026 Z'), 'rgba(2,5,8,0.7)');
    const pod = path(SIDEPOD);
    fill(pod, ramp(0, 0.106, 0, 0.03, [[0, '#5F8598'], [0.18, '#37586A'], [0.45, '#1B303C'], [0.72, '#0B151B'], [1, '#04080B']]));
    inside(pod, function () {
      fill(path('M0.43 0.083 C0.54 0.085 0.66 0.068 0.82 0.035 L0.82 0.043 C0.7 0.078 0.58 0.096 0.46 0.0975 Z'), ramp(0.43, 0, 0.82, 0, [[0, 'rgba(240,160,80,0)'], [0.2, AMBER], [1, '#8A4B1A']]));
      line(path('M0.41 0.1025 C0.5 0.1025 0.58 0.0945 0.66 0.0785 C0.72 0.0655 0.77 0.0495 0.815 0.0375'), 'rgba(220,238,247,0.55)', 0.0032);
      /* Cooling louvres. */
      for (let i = 0; i < 6; i++) {
        const x = 0.6 + i * 0.014;
        line(path('M' + x + ' ' + (0.0865 - i * 0.0031) + ' l0.007 -0.0085'), 'rgba(2,6,9,0.75)', hair * 1.5);
      }
    });
    line(pod, 'rgba(205,225,236,0.6)', px);
    fill(path(INLET), '#020507');
    line(path(INLET), 'rgba(205,225,236,0.6)', hair);

    /* Rain light. */
    fill(path('M0.904 0.06 L0.912 0.06 L0.912 0.073 L0.904 0.074 Z'), '#E23B32');

    /* Rear wing: the elements first, then the endplate over them. */
    fill(path(REAR_WING), AMBER);
    const plate = path(REAR_PLATE);
    fill(plate, ramp(0.87, 0.19, 1, 0.06, [[0, 'rgba(52,80,95,0.86)'], [0.5, 'rgba(20,36,46,0.88)'], [1, 'rgba(6,12,16,0.92)']]));
    inside(plate, function () {
      fill(path('M0.86 0.18 L1.01 0.183 L1.01 0.2 L0.86 0.2 Z'), AMBER);
      fill(path(REAR_WING), 'rgba(240,160,80,0.5)');
      line(path(REAR_WING), 'rgba(250,190,120,0.85)', hair);
      line(path('M0.9 0.078 L0.95 0.08 M0.892 0.1 L0.962 0.104'), 'rgba(2,6,9,0.6)', hair);
    });
    line(plate, 'rgba(225,240,248,0.8)', px * 1.2);

    /* Front wing: stacked elements, then the endplate and the foot that turns the air outward. */
    fill(path(FRONT_WING), AMBER);
    const front = path(FRONT_PLATE);
    fill(front, ramp(0, 0.062, 0.02, 0.012, [[0, '#3F6070'], [0.6, '#152631'], [1, '#070D12']]));
    inside(front, function () {
      line(path('M0.012 0.0215 C0.045 0.021 0.075 0.03 0.1 0.052 M0.03 0.0165 C0.06 0.0165 0.085 0.0235 0.104 0.04'), 'rgba(240,170,95,0.75)', hair * 1.2);
    });
    line(front, 'rgba(225,240,248,0.75)', px * 1.1);
    line(path('M0.001 0.0125 L0.1 0.0125'), AMBER, hair * 1.6);

    /* Suspension arms, running out to the wheels. */
    rod('M0.17 0.092 L0.292 0.097', 0.0034);
    rod('M0.17 0.092 L0.262 0.089', 0.003);
    rod('M0.17 0.042 L0.3 0.05', 0.0034);
    rod('M0.17 0.042 L0.258 0.055', 0.003);
    rod('M0.18 0.05 L0.275 0.094', 0.0028);
    rod('M0.82 0.09 L0.735 0.094', 0.0034);
    rod('M0.82 0.045 L0.725 0.062', 0.0034);
    rod('M0.82 0.088 L0.893 0.071', 0.0034);

    /* Wheels: tyre with a rounded shoulder, sidewall markings, 18 inch rim and its cover. */
    WHEELS.forEach(function (w) {
      const x = w[0], y = w[1], r = w[2];
      const tyre = ctx.createRadialGradient(x, y, r * 0.6, x, y, r);
      tyre.addColorStop(0, '#0A0E11'); tyre.addColorStop(0.55, '#1C252B'); tyre.addColorStop(0.85, '#11181D'); tyre.addColorStop(1, '#030506');
      fill(disc(x, y, r), tyre);
      inside(disc(x, y, r), function () {
        /* Light on the top of the tread. */
        const lit = new Path2D();
        lit.arc(x, y, r * 0.965, Math.PI * 0.2, Math.PI * 0.8);
        line(lit, 'rgba(170,200,215,0.4)', r * 0.05);
      });
      line(disc(x, y, r), 'rgba(205,225,236,0.6)', px * 1.1);
      [[0.18, 0.42], [1.18, 1.42]].forEach(function (a) {
        const mark = new Path2D();
        mark.arc(x, y, r * 0.8, Math.PI * a[0], Math.PI * a[1]);
        ctx.lineCap = 'butt';
        line(mark, AMBER, r * 0.055);
        ctx.lineCap = 'round';
      });
      const rim = ctx.createLinearGradient(x - r * 0.4, y + r * 0.55, x + r * 0.35, y - r * 0.55);
      rim.addColorStop(0, '#54707E'); rim.addColorStop(0.45, '#1B2A33'); rim.addColorStop(1, '#080E12');
      fill(disc(x, y, r * 0.635), rim);
      line(disc(x, y, r * 0.635), 'rgba(215,232,242,0.75)', hair);
      line(disc(x, y, r * 0.56), 'rgba(2,6,9,0.6)', hair);
      const spokes = new Path2D();
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + 0.2;
        spokes.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2);
        spokes.lineTo(x + Math.cos(a + 0.22) * r * 0.54, y + Math.sin(a + 0.22) * r * 0.54);
      }
      line(spokes, 'rgba(2,6,9,0.55)', r * 0.05);
      line(spokes, 'rgba(150,180,196,0.28)', hair * 0.8);
      fill(disc(x, y, r * 0.17), '#0A1116');
      line(disc(x, y, r * 0.17), 'rgba(215,232,242,0.6)', hair);
      fill(disc(x, y, r * 0.075), AMBER);
    });
  }

  return { BODY, paint };
})();
