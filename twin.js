/* The ship's digital twin: a skeleton in three dimensions, with its machinery and what flows between the parts.
   In metres: x runs from the stern (0) to the bow, y is up from the waterline, z points out of the side we see.
   PHOTO is the camera that took img/ship.webp, worked out from points on the picture, so the skeleton starts exactly on the ship.
   Machinery is drawn larger than life, and placed so that nothing hides anything else. */
export const PHOTO = { az: 0.3935, el: 0.1154, dist: 340.75, tx: 110, ty: 5, f: 2.9702, cu: 0.7033, cv: 0.589 };
const LEN = 228, HALF = 16, DECK = 12.3, KEEL = -11;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;

/* Places the page can label. */
export const SPOTS = { engine: [48, -10, 5], unit7: [38.5, 9, 1], generators: [84, -10, 3], board: [80, 9, 1], pumps: [24, -10, 9], fuel: [121, -10, 6], purifiers: [105, -10, 2], gateway: [66, 15, 2], bridge: [47, 36, 4], propeller: [2, -11.5, 0], cargo: [135, 12.3, 16], ballast: [160, -10, 8], thruster: [204, -8, 0] };

const HULL = 0, CARGO = 1, HOUSE = 2, MACHINE = 3, SPIN = 4, FUEL = 5, POWER = 6, WATER = 7, SIGNAL = 8, SEA = 9, HOT = 10, WELL = 11; // unit 7 is drawn twice, hot and well, and one of them shows
const WHITE = [1, 1, 1], ICE = [0.72, 0.93, 1], GOLD = [1, 0.82, 0.2], RED = [1, 0.3, 0.2], STEEL = [0.86, 0.95, 1], ORANGE = [1, 0.62, 0.3], CYAN = [0.45, 0.97, 1];

