/* The dots that carry the opening story: the engine photograph breaks into them, they become a chart, then the ship.
   Every dot knows three places (engine, chart, ship); the graphics card moves it between them. */

/* The ship's outline in the picture, so its dots land on the ship and not on the sky. */
const HULL = [[.373, .6], [.395, .6], [.41, .545], [.425, .455], [.455, .41], [.52, .41], [.55, .4], [.6, .395], [.665, .385], [.735, .355], [.775, .35], [.79, .29], [.83, .29], [.85, .35], [.88, .37], [.925, .38], [.929, .505], [.88, .565], [.8, .638], [.7, .707], [.58, .757], [.5, .777], [.455, .787], [.428, .77], [.418, .71], [.4, .68], [.385, .64]];
export const inside = (x, y) => { let c = false; for (let i = 0, j = HULL.length - 1; i < HULL.length; j = i++) { const [a, b] = HULL[i], [p, q] = HULL[j]; if ((b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };

/* The chart, in fractions of its own box: one cylinder's trend against the mean, with a bar for each cylinder below. */
export const MEAN = 0.44, TEMPS = [396, 393, 397, 394, 396, 393, 438, 393], UNITS = TEMPS.map((t) => (t - 350) / 100); // they average 400; bars start at 350
export const trend = (x) => MEAN - 0.012 - 0.36 * Math.pow(x, 1.9) + 0.012 * Math.sin(x * 31) + 0.008 * Math.sin(x * 57);
export const bar = (i) => ({ x: (i + 0.16) / UNITS.length, w: 0.68 / UNITS.length, top: 1 - 0.42 * UNITS[i] });

const VERT = `
attribute vec2 a, b, c; attribute vec3 ca, cb, cc; attribute vec4 r;
uniform vec4 A, B, C; uniform vec2 res; uniform vec3 size; uniform float m, time, dpr, home;
varying vec3 col; varying float soft;
void main() {
  if (home > 0.5) { // from the ship back into its engine
    float t = clamp((m - 2.0) * 1.7 - r.x * 0.7, 0.0, 1.0); t = t * t * (3.0 - 2.0 * t); float s = sin(t * 3.14159), z = min(mix(size.z, size.z * 1.3, t), 4.6) * (0.55 + 0.7 * r.w * r.w) * smoothstep(0.0, 0.3, s);
    vec2 one = C.xy + c * C.zw, two = A.xy + a * A.zw, way = two - one, p = mix(one, two, t) + s * (vec2(-way.y, way.x) * (0.25 + 0.06 * r.y) + 38.0 * vec2(sin(one.y * 0.02 + time), cos(one.x * 0.02 + time)));
    col = mix(cc, ca, t); gl_PointSize = max(1.0, z * dpr); soft = 1.5 / max(1.5, z * dpr);
    gl_Position = vec4(p.x / res.x * 2.0 - 1.0, 1.0 - p.y / res.y * 2.0, 0.0, 1.0); return;
  }
  float second = step(1.0, m), t = clamp((m - second) * 1.55 - r.x * 0.55, 0.0, 1.0); t = t * t * (3.0 - 2.0 * t);
  vec2 from = mix(A.xy + a * A.zw, B.xy + b * B.zw, second), to = mix(B.xy + b * B.zw, C.xy + c * C.zw, second);
  float s = sin(t * 3.14159), reach = min(res.x, res.y);
  vec2 stream = vec2(sin(from.y * 0.011 + t * 3.0 + time * 0.3), cos(from.x * 0.009 + t * 4.0 + time * 0.25)); // neighbours travel together, as currents
  vec2 p = mix(from, to, t) + s * reach * (stream * 0.17 + (r.yz - 0.5) * 0.2);
  p += (0.7 + s * 14.0) * vec2(sin(time * 0.9 + r.w * 6.28), cos(time * 0.8 + r.y * 6.28));
  col = mix(mix(ca, cb, second), mix(cb, cc, second), t);
  float chart = mix(t, 1.0 - t, second), sweep = fract(time * 0.16) * 1.3 - 0.15, near = b.x - sweep;
  float lift = chart * exp(-near * near * 160.0); col = mix(col, vec3(1.0, 0.8, 0.2), lift * 0.55);
  float z = mix(mix(size.x, size.y, second), mix(size.y, size.z, second), t) * (0.75 + 0.5 * r.w) * (1.0 + 0.45 * s + 0.5 * lift);
  gl_PointSize = max(1.0, z * dpr); soft = 1.5 / max(1.5, z * dpr);
  gl_Position = vec4(p.x / res.x * 2.0 - 1.0, 1.0 - p.y / res.y * 2.0, 0.0, 1.0);
}`;
const FRAG = `
precision mediump float; varying vec3 col; varying float soft; uniform float alpha;
void main() { float d = length(gl_PointCoord - 0.5), k = alpha * (1.0 - smoothstep(0.5 - soft, 0.5, d)); if (k < 0.01) discard; gl_FragColor = vec4(col * k, k); }`;

export function createDots(canvas, count) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  const dots = { ready: false, build() {}, draw() {}, size() {} };
  if (!gl) return dots;
  const shader = (kind, code) => { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('The dots could not start.', gl.getProgramInfoLog(prog)); return dots; }
  gl.useProgram(prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const at = Object.fromEntries(['A', 'B', 'C', 'res', 'size', 'm', 'time', 'dpr', 'alpha', 'home'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  let shown = false;
  canvas.addEventListener('webglcontextlost', () => { dots.ready = false; });

  dots.build = (engine, ship) => {
    const read = (im) => { const c = document.createElement('canvas'); c.width = 960; c.height = 540; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 960, 540); const d = x.getImageData(0, 0, 960, 540).data; return (u, v) => { const n = (Math.min(539, Math.max(0, Math.floor(v * 540))) * 960 + Math.min(959, Math.max(0, Math.floor(u * 960)))) * 4; return [d[n] / 255, d[n + 1] / 255, d[n + 2] / 255]; }; };
    const E = read(engine), S = read(ship), STRIDE = 19, out = new Float32Array(count * STRIDE), rnd = Math.random;
    const cols = Math.round(Math.sqrt(count * 1.78)), rows = Math.ceil(count / cols), deep = (c, k) => c.map((v) => v * k);
    const BLUE = [0.05, 0.43, 0.72], TEAL = [0.0, 0.62, 0.7], NAVY = [0.06, 0.16, 0.35], RED = [0.95, 0.27, 0.16], PALE = [0.6, 0.73, 0.82];
    for (let i = 0; i < count; i++) {
      const u = 0.3 + 0.6 * (((i % cols) + 0.5) / cols), v = 0.4 + 0.6 * ((Math.floor(i / cols) + 0.5) / rows);
      let b, cb; const k = rnd();
      if (k < 0.07) { b = [rnd(), 0.06 + 0.125 * Math.floor(rnd() * 4)]; cb = PALE; }
      else if (k < 0.27) { const x = Math.sqrt(rnd()), y = trend(x); b = [x, y + (MEAN - y) * Math.pow(rnd(), 1.5)]; cb = [1, 0.62, 0.48]; }
      else if (k < 0.45) { const x = rnd(); b = [x, trend(x) + (rnd() - 0.5) * 0.016]; cb = RED; }
      else if (k < 0.55) { b = [rnd(), MEAN + (rnd() - 0.5) * 0.007]; cb = NAVY; }
      else { const w = UNITS.reduce((p, q) => p + q, 0); let n = 0, z = rnd() * w; while (z > UNITS[n]) z -= UNITS[n++]; const q = bar(n); b = [q.x + q.w * rnd(), q.top + (1 - q.top) * rnd()]; cb = n === 6 ? RED : n % 2 ? TEAL : BLUE; }
      let c, cc;
      if (rnd() < 0.9) { do c = [0.37 + 0.565 * rnd(), 0.285 + 0.505 * rnd()]; while (!inside(c[0], c[1])); cc = deep(S(c[0], c[1]), 0.92); }
      else { c = [0.3 + 0.68 * rnd(), 0.5 + 0.42 * rnd()]; cc = S(c[0], c[1]); }
      out.set([u, v, ...b, ...c, ...deep(E(u, v), 0.96), ...cb, ...cc, rnd(), rnd(), rnd(), rnd()], i * STRIDE);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW);
    let o = 0; for (const [n, w] of [['a', 2], ['b', 2], ['c', 2], ['ca', 3], ['cb', 3], ['cc', 3], ['r', 4]]) { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, w, gl.FLOAT, false, STRIDE * 4, o * 4); o += w; }
    dots.ready = true;
  };
  dots.size = (w, h, r) => { canvas.width = w * r; canvas.height = h * r; gl.viewport(0, 0, canvas.width, canvas.height); shown = true; };
  /* m: 0 engine, 1 chart, 2 ship. Boxes are where each picture sits on screen. fleet: draw the ship in several boxes instead of one. */
  dots.draw = ({ alpha, m, engine, chart, ship, fleet, share = 1, W, H, R, time }) => {
    if (alpha <= 0.003 || !dots.ready) { if (shown) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); shown = false; } return; }
    const box = (b) => [b.x, b.y, b.w, b.h], gap = (b, x, y, n) => Math.sqrt((b.w * x * b.h * y) / n);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4fv(at.A, box(engine)); gl.uniform4fv(at.B, box(chart)); gl.uniform2f(at.res, W, H);
    const home = m > 2; gl.uniform1f(at.home, home ? 1 : 0); gl.uniform1f(at.m, home ? m : Math.min(1.9999, m)); gl.uniform1f(at.time, time); gl.uniform1f(at.dpr, R); gl.uniform1f(at.alpha, alpha);
    const n = fleet ? Math.floor(count / 3) : Math.floor(count * share); // the dots are in random order, so any part of them is a whole ship
    for (const b of fleet || [ship]) {
      gl.uniform4fv(at.C, box(b)); gl.uniform3f(at.size, gap(engine, 0.6, 0.6, count) * 0.95, Math.max(1.8, gap(chart, 1, 0.34, count) * 1.05), Math.max(1.3, gap(b, 0.45, 0.4, fleet ? n : count) * 1.15));
      gl.drawArrays(gl.POINTS, 0, n);
    }
    shown = true;
  };
  return dots;
}
