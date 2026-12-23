/* The ship drawn in dots, for the moment one ship becomes a fleet. */

/* The ship's outline in the picture, so its dots land on the ship and not on the sky. */
const HULL = [[.373, .6], [.395, .6], [.41, .545], [.425, .455], [.455, .41], [.52, .41], [.55, .4], [.6, .395], [.665, .385], [.735, .355], [.775, .35], [.79, .29], [.83, .29], [.85, .35], [.88, .37], [.925, .38], [.929, .505], [.88, .565], [.8, .638], [.7, .707], [.58, .757], [.5, .777], [.455, .787], [.428, .77], [.418, .71], [.4, .68], [.385, .64]];
export const inside = (x, y) => { let c = false; for (let i = 0, j = HULL.length - 1; i < HULL.length; j = i++) { const [a, b] = HULL[i], [p, q] = HULL[j]; if ((b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };

const VERT = `
attribute vec2 c; attribute vec3 cc; attribute vec4 r;
uniform vec4 C; uniform vec2 res; uniform float size, time, dpr, loose; varying vec3 col; varying float soft;
void main() { // loose: how far the dots have let go of the ship
  vec2 p = C.xy + c * C.zw, stream = vec2(sin(p.y * 0.011 + time * 0.3), cos(p.x * 0.009 + time * 0.25)); // neighbours travel together, as currents
  p += loose * min(res.x, res.y) * (stream * 0.12 + (r.yz - 0.5) * 0.16) + 0.7 * vec2(sin(time * 0.9 + r.w * 6.28), cos(time * 0.8 + r.y * 6.28));
  float z = size * (0.75 + 0.5 * r.w) * (1.0 + 0.45 * loose); col = cc; gl_PointSize = max(1.0, z * dpr); soft = 1.5 / max(1.5, z * dpr);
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
  const at = Object.fromEntries(['C', 'res', 'size', 'time', 'dpr', 'alpha', 'loose'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  let shown = false;
  canvas.addEventListener('webglcontextlost', () => { dots.ready = false; });

  dots.build = (ship) => {
    const c = document.createElement('canvas'); c.width = 960; c.height = 540; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(ship, 0, 0, 960, 540); const px = x.getImageData(0, 0, 960, 540).data;
    const STRIDE = 9, out = new Float32Array(count * STRIDE), rnd = Math.random;
    for (let i = 0; i < count; i++) {
      let u, v; do { u = 0.37 + 0.565 * rnd(); v = 0.285 + 0.505 * rnd(); } while (!inside(u, v));
      const n = (Math.floor(v * 540) * 960 + Math.floor(u * 960)) * 4; out.set([u, v, px[n] / 272, px[n + 1] / 272, px[n + 2] / 272, rnd(), rnd(), rnd(), rnd()], i * STRIDE);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW);
    let o = 0; for (const [n, w] of [['c', 2], ['cc', 3], ['r', 4]]) { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, w, gl.FLOAT, false, STRIDE * 4, o * 4); o += w; }
    dots.ready = true;
  };
  dots.size = (w, h, r) => { canvas.width = w * r; canvas.height = h * r; gl.viewport(0, 0, canvas.width, canvas.height); shown = true; };
  /* boxes: where each ship's picture sits on screen. */
  dots.draw = ({ alpha, loose, boxes, W, H, R, time }) => {
    if (!shown && (alpha <= 0.003 || !dots.ready)) return;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); shown = false; if (alpha <= 0.003 || !dots.ready) return;
    gl.uniform2f(at.res, W, H); gl.uniform1f(at.time, time); gl.uniform1f(at.dpr, R); gl.uniform1f(at.alpha, alpha); gl.uniform1f(at.loose, loose);
    for (const b of boxes) { gl.uniform4f(at.C, b.x, b.y, b.w, b.h); gl.uniform1f(at.size, Math.max(1.3, Math.sqrt((b.w * 0.45 * b.h * 0.4) / count) * 1.15)); gl.drawArrays(gl.POINTS, 0, count); }
    shown = true;
  };
  return dots;
}