function model() {
  const lines = [], faces = [];
  const line = (g, a, b, c, alpha = 1, w = 1.2, s0 = 0, s1 = 0) => lines.push([a, b, c, alpha, g, s0, s1, Math.random(), w]);
  const path = (g, pts, c, alpha, w, closed) => { let s = 0; (closed ? [...pts, pts[0]] : pts).reduce((a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); line(g, a, b, c, alpha, w, s, s + d); s += d; return b; }); };
  const SUN = [-0.35, 0.8, 0.49];
  const face = (g, pts, c, alpha = 1) => {
    const [p, q, r] = pts, u = q.map((v, i) => v - p[i]), v = r.map((w, i) => w - p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    const k = 0.35 + 0.65 * Math.abs((n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) / l); // lit from both sides, as nothing here is closed for certain
    for (let i = 1; i < pts.length - 1; i++) for (const o of [pts[0], pts[i], pts[i + 1]]) faces.push([o, c.map((v, i) => v * k + [0.2, 0.5, 0.8][i] * (1 - k)), alpha, g]);
  };
  const box = (g, x0, x1, y0, y1, z0, z1, c, { fill = 1, edge = WHITE, ea = 0.8, w = 1.1 } = {}) => {
    const p = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    if (fill) for (const f of [[0, 1, 2, 3], [4, 5, 6, 7], [3, 2, 6, 7], [0, 1, 5, 4], [0, 3, 7, 4], [1, 2, 6, 5]]) face(g, f.map((i) => p[i]), c, fill);
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) line(g, p[a], p[b], edge, ea, w);
  };
  const drum = (g, [x, y, z], axis, r, len, c, { n = 16, edge = WHITE, ea = 0.7, r2 = r } = {}) => { // a cylinder from a point, along x or y
    const ring = (d, q) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, u = Math.cos(a) * q, v = Math.sin(a) * q; return axis === 'x' ? [x + d, y + u, z + v] : [x + u, y + d, z + v]; });
    const A = ring(0, r), B = ring(len, r2);
    A.forEach((p, i) => { const j = (i + 1) % n; face(g, [p, A[j], B[j], B[i]], c); if (i % 4 === 0) line(g, p, B[i], edge, ea * 0.4, 0.8); });
    face(g, A, c); face(g, B, c); path(g, A, edge, ea, 1, true); path(g, B, edge, ea, 1, true);
  };

  /* Hull: ribs, stringers and bulkheads. */
  const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const half = (x, y) => {
    const v = (y - KEEL) / (DECK - KEEL), low = 1 - v, stem = 215 + Math.max(0, y) * 0.78 + (y < 0 ? 3 * Math.sin(clamp(-y / 9) * Math.PI) : 0);
    const fore = clamp((stem - x) / mix(34, 78, low)), aft = clamp((x + 1 + Math.max(0, y) * 0.1) / mix(6, 62, Math.max(0, low * 1.25 - 0.2)));
    return HALF * Math.pow(1 - Math.pow(1 - fore, 2.2), 0.8) * mix(0.9, 1, smooth(aft)) * Math.pow(smooth(aft), 0.55 * low + 0.02) * Math.sqrt(1 - Math.pow(1 - clamp(v / 0.22, 0.03), 2.4));
  };
  const top = (x) => DECK + 5.2 * smooth((x - 188) / 16), ys = [0, 0.06, 0.14, 0.26, 0.4, 0.55, 0.7, 0.85, 1];
  const rib = (x, side) => ys.map((k) => { const y = mix(KEEL, top(x), k); return [x, y, side * half(x, y)]; });
  const XS = Array.from({ length: 58 }, (_, i) => i * 4).filter((x) => x < 228);
  XS.forEach((x, i) => { for (const s of [1, -1]) { const r = rib(x, s); path(HULL, r, i % 5 ? ICE : WHITE, i % 5 ? 0.42 : 0.8, i % 5 ? 1 : 1.5); if (i) { const q = rib(XS[i - 1], s); r.forEach((p, k) => line(HULL, q[k], p, k === 8 ? WHITE : ICE, k === 8 ? 0.95 : 0.34, k === 8 ? 1.8 : 0.9)); } }
    if (i % 5 === 0 || i > 47) line(HULL, [x, top(x), half(x, top(x))], [x, top(x), -half(x, top(x))], ICE, 0.5, 1);
    if (i % 5 === 0) for (const k of [0.3, 0.6]) { const y = mix(KEEL, DECK, k), h = half(x, y); line(HULL, [x, y, h], [x, y, -h], ICE, 0.22, 0.8); } });
  path(HULL, Array.from({ length: 10 }, (_, i) => { const y = mix(KEEL, 17.5, i / 9); return [215 + Math.max(0, y) * 0.74 + (y < 0 ? 3 * Math.sin(clamp(-y / 9) * Math.PI) : 0), y, 0]; }), WHITE, 0.95, 2);
  path(HULL, [[0, DECK, 14], [0, DECK, -14]], WHITE, 0.9, 1.6);
  box(HULL, 200, 208, -8, -3, -5, 5, STEEL, { fill: 0, edge: CYAN, ea: 0.6 }); // bow thruster
  line(HULL, [199, 17, 0], [199, 41, 0], WHITE, 0.9, 1.8); line(HULL, [197, 34, 0], [201, 34, 0], WHITE, 0.8, 1.2); line(HULL, [199, 34, -3], [199, 34, 3], WHITE, 0.8, 1.2);

  /* Cargo: every stack, as an open crate. */
  const bays = [[176, 190, 25], [160, 174, 25], [144, 158, 25], [128, 142, 28], [112, 126, 28], [96, 110, 28], [80, 94, 28], [64, 78, 28], [16, 30, 25], [2, 15, 25]];
  bays.forEach(([a, b, h]) => {
    const rows = Math.round((h - DECK) / 2.7), hh = (h - DECK) / rows;
    for (let r = 0; r <= rows; r++) { const y = DECK + r * hh; for (const z of [-HALF, HALF]) line(CARGO, [a, y, z], [b, y, z], ICE, 0.6); for (const x of [a, b]) line(CARGO, [x, y, -HALF], [x, y, HALF], ICE, x === b ? 0.6 : 0.25); }
    for (let c = 0; c <= 12; c++) { const z = mix(-HALF, HALF, c / 12); line(CARGO, [b, DECK, z], [b, h, z], ICE, 0.45, 0.9); line(CARGO, [a, h, z], [b, h, z], ICE, 0.35, 0.9); }
    for (const x of [a, b]) for (const z of [-HALF, HALF]) line(CARGO, [x, DECK, z], [x, h, z], WHITE, 0.7);
  });

  /* Bridge and funnel. */
  for (let k = 0; k < 7; k++) { const y = DECK + k * 2.75; box(HOUSE, 40, 54, y, y + 2.75, -10.5, 10.5, STEEL, { fill: 0, ea: 0.7 }); for (let w = -4; w <= 4; w++) box(HOUSE, 54, 54, y + 1, y + 1.9, w * 2.2 - 0.5, w * 2.2 + 0.5, STEEL, { fill: 0, edge: ICE, ea: 0.35, w: 0.8 }); }
  box(HOUSE, 43, 51, 30, 32, -16, 16, STEEL, { fill: 0, ea: 0.9, w: 1.4 }); box(HOUSE, 41, 53, 32, 35.4, -9, 9, STEEL, { fill: 0.5, edge: WHITE, ea: 0.9, w: 1.4 });
  line(HOUSE, [47, 35, 0], [47, 46, 0], WHITE, 0.9, 1.8); line(HOUSE, [47, 42, -4], [47, 42, 4], WHITE, 0.9, 1.4); line(HOUSE, [44, 39, 0], [50, 39, 0], WHITE, 0.8, 1.2);
  box(HOUSE, 31, 37, DECK, 33, -4, 4, STEEL, { fill: 0, ea: 0.6 }); path(HOUSE, [[34, 33, 0], [34, 12, 0], [36, 9, -3]], ORANGE, 0.55, 2);

  /* Main engine: bedplate, frame, eight units, exhaust receiver and turbocharger. */
  box(MACHINE, 33, 63, -9, -6.5, -5, 5, STEEL); box(MACHINE, 34, 62, -6.5, 1, -3.6, 3.6, STEEL); box(MACHINE, 34.5, 61.5, 1, 3.2, -4.4, 4.4, STEEL);
  for (let n = 0; n < 8; n++) {
    const x = 59.6 - n * 3.35; // unit 1 is at the forward end
    for (const [g, c, wire] of n === 6 ? [[HOT, RED, RED], [WELL, STEEL, WHITE]] : [[MACHINE, STEEL, WHITE]]) { drum(g, [x, 3.2, 1], 'y', 1.35, 4.2, c); drum(g, [x, 7.4, 1], 'y', 0.75, 1.2, c, { n: 10 }); path(g, [[x, 7.6, 0], [x, 9, -2.4]], wire, 0.9, 2.2); }
    box(MACHINE, x - 1.05, x + 1.05, -4.8, -1, 3.6, 3.7, STEEL, { ea: 0.9 });
  }
  drum(MACHINE, [34, 9.4, -3], 'x', 1.4, 27, STEEL); drum(MACHINE, [29.5, 8.4, -2], 'x', 2.5, 4, STEEL, { r2: 1.5 });
  /* Shaft, propeller and rudder. */
  drum(MACHINE, [6, -5.5, 0], 'x', 0.85, 27, STEEL); for (const x of [12, 19, 26]) box(MACHINE, x, x + 2, -8.5, -4, -1.8, 1.8, STEEL);
  drum(SPIN, [2.6, -5.5, 0], 'x', 1.1, 3.4, GOLD);
  for (let n = 0; n < 5; n++) { const a = n / 5 * Math.PI * 2, P = (r, d, x) => [x, -5.5 + Math.cos(a + d) * r, Math.sin(a + d) * r], blade = [P(0.9, -0.3, 3.2), P(3.4, -0.36, 2.8), P(5.3, 0.02, 4), P(4.2, 0.34, 5), P(0.9, 0.3, 5)]; face(SPIN, blade, GOLD); path(SPIN, blade, WHITE, 0.8, 1, true); }
  box(MACHINE, -4.4, 0.2, -10.5, 1.5, -0.4, 0.4, STEEL); box(MACHINE, -4, 2, 4, 7, -3, 3, STEEL); line(MACHINE, [-1.6, 1.5, 0], [-1.6, 4, 0], WHITE, 1, 2.4);
  /* Generators: an engine and an alternator on one bed. */
  for (const x of [70, 81, 92]) { box(MACHINE, x, x + 9, -9, -8, -2.4, 2.4, STEEL); box(MACHINE, x, x + 5.4, -8, -4, -1.7, 1.7, STEEL); for (let k = 0; k < 4; k++) drum(MACHINE, [x + 0.8 + k * 1.25, -4, 0], 'y', 0.5, 1.2, STEEL, { n: 8 }); drum(MACHINE, [x + 5.6, -6, 0], 'x', 1.8, 3.2, GOLD); }
  for (let k = 0; k < 6; k++) { const x = 71 + k * 3; box(MACHINE, x, x + 3, 2, 8, -1.4, 1.4, STEEL, { ea: 0.9 }); box(MACHINE, x + 0.7, x + 2.3, 5.4, 6.8, 1.4, 1.5, GOLD, { ea: 0.5 }); }
  /* Cooling pumps, purifiers, fuel tank. */
  for (const x of [19, 24, 29]) { drum(MACHINE, [x, -9, 8], 'y', 1.5, 2, CYAN); drum(MACHINE, [x, -7, 8], 'y', 0.95, 3.6, STEEL); }
  for (const x of [102, 108]) { box(MACHINE, x - 1.8, x + 1.8, -9, -7.6, -1.8, 1.8, STEEL); drum(MACHINE, [x, -7.6, 0], 'y', 1.6, 3, ORANGE, { r2: 0.9 }); drum(MACHINE, [x, -4.6, 0], 'y', 0.9, 1.2, STEEL, { n: 10 }); }
  box(MACHINE, 114, 128, -9, 1.5, -6, 6, ORANGE, { fill: 0.34 }); path(MACHINE, [[114, -2.5, 6], [128, -2.5, 6], [128, -2.5, -6], [114, -2.5, -6]], ORANGE, 0.9, 1.4, true);
  /* Gateway and the ship's server: MarineSense. */
  box(MACHINE, 63.4, 68.6, 10, 14, -1.6, 1.6, GOLD, { w: 1.8 }); box(MACHINE, 45, 49, 20, 25, -2, 2, GOLD, { w: 1.6 });

  /* Ballast tanks along the bottom. */
  for (const x of [134, 148, 162, 176]) box(MACHINE, x, x + 11, -10, -5.5, -7, 7, CYAN, { fill: 0.22, ea: 0.6 });

  /* What passes between them. */
  const run = (g, c, w, ...paths) => paths.forEach((p) => path(g, p, c, 1, w * 1.5));
  run(FUEL, ORANGE, 3, [[114, -8, 6], [111, -8, 4], [108, -8.4, 2]], [[106, -6, 1], [103.6, -6, 1]], [[100, -8, 3], [98, -10, 5], [66, -10, 5], [64, -8, 5], [62, -5, 4]], [[98, -10, 5], [96, -10, 4], [94, -8, 3]]);
  run(POWER, GOLD, 2.6, [[77, -4, 1], [77, 2, 1]], [[88, -4, 1], [86, 0, 1], [86, 2, 1]], [[99, -4, 1], [99, 1, 1], [89, 4, 1]], [[71, 7, 1], [70, 10.6, 5], [31, 10.9, 7], [29, 8, 8], [29, -3, 8]], [[31, 10.9, 7], [24, 8, 8], [24, -3, 8]], [[24, 8, 8], [19, 6, 8], [19, -3, 8]], [[19, 6, 8], [6, 6, 4], [2, 5.5, 2]]);
  run(WATER, CYAN, 3, [[19, -8, 9.5], [24, -8, 9.5], [29, -8, 9.5], [32, -7, 7], [34, -4, 4]], [[62, 2, 4.6], [35, 2, 4.6], [32, -1, 8], [30, -5, 9]], [[34, -9.6, 6], [68, -9.6, 6], [72, -7, 3]]);
  const HUB = [66, 12, 2];
  run(SIGNAL, WHITE, 2.2, [[39.5, 8.6, 2], [41, 13.4, 3], [60, 13.4, 3], HUB], [[53, 8.6, 2], [55, 12.4, 3], HUB], [[79, 8, 1], [77, 11.5, 2], HUB], [[84, -4, 2], [84, 0.6, 3], [69.4, 0.6, 3], [68, 8, 2], HUB], [[105, -3, 2], [105, 11, 3], [80, 12.4, 3], HUB], [[121, 1.5, 6], [119, 13.4, 5], [80, 13.4, 3], HUB], [[24, -3.4, 8], [22, 11.6, 8], [40, 14.2, 6], HUB], [[-1, 7, 2], [6, 14.6, 5], [40, 15, 5], HUB], [[204, -3, 0], [204, 6, 4], [136, 7.5, 6], [80, 7.5, 6], HUB], [[182, -5.5, 5], [182, 2, 6], [134, 4, 6], [80, 5.5, 6], HUB], [[153, -5.5, 5], [153, 3.2, 6]], [[183, 12.3, 15], [135, 11, 15], [84, 11, 12], HUB], [[151, 12.3, 15], [151, 11.3, 15]], [[119, 12.3, 15], [119, 11, 15]]);
  run(SIGNAL, GOLD, 3, [[66, 14, 1], [64, 18, 1], [56, 22.5, 1], [49, 22.5, 1]], [[47, 25, 1], [47, 32, 1]]);

  /* The sea as a grid, fading out from the ship. */
  for (let x = -260; x <= 500; x += 20) for (let z = -240; z <= 240; z += 20) { const f = clamp(1 - Math.hypot((x - 110) / 380, z / 250)); if (f > 0) { line(SEA, [x, 0, z], [x + 20, 0, z], ICE, f * 0.4, 0.9); line(SEA, [x, 0, z], [x, 0, z + 20], ICE, f * 0.4, 0.9); } }
  return { lines, faces };
}

