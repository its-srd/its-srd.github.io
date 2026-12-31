/* GLSL for the hero flow. D2Q9 lattice Boltzmann with a Smagorinsky term,
   streaklines advected through the solved velocity field. */
window.FlowShaders = (function () {
  'use strict';

  const fullscreenVert = `#version 300 es
  out vec2 vUv;
  void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    vUv = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  }`;

  /* One lattice step: pull streaming, boundaries, then BGK collision.
     Output 3 is the macro field (u, v, unused, solid) used by everything else. */
  const stepFrag = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  uniform sampler2D uF0, uF1, uF2, uMask, uPrev;
  uniform ivec2 uSize;
  uniform float uTau, uU, uWakeX, uWakeY, uWakeS;
  uniform vec4 uForce;
  layout(location = 0) out vec4 o0;
  layout(location = 1) out vec4 o1;
  layout(location = 2) out vec4 o2;
  layout(location = 3) out vec4 oMacro;

  const ivec2 C[9] = ivec2[9](ivec2(0,0), ivec2(1,0), ivec2(0,1), ivec2(-1,0), ivec2(0,-1),
                              ivec2(1,1), ivec2(-1,1), ivec2(-1,-1), ivec2(1,-1));
  const int OPP[9] = int[9](0, 3, 4, 1, 2, 7, 8, 5, 6);
  const int MIRROR_Y[9] = int[9](0, 1, 4, 3, 2, 8, 7, 6, 5);
  const float W[9] = float[9](4.0/9.0, 1.0/9.0, 1.0/9.0, 1.0/9.0, 1.0/9.0,
                              1.0/36.0, 1.0/36.0, 1.0/36.0, 1.0/36.0);

  float fetchF(ivec2 p, int i) {
    if (i < 4) return texelFetch(uF0, p, 0)[i];
    if (i < 8) return texelFetch(uF1, p, 0)[i - 4];
    return texelFetch(uF2, p, 0).r;
  }

  float feq(int i, float rho, vec2 u) {
    float cu = dot(vec2(C[i]), u);
    return W[i] * rho * (1.0 + 3.0 * cu + 4.5 * cu * cu - 1.5 * dot(u, u));
  }

  void writeAll(float f[9]) {
    o0 = vec4(f[0], f[1], f[2], f[3]);
    o1 = vec4(f[4], f[5], f[6], f[7]);
    o2 = vec4(f[8], 0.0, 0.0, 1.0);
  }

  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    float solid = texelFetch(uMask, p, 0).r;
    float f[9];

    if (solid > 0.25) {
      for (int i = 0; i < 9; i++) f[i] = W[i];
      writeAll(f);
      oMacro = vec4(0.0, 0.0, 0.0, solid);
      return;
    }

    vec2 inflow = vec2(uU, 0.0);
    for (int i = 0; i < 9; i++) {
      ivec2 q = p - C[i];
      if (q.x < 0) {
        f[i] = feq(i, 1.0, inflow);                         /* velocity inlet */
      } else if (q.x >= uSize.x) {
        f[i] = fetchF(p - ivec2(1, 0), i);                  /* zero gradient outlet */
      } else if (q.y >= uSize.y) {
        f[i] = fetchF(ivec2(clamp(p.x - C[i].x, 0, uSize.x - 1), p.y), MIRROR_Y[i]);  /* free slip top */
      } else if (q.y < 0) {
        f[i] = fetchF(p, OPP[i]);
      } else {
        float ms = texelFetch(uMask, q, 0).r;
        if (ms > 0.25) {
          /* Bounce back from a wall moving with the air: the floor at free stream, the
             car at the local tangential speed. That makes the car a slip surface, with
             no boundary layer to separate, so the flow stays attached to the end. */
          vec2 wallU = inflow;
          if (ms > 0.75) {
            vec2 n = texelFetch(uMask, p, 0).gb * 2.0 - 1.0;
            vec2 local = texelFetch(uPrev, p, 0).xy;
            wallU = (local - n * dot(local, n)) * 0.98;
          }
          f[i] = fetchF(p, OPP[i]) + 6.0 * W[i] * dot(vec2(C[i]), wallU);
        } else {
          f[i] = fetchF(q, i);
        }
      }
    }

    float rho = 0.0;
    vec2 mom = vec2(0.0);
    for (int i = 0; i < 9; i++) { rho += f[i]; mom += f[i] * vec2(C[i]); }

    /* A cell that has gone non-physical resets to free stream rather than spreading NaNs. */
    if (!(rho > 0.6 && rho < 1.4)) {
      for (int i = 0; i < 9; i++) f[i] = feq(i, 1.0, inflow);
      writeAll(f);
      oMacro = vec4(inflow, 0.0, 0.0);
      return;
    }

    vec2 u = mom / rho;
    float speed = length(u);
    if (speed > 0.28) u *= 0.28 / speed;

    float Pxx = 0.0, Pyy = 0.0, Pxy = 0.0;
    for (int i = 0; i < 9; i++) {
      float ne = f[i] - feq(i, rho, u);
      vec2 c = vec2(C[i]);
      Pxx += c.x * c.x * ne;
      Pyy += c.y * c.y * ne;
      Pxy += c.x * c.y * ne;
    }
    float Q = sqrt(Pxx * Pxx + Pyy * Pyy + 2.0 * Pxy * Pxy);
    const float Cs2 = 0.0225;
    float tau = 0.5 * (uTau + sqrt(uTau * uTau + 18.0 * 1.41421 * Cs2 * Q / rho));

    /* Absorbing zones at the outlet, inlet and top. Pressure waves and old vortices
       relax back to free stream here instead of reflecting across the domain. */
    float xn = float(p.x) / float(uSize.x);
    float yn = float(p.y) / float(uSize.y);
    /* The first term starts at the rear wing's leading edge and keeps the wake from rolling up. */
    float wake = smoothstep(uWakeX, uWakeX + 0.1 * float(uSize.x), float(p.x)) * 0.85;
    float sponge = max(max(wake, smoothstep(0.92, 1.0, xn)),
                   max(1.0 - smoothstep(0.0, 0.05, xn), smoothstep(0.9, 1.0, yn)));
    tau += sponge * 0.9;

    vec2 d = vec2(p) - uForce.xy;
    float g = exp(-dot(d, d) / 220.0);
    vec2 uShift = u + uForce.zw * g;

    /* A wing making downforce throws air upward, so the wake relaxes toward an upwash
       behind the wing that fades back to free stream further downstream. */
    float ux = (float(p.x) - uWakeX - 0.12 * float(uSize.x)) / (0.17 * float(uSize.x));
    float uy = (float(p.y) - uWakeY) / uWakeS;
    vec2 target = inflow + vec2(0.0, uU * 0.85 * exp(-ux * ux - uy * uy));

    float absorb = sponge * sponge * 0.14;
    for (int i = 0; i < 9; i++) {
      f[i] += (feq(i, rho, uShift) - f[i]) / tau;
      f[i] += (feq(i, 1.0, target) - f[i]) * absorb;
    }

    writeAll(f);
    oMacro = vec4(u, 0.0, 0.0);
  }`;

  /* Each texel is one smoke parcel: xy in cells, z alive. Rows are rake lines,
     columns a ring buffer of release times, so a row is a true streakline. */
  const particleFrag = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  uniform sampler2D uPos, uMacro, uCalm;
  uniform vec2 uGrid;
  uniform float uDt, uRakeX, uHead, uU;
  uniform float uRakeY[32];
  out vec4 o;
  /* Averaged over a few cells, so lines ride the flow and not lattice-scale ripple. */
  vec2 vel(vec2 x) {
    const float r = 1.5;
    return 0.25 * (texture(uMacro, (x + vec2(r, 0.0)) / uGrid).xy + texture(uMacro, (x - vec2(r, 0.0)) / uGrid).xy
                 + texture(uMacro, (x + vec2(0.0, r)) / uGrid).xy + texture(uMacro, (x - vec2(0.0, r)) / uGrid).xy);
  }
  void main() {
    ivec2 t = ivec2(gl_FragCoord.xy);
    vec4 s = texelFetch(uPos, t, 0);
    if (t.x == int(uHead)) {
      o = vec4(uRakeX, uRakeY[t.y], 1.0, 0.0);
      return;
    }
    if (s.z < 0.5) { o = s; return; }
    vec2 mid = s.xy + vel(s.xy) * uDt * 0.5;
    vec2 x = s.xy + vel(mid) * uDt;
    float solid = texture(uMacro, x / uGrid).a;
    float alive = (solid > 0.6 || x.x > uGrid.x - 1.0) ? 0.0 : 1.0;
    /* Each parcel remembers whether a visitor has stirred it, until it leaves the screen. */
    float push = length(texture(uMacro, x / uGrid).xy - texture(uCalm, x / uGrid).xy) / uU;
    o = vec4(x, alive, max(s.w, smoothstep(0.08, 0.45, push)));
  }`;

  /* Smoke ribbons. Each piece is a quad facing the screen, three parcels long, wide enough for a bright
     core and a soft glow. Colour is the solved air speed at that point: blue where the air is slowed,
     white at free stream, amber where the car speeds it up. */
  const lineVert = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  uniform sampler2D uPos, uCalm;
  uniform vec2 uGrid, uView;
  uniform float uHalf, uU;
  uniform int uRake, uHead, uN;
  out float vA, vSide;
  out vec3 vCol;
  const int STRIDE = 3;
  const int END[6] = int[6](0, 1, 0, 0, 1, 1);
  const float SIDE[6] = float[6](-1.0, -1.0, 1.0, 1.0, -1.0, 1.0);
  vec4 parcel(int back) { return texelFetch(uPos, ivec2((uHead - back + uN * 2) % uN, uRake), 0); }
  void main() {
    /* Drawn as separate pieces, so one dead parcel can't connect across the screen. */
    int seg = gl_VertexID / 6;
    int end = END[gl_VertexID % 6];
    vSide = SIDE[gl_VertexID % 6];
    int at = (seg + end) * STRIDE;
    vec4 a = parcel(seg * STRIDE);
    vec4 b = parcel((seg + 1) * STRIDE);
    /* Nothing to draw: smoke that has left the screen, or that is stirred and drawn as thin lines. */
    if (a.z * b.z < 0.5 || max(a.w, b.w) > 0.995) {
      vA = 0.0; vCol = vec3(0.0); gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
      return;
    }
    vec4 s = end == 0 ? a : b;
    float age = float(at) / float(uN);
    float xn = s.x / uGrid.x;
    vec2 ab = b.xy - a.xy;
    float len = length(ab);
    /* Slow parcels bunch up in boundary layers; dim them so they don't burn white. */
    float density = clamp(len / 0.78, 0.0, 1.0);
    float stretch = 1.0 - smoothstep(12.0, 39.0, len);
    /* Hide any piece that turns sharply from the one before it: real streaklines don't. */
    vec2 bc = parcel((seg + 2) * STRIDE).xy - b.xy;
    float smoothness = smoothstep(-0.6, 0.1, dot(ab, bc) / max(len * length(bc), 1e-5));
    /* The flow is steady, so soft pulses tied to the parcels show it moving. The wave
       count is a whole number, so the pattern joins up around the ring buffer. */
    float colP = float((uHead - at + uN * 2) % uN);
    float wave = 6.2832 * floor(float(uN) / 170.0) * colP / float(uN) + float(uRake) * 2.399;
    float pulse = 0.42 + 0.9 * pow(0.5 + 0.5 * sin(wave), 3.0);
    vA = (1.0 - max(a.w, b.w)) * a.z * b.z * density * stretch * smoothness * pulse
       * (1.0 - smoothstep(0.8, 1.0, age)) * (1.0 - smoothstep(0.88, 1.0, xn));

    /* Coloured by the speed of the undisturbed flow. Stirred smoke is left to the thin lines below. */
    vec2 calm = texture(uCalm, s.xy / uGrid).xy;
    float speed = length(calm) / uU;
    vCol = mix(vec3(0.20, 0.42, 1.0), vec3(0.80, 0.92, 1.0), smoothstep(0.62, 0.98, speed));
    vCol = mix(vCol, vec3(1.0, 0.60, 0.24), smoothstep(1.06, 1.38, speed));

    /* Both pieces that meet at a parcel use the same direction there, so the ribbon has no gaps. */
    vec4 before = parcel(max(at - STRIDE, 0));
    vec2 t = parcel(at + STRIDE).xy - before.xy;
    if (length(t) > 45.0 || length(t) < 1e-4 || before.z < 0.5) t = ab;
    t /= max(length(t), 1e-5);
    vec2 px = s.xy / uGrid * uView + vec2(-t.y, t.x) * vSide * uHalf;
    gl_Position = vec4(px / uView * 2.0 - 1.0, 0.0, 1.0);
  }`;

  const lineFrag = `#version 300 es
  precision highp float;
  in float vA, vSide;
  in vec3 vCol;
  uniform float uAlpha, uHalf, uCore;
  out vec4 o;
  void main() {
    float d = vSide * uHalf / uCore;
    float core = exp(-d * d);
    float glow = exp(-vSide * vSide * 5.0) - 0.0067;
    vec3 col = mix(vCol, vec3(1.0), 0.35) * core + vCol * glow * 0.26;
    o = vec4(col * vA * uAlpha, 1.0);
  }`;

  /* Smoke a visitor has stirred: fine, plain, pale lines, so a swirl reads as smoke and not as light. */
  const thinVert = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  uniform sampler2D uPos;
  uniform vec2 uGrid;
  uniform int uRake, uHead, uN;
  out float vA;
  void main() {
    /* Drawn as separate segments, so one dead parcel can't connect across the screen. */
    int seg = gl_VertexID / 2;
    int end = gl_VertexID & 1;
    int colA = (uHead - seg + uN * 2) % uN;
    vec4 a = texelFetch(uPos, ivec2(colA, uRake), 0);
    vec4 b = texelFetch(uPos, ivec2((uHead - seg - 1 + uN * 2) % uN, uRake), 0);
    vec4 s = end == 0 ? a : b;
    float age = float(seg + end) / float(uN);
    float xn = s.x / uGrid.x;
    float len = length(a.xy - b.xy);
    /* Slow parcels bunch up in boundary layers; dim them so they don't burn white. */
    float density = clamp(len / 0.26, 0.0, 1.0);
    float stretch = 1.0 - smoothstep(4.0, 13.0, len);
    /* Hide any segment that turns sharply from the one before it: real streaklines don't. */
    vec4 c = texelFetch(uPos, ivec2((uHead - seg - 2 + uN * 2) % uN, uRake), 0);
    vec2 ab = b.xy - a.xy;
    vec2 bc = c.xy - b.xy;
    float smoothness = smoothstep(-0.6, 0.1, dot(ab, bc) / max(length(ab) * length(bc), 1e-5));
    /* The flow is steady, so soft pulses tied to the parcels show it moving. The wave
       count is a whole number, so the pattern joins up around the ring buffer. */
    float colP = float((uHead - seg - end + uN * 2) % uN);
    float wave = 6.2832 * floor(float(uN) / 150.0) * colP / float(uN) + float(uRake) * 2.399;
    float pulse = 0.5 + 0.5 * pow(0.5 + 0.5 * sin(wave), 3.0) * 1.3;
    vA = min(a.w, b.w) * a.z * b.z * density * stretch * smoothness * pulse
       * (1.0 - smoothstep(0.72, 1.0, age)) * (1.0 - smoothstep(0.86, 1.0, xn));
    gl_Position = vec4(s.xy / uGrid * 2.0 - 1.0, 0.0, 1.0);
  }`;

  const thinFrag = `#version 300 es
  precision highp float;
  in float vA;
  uniform float uAlpha;
  out vec4 o;
  void main() {
    o = vec4(vec3(0.902, 0.925, 0.933) * vA * uAlpha, 1.0);
  }`;

  /* How much faster or slower than free stream the air is, one texel per solver cell. Averaged over
     a wide disc and leaving out the car itself, so the cell edges of the car never show. */
  const heatFrag = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  in vec2 vUv;
  uniform sampler2D uMacro;
  uniform vec2 uGrid;
  uniform float uU;
  out vec4 o;
  void main() {
    float sum = 0.0;
    float weight = 0.0;
    for (int i = 0; i < 32; i++) {
      float ang = float(i) * 2.39996;
      vec4 m = texture(uMacro, vUv + vec2(cos(ang), sin(ang)) * sqrt(float(i) + 0.5) * 1.15 / uGrid);
      float w = 1.0 - smoothstep(0.0, 0.3, m.a);
      sum += length(m.xy) * w;
      weight += w;
    }
    /* Fades where little open air is in reach, such as the thin gap under the floor. */
    float gain = weight > 0.5 ? (sum / weight / uU - 1.0) * smoothstep(2.0, 26.0, weight) : 0.0;
    o = vec4(clamp(gain * 0.5 + 0.5, 0.0, 1.0), 0.0, 0.0, 1.0);
  }`;

  /* Background: a dark tunnel with a pool of light behind the car. The air near the car glows amber
     where the solver has it faster than free stream and blue where it is slower. */
  const bgFrag = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  in vec2 vUv;
  uniform sampler2D uHeat, uMacro, uCalm;
  uniform vec2 uGrid, uCar;
  uniform float uTint, uGround, uStirred;
  out vec4 o;
  float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 t = 1.0 / uGrid;
    vec2 c = (vUv - uCar) * uGrid / uGrid.x;
    float light = exp(-dot(c * vec2(2.1, 3.6), c * vec2(2.1, 3.6)));
    float gain = (texture(uHeat, vUv).r - 0.5) * 2.0;
    float air = smoothstep(uGround - t.y, uGround + t.y, vUv.y);

    vec3 col = mix(vec3(0.018, 0.043, 0.066), vec3(0.070, 0.165, 0.225), light);

    vec3 tint = vec3(1.0, 0.50, 0.16) * smoothstep(0.1, 0.6, gain) * 0.36
              + vec3(0.10, 0.26, 0.95) * smoothstep(0.10, 0.7, -gain) * 0.26;
    col += tint * uTint * air;

    /* Stirred air: a faint tint by the direction it is turning. */
    if (uStirred > 0.5) {
      vec2 dx = vec2(2.5 / uGrid.x, 0.0);
      vec2 dy = vec2(0.0, 2.5 / uGrid.y);
      float spin = (texture(uMacro, vUv + dx).y - texture(uMacro, vUv - dx).y
                  - texture(uMacro, vUv + dy).x + texture(uMacro, vUv - dy).x) * 9.09;
      float stirred = smoothstep(0.10, 0.34, length(texture(uMacro, vUv).xy - texture(uCalm, vUv).xy) / 0.1);
      col = mix(col, spin > 0.0 ? vec3(0.914, 0.631, 0.357) : vec3(0.231, 0.298, 0.753),
                smoothstep(0.12, 1.3, abs(spin)) * 0.13 * stirred * air);
    }

    /* The floor: a little light where it meets the air, falling away towards the viewer. */
    float depth = max(uGround - vUv.y, 0.0) * uGrid.y / uGrid.x;
    vec3 ground = mix(vec3(0.026, 0.055, 0.078), vec3(0.075, 0.150, 0.195), exp(-depth * 26.0) * exp(-c.x * c.x * 7.0));
    col = mix(ground, col, air);
    col += (noise(gl_FragCoord.xy) - 0.5) / 255.0 * 1.6;
    o = vec4(col, 1.0);
  }`;

  return { fullscreenVert, stepFrag, particleFrag, lineVert, lineFrag, thinVert, thinFrag, heatFrag, bgFrag };
})();
