/* How one picture becomes the next. Starting from a point, the old picture
   breaks into dots and the new one is already there underneath. Drawn on a spare canvas and copied into the scene. */
const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
const FRAG = `
precision highp float;
uniform sampler2D ta, tb; uniform vec4 A, B; uniform vec2 res, c, low, blank; uniform float p, time, dpr, far;
float hash(vec2 v) { v = fract(v * vec2(123.34, 345.45)); v += dot(v, v + 34.345); return fract(v.x * v.y); }
float noise(vec2 v) { vec2 i = floor(v), f = fract(v); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 paper(vec2 q) { return mix(vec3(0.965, 0.984, 0.996), vec3(0.851, 0.933, 0.969), q.y / res.y); }
vec3 sea(vec3 col, float y, float edge) { return edge < res.y - 1.0 ? mix(col, vec3(0.247, 0.639, 0.741), smoothstep(edge - res.y * 0.16, edge, y)) : col; }
vec2 spot(vec4 b, vec2 q) { vec2 u = (q - b.xy) / b.zw; return vec2(abs(u.x), min(u.y, 0.999)); }
vec3 one(vec2 q) { return blank.x > 0.5 ? paper(q) : sea(texture2D(ta, spot(A, q)).rgb, q.y, low.x); }
vec3 two(vec2 q) { return blank.y > 0.5 ? paper(q) : sea(texture2D(tb, spot(B, q)).rgb, q.y, low.y); }
float front(vec2 q) { // above 0: the signal has passed
  vec2 d = (q - c) / min(res.x, res.y);
  float n = noise(d * 2.6 + 7.0) * 0.6 + noise(d * 6.0 - time * 0.12) * 0.28 + noise(d * 15.0) * 0.12;
  return mix(-0.62, far + 0.42, p) - length(d * vec2(0.82, 1.2)) - (n - 0.5) * 0.7;
}
void main() {
  vec2 q = vec2(gl_FragCoord.x, res.y * dpr - gl_FragCoord.y) / dpr;
  float k = front(q), w = 0.2; vec3 col;
  if (k < -0.3) col = one(q);
  else if (k > 0.3) col = two(q);
  else {
    vec2 out_ = normalize(q - c + 0.001);
    float push = exp(-k * k * 40.0) * 26.0; col = two(q - out_ * push);
    float g = 7.0; vec2 m = (floor(q / g) + 0.5) * g; float kc = front(m), size = clamp(-kc / w, 0.0, 1.0) * 0.78;
    vec3 old = mix(one(m), one(q + out_ * push * 0.5), smoothstep(0.45, 0.78, size));
    col = mix(col, old, smoothstep(size + 0.07, size - 0.07, length(q - m) / g) * step(0.01, size));
    col = mix(col, vec3(1.0), exp(-pow((k + 0.01) / 0.022, 2.0)) * 0.55); // a thin edge of light
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export function createMelt() {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { alpha: false, antialias: false }), tex = {}; let lost = false;
  if (!gl) return null;
  const shader = (kind, code) => { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('The picture changes could not start.', gl.getProgramInfoLog(prog), gl.getShaderInfoLog(gl.getAttachedShaders(prog)[1])); return null; }
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(['ta', 'tb', 'A', 'B', 'res', 'c', 'low', 'blank', 'p', 'time', 'dpr', 'far'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform1i(at.ta, 0); gl.uniform1i(at.tb, 1);
  canvas.addEventListener('webglcontextlost', () => { lost = true; });
  return {
    canvas,
    add(name, image) {
      tex[name] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[name]);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      const one = { name, box: { x: 0, y: 0, w: 1, h: 1 } }; this.draw({ a: one, b: one, from: [0, 0], p: 0.5, W: 1, H: 1, R: 1, time: 0 }); // hand it to the graphics card now, not in the middle of a change
    },
    size(w, h, r) { canvas.width = w * r; canvas.height = h * r; gl.viewport(0, 0, canvas.width, canvas.height); },
    /* a and b: { name, box }, or null for blank paper. from: the point on screen it spreads from. p: 0 to 1. */
    draw({ a, b, from, p, W, H, R, time }) {
      if (lost || (a && !tex[a.name]) || (b && !tex[b.name])) return false;
      const box = (s) => s ? [s.box.x, s.box.y, s.box.w, s.box.h] : [0, 0, 1, 1], any = Object.values(tex)[0], m = Math.min(W, H);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a ? tex[a.name] : any); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b ? tex[b.name] : any);
      gl.uniform4fv(at.A, box(a)); gl.uniform4fv(at.B, box(b)); gl.uniform2f(at.res, W, H); gl.uniform2f(at.c, from[0], from[1]);
      gl.uniform2f(at.low, a?.box.area ?? H, b?.box.area ?? H); gl.uniform2f(at.blank, a ? 0 : 1, b ? 0 : 1);
      gl.uniform1f(at.p, p); gl.uniform1f(at.time, time); gl.uniform1f(at.dpr, R);
      gl.uniform1f(at.far, Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot((x - from[0]) * 0.82, (y - from[1]) * 1.2))) / m);
      gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    },
  };
}