const CAMERA = `
uniform vec3 eye, right, up, ahead; uniform vec3 lens; uniform vec2 res; uniform float time, dpr, lift, cutA, cutB; uniform float show[12];
vec3 cam(vec3 p) { vec3 d = p - eye; float z = dot(d, ahead); return vec3(lens.x + lens.z * dot(d, right) / z, lens.y - lens.z * dot(d, up) / z, z); }
vec3 move(vec3 p, float g) {
  if (g == 1.0) p.y += lift * (14.0 + 5.0 * sin(p.x * 0.05));
  if (g == 4.0) { float a = time * 3.2, c = cos(a), s = sin(a); vec2 q = p.yz - vec2(-5.5, 0.0); p.yz = vec2(-5.5, 0.0) + mat2(c, s, -s, c) * q; }
  return p;
}
/* 0 before the scan has reached a point, 1 once it has settled; the second part takes it away again. */
float born(float x, float seed) { float w = res.x * 0.11; return smoothstep(0.0, w, x - cutA - seed * w * 0.7) * smoothstep(0.0, res.x * 0.03, cutB - x); }
vec4 clip(vec3 s) { return vec4(s.x / res.x * 2.0 - 1.0, 1.0 - s.y / res.y * 2.0, clamp(s.z / 700.0, 0.0, 1.0) * 2.0 - 1.0, 1.0); }`;
const LINE_V = `attribute vec3 a, b; attribute vec4 col, info; attribute vec3 corner; ${CAMERA}
varying vec4 c; varying float s, flow, side, wide;
void main() {
  float g = info.x; vec3 A = cam(move(a, g)), B = cam(move(b, g)); vec2 mid = (A.xy + B.xy) * 0.5;
  float k = born(mid.x, info.w), out_ = 1.0 - k; vec3 P = corner.x < 0.5 ? A : B;
  vec2 dir = B.xy - A.xy; float len = length(dir); dir = len > 0.01 ? dir / len : vec2(1.0, 0.0);
  float w = corner.z * (1.0 + out_ * 1.2) + 1.0; wide = w;
  vec2 fly = out_ * vec2(0.03 + 0.10 * info.w, (fract(info.w * 7.3) - 0.5) * 0.3) * res.y; // pieces arrive from ahead of the ship and lock into place
  P.xy += fly + vec2(-dir.y, dir.x) * corner.y * w * 0.5 + dir * (corner.x - 0.5) * 0.6;
  float on = show[int(g + 0.5)]; c = vec4(mix(col.rgb, vec3(1.0), out_ * 0.7), col.a * on * smoothstep(0.0, 0.25, k) * (1.0 + out_));
  if (A.z < 8.0 || B.z < 8.0) c.a = 0.0;
  s = corner.x < 0.5 ? info.y : info.z; flow = g > 4.5 && g < 8.5 ? 1.0 : 0.0; side = corner.y; gl_Position = clip(P);
}`;
const LINE_F = `precision highp float; varying vec4 c; varying float s, flow, side, wide; uniform float time;
void main() { float edge = smoothstep(1.0, 1.0 - 1.6 / wide, abs(side)), a = c.a * edge; vec3 col = c.rgb;
  if (flow > 0.5) { float p = fract(s / 11.0 - time * 1.1), beat = smoothstep(0.45, 0.95, p) * (1.0 - smoothstep(0.95, 1.0, p)); a *= 0.42 + 0.58 * beat; col = mix(col, vec3(1.0), beat * 0.6); }
  a = min(a, 1.0); if (a < 0.004) discard; gl_FragColor = vec4(col * a, a); }`;
const FACE_V = `attribute vec3 a; attribute vec4 col; attribute float g; ${CAMERA} varying vec4 c;
void main() { vec3 P = cam(move(a, g)); float k = born(P.x, 0.5); c = vec4(col.rgb, col.a * show[int(g + 0.5)] * k); gl_Position = clip(P); }`;
const FACE_F = `precision highp float; varying vec4 c; void main() { if (c.a < 0.01) discard; gl_FragColor = vec4(c.rgb * c.a, c.a); }`;
/* The photograph's own colours, lifted off the ship as the scan passes. */
const SKIN_V = `attribute vec2 a; attribute vec4 col; attribute vec2 r; uniform vec4 photo; uniform vec2 res; uniform float cutA, dpr, time; varying vec4 c;
void main() { vec2 p = photo.xy + a * photo.zw; float age = (p.x - cutA) / (res.x * (0.10 + 0.22 * r.x)), t = clamp(age, 0.0, 1.0);
  p += t * t * res.y * vec2(0.10 + 0.22 * r.x, -0.30 * r.y) + t * 16.0 * vec2(sin(time * 2.0 + r.y * 40.0), cos(time * 2.0 + r.x * 40.0));
  c = vec4(col.rgb, step(0.0, age) * (1.0 - t)); gl_PointSize = dpr * mix(photo.w / 230.0, 1.5, t) * (0.7 + r.y); gl_Position = vec4(p.x / res.x * 2.0 - 1.0, 1.0 - p.y / res.y * 2.0, 0.0, 1.0); }`;
const SKIN_F = `precision highp float; varying vec4 c; void main() { if (c.a < 0.01 || length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(c.rgb * c.a, c.a); }`;

export function createTwin(canvas, small) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null;
  let drawn = true, view = null, skin = null;
  const program = (v, f, layout) => {
    const p = gl.createProgram();
    for (const [k, code] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, code.replace(/show\[int\(g \+ 0\.5\)\]/g, 'pick(g)').replace('vec3 cam(', 'float pick(float g) { float o = 0.0; for (int i = 0; i < 12; i++) if (abs(float(i) - g) < 0.5) o = show[i]; return o; }\nvec3 cam(')); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.warn('The twin could not start.', gl.getProgramInfoLog(p));
    const u = {}, stride = layout.reduce((n, [, w]) => n + w, 0);
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    return { p, u, stride, layout, ok: gl.getProgramParameter(p, gl.LINK_STATUS) };
  };
  const fill = (P, data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { P, b, n: data.length / P.stride }; };
  const bind = ({ P, b }) => { gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i); let o = 0; for (const [n, w] of P.layout) { const l = gl.getAttribLocation(P.p, n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, w, gl.FLOAT, false, P.stride * 4, o * 4); } o += w; } };
  const L = program(LINE_V, LINE_F, [['a', 3], ['b', 3], ['col', 4], ['info', 4], ['corner', 3]]), F = program(FACE_V, FACE_F, [['a', 3], ['col', 4], ['g', 1]]), S = program(SKIN_V, SKIN_F, [['a', 2], ['col', 4], ['r', 2]]);
  if (!L.ok || !F.ok || !S.ok) return null;
  const { lines, faces } = model(), quad = [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]], data = { under: [], over: [], flow: [] };
  for (const [a, b, c, alpha, g, s0, s1, seed, w] of lines) { const to = g === MACHINE || g === SPIN || g >= HOT ? data.over : g >= FUEL && g <= SIGNAL ? data.flow : data.under; for (const [e, side] of quad) to.push(...a, ...b, ...c, alpha, g, s0, s1, seed, e, side, w); }
  const under = fill(L, data.under), over = fill(L, data.over), flows = fill(L, data.flow), solid = fill(F, faces.flatMap(([p, c, alpha, g]) => [...p, ...c, alpha, g]));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);

  return {
    size(w, h, r) { canvas.width = w * r; canvas.height = h * r; gl.viewport(0, 0, canvas.width, canvas.height); drawn = true; },
    /* Colours for the pieces of photograph, from the ship's picture and its outline. */
    wrap(image, inside) {
      const c = document.createElement('canvas'); c.width = 960; c.height = 540; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(image, 0, 0, 960, 540); const d = x.getImageData(0, 0, 960, 540).data, out = [];
      for (let n = small ? 6000 : 15000; n > 0;) { const u = 0.37 + 0.565 * Math.random(), v = 0.285 + 0.505 * Math.random(); if (!inside(u, v)) continue; const k = (Math.floor(v * 540) * 960 + Math.floor(u * 960)) * 4; out.push(u, v, d[k] / 255, d[k + 1] / 255, d[k + 2] / 255, 1, Math.random(), Math.random()); n--; }
      skin = fill(S, out);
    },
    clear() { if (drawn) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); drawn = false; } },
    /* pose: az, el, dist, tx, ty and the lens in screen pixels (cx, cy, f). show: how visible each group is. Drawn only between cutA and cutB across the screen. */
    draw({ pose, show, lift, cutA, cutB, photo, W, H, R, time }) {
      const { az, el, dist, tx, ty, cx, cy, f } = pose, ce = Math.cos(el), ahead = [-ce * Math.cos(az), -Math.sin(el), -ce * Math.sin(az)], right = [-Math.sin(az), 0, Math.cos(az)];
      const up = [-Math.sin(el) * Math.cos(az), ce, -Math.sin(el) * Math.sin(az)], eye = [tx - ahead[0] * dist, ty - ahead[1] * dist, -ahead[2] * dist];
      view = { eye, right, up, ahead, cx, cy, f };
      gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); drawn = true;
      const paint = (m) => {
        bind(m); const u = m.P.u; gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.right, right); gl.uniform3fv(u.up, up); gl.uniform3fv(u.ahead, ahead); gl.uniform3f(u.lens, cx, cy, f);
        gl.uniform2f(u.res, W, H); gl.uniform1f(u.time, time); gl.uniform1f(u.lift, lift); gl.uniform1f(u.cutA, cutA); gl.uniform1f(u.cutB, cutB); gl.uniform1fv(u.show, show); gl.drawArrays(gl.TRIANGLES, 0, m.n);
      };
      gl.disable(gl.DEPTH_TEST); paint(under);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 2); paint(solid); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.depthMask(false); paint(over); gl.disable(gl.DEPTH_TEST); paint(flows);
      if (skin && cutA > -W * 0.4 && cutA < W * 1.05) { bind(skin); gl.uniform4f(S.u.photo, photo.x, photo.y, photo.w, photo.h); gl.uniform2f(S.u.res, W, H); gl.uniform1f(S.u.cutA, cutA); gl.uniform1f(S.u.dpr, R); gl.uniform1f(S.u.time, time); gl.drawArrays(gl.POINTS, 0, skin.n); }
    },
    at(p) { if (!view) return [-1, -1]; const d = p.map((v, i) => v - view.eye[i]), dot = (q) => d[0] * q[0] + d[1] * q[1] + d[2] * q[2], z = dot(view.ahead); return [view.cx + view.f * dot(view.right) / z, view.cy - view.f * dot(view.up) / z]; },
  };
}
