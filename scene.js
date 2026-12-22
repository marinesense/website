/* The ship behind the words: five pictures of one ship, a camera that flies between them, and live light on top.
   Points are fractions of the picture, [across, down]. */
import { createDots, inside, trend, bar, MEAN, UNITS, TEMPS } from './dots.js';
import { createTwin, PHOTO, SPOTS } from './twin.js';
import { createMelt } from './melt.js';

const BRIDGE = [0.808, 0.357], STERN = [0.856, 0.567], BOW = [0.45, 0.627], BOX = [0.634, 0.641], HOLO = [0.49, 0.417];

/* One per step. from and to: where the camera comes in and goes out, and how close. shift: moves the picture right, clear of the words. */
const SCENES = [
  { pic: 'ship', to: [STERN, 2.3], shift: 0.03, whole: true, phone: 0.66 },
  { pic: 'engine', from: [[0.7, 0.6], 1.35], to: [BOX, 2], phone: 0.7 },
  { pic: 'crew', from: [[0.54, 0.577], 1.35], to: [HOLO, 2.4], shift: 0.09, phone: 0.6 },
  { pic: 'twin', from: [[0.6, 0.5], 1.35], shift: 0.03, whole: true, phone: 0.66 },
  { pic: 'mind', shift: 0.03, whole: true, phone: 0.66 },
  { pic: 'ship', shift: 0.03, whole: true, phone: 0.66 },
];
const SWEEP = new Set([3, 4]); // leaving these steps, the next picture is swept in along the ship instead of flown to

/* The opening story, one entry per part: the ship, its engine, the analytics, the twin, and what follows from it. */
const CLOSE = { pic: 'engine', phone: 0.7 }, ENGINE = [[0.7, 0.71], 1.6];
const STORY = [{}, { unit: [0.725, 0.69] }, { hot: [0.985, 0.075], mean: [0.13, 0.44], bars: [0.8125, 0.64] }, SPOTS, { brain: [0.67, 0.26], fixed: STERN }, { core: [0.67, 0.24] }];
const UNIT7 = [0.725, 0.69];
const ORDERS = [[[0.67, 0.29], [0.76, 0.33], [0.84, 0.44], STERN], [[0.67, 0.29], [0.74, 0.3], BRIDGE], [[0.67, 0.29], [0.56, 0.4], [0.46, 0.52]]]; // from the brain out to the ship
/* The fleet at the end: middle of each ship and its length, in fractions of the space beside the words. The first is the ship we know. */
const FLEET = [[0.5, 0.46, 0.5], [0.17, 0.16, 0.24], [0.52, 0.07, 0.2], [0.85, 0.17, 0.26], [0.14, 0.74, 0.29], [0.84, 0.76, 0.32], [0.5, 0.92, 0.25]];

const ANCHORS = [
  {},
  { gateway: [0.634, 0.615], engine: [0.681, 0.7], generators: [0.563, 0.69], pumps: [0.794, 0.81] },
  { unit7: [0.42, 0.55] },
  { unit7: STERN, twin: [0.47, 0.45] },
  { server: BRIDGE, link: [0.69, 0.15] },
  { connect: STERN, crew: BRIDGE, llm: [0.66, 0.2], shipsim: BOW },
];
/* Signals run along these lines to the gateway. */
const WIRES = [
  [[0.563, 0.7], [0.59, 0.7], [0.594, 0.655], BOX], [[0.66, 0.7], [0.65, 0.665], BOX], [[0.7, 0.71], [0.69, 0.67], BOX],
  [[0.813, 0.8], [0.813, 0.72], [0.79, 0.69], BOX], [[0.777, 0.8], [0.777, 0.7], [0.74, 0.672], BOX], [[0.56, 0.59], [0.565, 0.62], BOX],
];
const NODES = [[950, 156], [1030, 161], [889, 167], [946, 181], [1068, 186], [820, 200], [873, 224], [934, 218], [979, 215], [1125, 222], [777, 228], [820, 236], [917, 248], [776, 260], [852, 265], [725, 285], [958, 310], [1082, 340], [897, 405], [935, 393], [984, 384], [688, 356]]
  .map(([x, y]) => [(x - 340) / 888, (y - 77) / 499]);
const LINKS = NODES.flatMap((a, i) => NODES.map((b, j) => [Math.hypot((a[0] - b[0]) * 1.78, a[1] - b[1]), j]).sort((p, q) => p[0] - q[0]).slice(1, 3).map(([, j]) => [a, NODES[j]]));

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ramp = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CYAN = '120,240,255', GOLD = '255,206,60', HOT = '255,70,40';

export async function createScene(canvas, dotCanvas, twinCanvas, { onFrame, reduced, names, line, port }) { // names: the pictures this page uses, in order. line: the canvas for the signal. port: where the button it starts from is
  const ctx = canvas.getContext('2d'), layer = document.createElement('canvas'), lctx = layer.getContext('2d');
  const pics = {}, small = matchMedia('(max-width: 900px)').matches; // must match the preload lines in the pages
  const load = async (n) => { const i = new Image(); i.src = `img/${n}${small ? '-small' : ''}.webp`; await i.decode(); pics[n] = i; melt?.add(n, i); wake(); };
  let W = 0, H = 0, R = 1, step = 0, target = 0, live = true, raf = 0, last = 0, clock = 0, heat = 0, fault = false, pick = new Set();
  const dots = dotCanvas ? createDots(dotCanvas, small ? 11000 : 26000) : { draw() {}, size() {}, build() {} };
  const twin = twinCanvas && createTwin(twinCanvas, small);
  const melt = createMelt(), lineCtx = line?.getContext('2d');
  let story = 0, storyTo = 0;
  let mx = 0, my = 0, px = 0, py = 0;
  const lit = { connect: 0, crew: 0, llm: 0, sim: 0 };

  /* Where the picture sits on screen for a camera: a point to look at and how close. On a phone it fills the top, above the words. */
  function place(scene, [look, zoom]) {
    const near = clamp((zoom - 1) / 0.8), tall = W / H < 0.9;
    // On squarer screens the whole-ship views shrink to fit the ship in, and the sea carries on below.
    const area = tall ? H * 0.62 : scene.whole ? mix(Math.min(H, W * 0.66), H, clamp(near * 2.5)) : H;
    const k = Math.max(tall ? 0 : W / 16, area / 9) * 1.035 * zoom, w = 16 * k, h = 9 * k;
    const sx = tall ? 0.5 : 0.66, rest = tall ? W / 2 - scene.phone * w : (W - w) * 0.5 + (scene.shift || 0) * W;
    let x = mix(rest, sx * W - look[0] * w, near), y = mix((area - h) * 0.45, area * 0.5 - look[1] * h, near);
    x = clamp(x, W - w, (scene.shift || 0) * W) + px * 9; y = clamp(y, area - h, 0) + py * 6;
    return { x: Math.max(W - w, x), y: clamp(y, area - h, 0), w, h, area };
  }
  const at = (b, p) => [b.x + p[0] * b.w, b.y + p[1] * b.h];

  function picture(g, name, b, alpha = 1, blend = 'source-over') {
    const im = pics[name]; if (!im || alpha <= 0) return;
    g.globalAlpha = alpha; g.globalCompositeOperation = blend;
    g.drawImage(im, b.x, b.y, b.w, b.h);
    if (b.x > 0) { g.save(); g.translate(b.x + 1, 0); g.scale(-1, 1); g.drawImage(im, 0, b.y, b.w, b.h); g.restore(); } // carry sky and sea on to the left edge
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function glow(g, [x, y], r, rgb, a) {
    if (a <= 0) return;
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, `rgba(255,255,255,${a})`); f.addColorStop(0.22, `rgba(${rgb},${a * 0.85})`); f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  function ring(g, p, r, rgb, a) {
    for (let i = 0; i < 2; i++) {
      const t = (clock * 0.45 + i / 2) % 1; g.strokeStyle = `rgba(${rgb},${a * (1 - t)})`; g.lineWidth = 2.5; g.beginPath(); g.arc(p[0], p[1], r * (0.25 + t), 0, 7); g.stroke();
    }
  }
  function along(path, t) {
    const len = path.slice(1).map((p, i) => Math.hypot((p[0] - path[i][0]) * 1.78, p[1] - path[i][1])); let d = t * len.reduce((a, b) => a + b, 0);
    for (let i = 0; i < len.length; i++) { if (d <= len[i]) return [mix(path[i][0], path[i + 1][0], d / len[i]), mix(path[i][1], path[i + 1][1], d / len[i])]; d -= len[i]; }
    return path[path.length - 1];
  }

  /* The light on top of each picture: signals, thought, faults and chosen products. */
  function lights(g, i, b, a) {
    const u = b.w / 100;
    if (i === 1) {
      WIRES.forEach((w, n) => { for (let k = 0; k < 3; k++) { const t = (clock * 0.42 + n * 0.17 + k / 3) % 1; glow(g, at(b, along(w, t)), u * 0.75, CYAN, a * Math.sin(t * Math.PI)); } });
      glow(g, at(b, BOX), u * (3.2 + Math.sin(clock * 3) * 0.5), GOLD, a * 0.75);
    }
    if (i === 2) {
      const p = at(b, [0.42, 0.55]); glow(g, p, u * 1.6, HOT, a * (0.6 + 0.3 * Math.sin(clock * 4))); ring(g, p, u * 3, HOT, a);
      for (let k = 0; k < 9; k++) { const t = (clock * 0.3 + k / 9) % 1; glow(g, at(b, [mix(0.54, 0.4 + k * 0.022, t), mix(0.577, 0.44, t)]), u * 0.45, CYAN, a * Math.sin(t * Math.PI) * 0.8); }
    }
    if (i === 4 || (i === 5 && lit.llm > 0)) {
      const m = a * (i === 5 ? lit.llm : 1);
      NODES.forEach((n, k) => glow(g, at(b, n), u * (0.8 + 0.5 * Math.sin(clock * 2.2 + k * 1.7)), k % 3 ? CYAN : GOLD, m * (0.55 + 0.35 * Math.sin(clock * 2.2 + k * 1.7))));
      LINKS.forEach(([p, q], k) => { const t = (clock * 0.55 + k * 0.137) % 1; glow(g, at(b, [mix(p[0], q[0], t), mix(p[1], q[1], t)]), u * 0.55, k % 4 ? CYAN : GOLD, m * Math.sin(t * Math.PI)); });
    }
    if (i === 3) {
      const t = (clock * 0.16) % 1, x = mix(0.38, 0.92, t); scan(g, b, x, a * Math.sin(t * Math.PI) * 0.8);
      const p = at(b, STERN); glow(g, p, u * 4.5, HOT, a * heat * (0.75 + 0.2 * Math.sin(clock * 5))); ring(g, p, u * 6, HOT, a * heat);
    }
    if (i === 5) for (const [k, p] of [['connect', STERN], ['crew', BRIDGE], ['sim', BOW]]) { glow(g, at(b, p), u * 2, k === 'sim' ? CYAN : GOLD, a * lit[k]); ring(g, at(b, p), u * 3.6, k === 'sim' ? CYAN : GOLD, a * lit[k]); }
  }
  function scan(g, b, x, a) { // a slanted sheet of light crossing the ship
    if (a <= 0) return;
    const [cx, cy] = at(b, [x, 0.55]), r = b.h * 0.5, f = g.createRadialGradient(0, 0, 0, 0, 0, r);
    f.addColorStop(0, `rgba(225,252,255,${0.85 * a})`); f.addColorStop(0.35, `rgba(${CYAN},${0.45 * a})`); f.addColorStop(1, `rgba(${CYAN},0)`);
    g.save(); g.translate(cx, cy); g.scale(0.075, 1); g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
  }
  function scene(g, i, cam, a) {
    const s = SCENES[i], b = place(s, cam);
    picture(g, s.pic, b, a);
    if (i === 5) { picture(g, 'mind', b, a * lit.llm, 'lighten'); picture(g, 'twin', b, a * lit.sim, 'lighten'); }
    lights(g, i, b, a);
    return b;
  }

  /* The opening story. q runs from 0 to 5, resting on each whole number. */
  function chartBox() {
    const tall = W / H < 0.9; return tall ? { x: W * 0.08, y: 96, w: W * 0.84, h: H * 0.33 } : { x: W * 0.47, y: H * 0.2, w: W * 0.45, h: H * 0.56 };
  }
  function chart(b, a) { // crisp lines under the dots, so the chart also reads without them
    if (a <= 0) return;
    ctx.globalAlpha = a; ctx.lineJoin = 'round';
    UNITS.forEach((_, n) => { const q = bar(n); ctx.fillStyle = n === 6 ? 'rgba(242,69,41,.26)' : 'rgba(13,110,184,.18)'; ctx.fillRect(b.x + q.x * b.w, b.y + q.top * b.h, q.w * b.w, (1 - q.top) * b.h); });
    ctx.strokeStyle = 'rgba(15,41,89,.75)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(b.x, b.y + MEAN * b.h); ctx.lineTo(b.x + b.w, b.y + MEAN * b.h); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#f24529'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let n = 0; n <= 120; n++) ctx.lineTo(b.x + (n / 120) * b.w, b.y + trend(n / 120) * b.h); ctx.stroke();
    const px = b.w < 420 ? 12 : 14; ctx.fillStyle = '#1d3358'; ctx.font = `600 ${px}px Inter, sans-serif`; ctx.textAlign = 'left';
    ctx.fillText('Unit 7 exhaust, last 19 days', b.x, b.y - 8); ctx.fillText('Exhaust by unit, °C (bars start at 350)', b.x, b.y + 0.535 * b.h);
    ctx.textAlign = 'center'; UNITS.forEach((_, n) => { const q = bar(n), x = b.x + (q.x + q.w / 2) * b.w; ctx.fillText(TEMPS[n], x, b.y + q.top * b.h - 5); ctx.fillText(n + 1, x, b.y + b.h + px + 5); });
    ctx.globalAlpha = 1; const p = [b.x + b.w, b.y + trend(1) * b.h]; glow(ctx, p, 9, HOT, a); ring(ctx, p, 26, HOT, a * 0.8);
  }
  function paper(a) { const f = ctx.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#f6fbfe'); f.addColorStop(1, '#d9eef7'); ctx.globalAlpha = a; ctx.fillStyle = f; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  /* The twin's own world: blue, with the skeleton drawn over it. turn and close move the camera from the photograph to the side of the ship, then to its engine room. */
  function digital(hull, cutA, cutB, turn, close, work, flows) {
    const from = Math.max(0, cutA), f = ctx.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#2f9be0'); f.addColorStop(0.5, '#1274c4'); f.addColorStop(1, '#0a4f9c');
    ctx.fillStyle = f; ctx.fillRect(from, 0, W - from, H);
    if (!twin) { picture(ctx, 'ship', hull); return; }
    const tall = W / H < 0.9, whole = W * (tall ? 0.94 : 0.53), cx = W * (tall ? 0.5 : 0.71), sway = reduced() ? 0 : Math.sin(clock * 0.32) * 0.07;
    const photo = { ...PHOTO, cx: hull.x + PHOTO.cu * hull.w, cy: hull.y + PHOTO.cv * hull.h, f: PHOTO.f * hull.h };
    const side = { az: 1.12, el: 0.24, dist: 360, tx: 112, ty: 10, cx, cy: H * (tall ? 0.31 : 0.5), f: whole * 360 / 215 };
    const near = { az: 1.36 + sway, el: 0.2, dist: 330, tx: tall ? 57 : 61, ty: 10, cx, cy: H * (tall ? 0.31 : 0.5), f: whole * 330 / (tall ? 126 : 127) }, pose = {};
    for (const k of ['az', 'el', 'dist', 'tx', 'ty', 'cx', 'cy']) pose[k] = mix(mix(photo[k], side[k], turn), near[k], close);
    pose.f = Math.exp(mix(mix(Math.log(photo.f), Math.log(side.f), turn), Math.log(near.f), close));
    twin.draw({ pose, show: [mix(1, 0.5, close), mix(0.9, 0.16, turn), mix(1, 0.75, close), work, work, ...flows, turn * 0.8], lift: turn, cutA, cutB, photo: hull, W, H, R, time: clock });
    if (cutA > -W * 0.1 && cutA < W) beam(cutA, 1);
    shown = true;
  }
  function beam(x, a) { // the scan itself: a tall sheet of light
    const w = W * 0.05, f = ctx.createLinearGradient(x - w, 0, x + w, 0); f.addColorStop(0, `rgba(${CYAN},0)`); f.addColorStop(0.42, `rgba(${CYAN},${0.5 * a})`); f.addColorStop(0.5, `rgba(255,255,255,${a})`); f.addColorStop(0.58, `rgba(${CYAN},${0.5 * a})`); f.addColorStop(1, `rgba(${CYAN},0)`);
    ctx.fillStyle = f; ctx.fillRect(x - w, 0, w * 2, H);
  }
  function ocean(g, low, a) { // where the picture stops short of the foot of the screen, the sea carries on
    if (low >= H || a <= 0) return;
    const f = g.createLinearGradient(0, low - H * 0.16, 0, low); f.addColorStop(0, 'rgba(63,163,189,0)'); f.addColorStop(1, '#3fa3bd'); g.globalAlpha = a; g.fillStyle = f; g.fillRect(0, low - H * 0.16, W, H); g.globalAlpha = 1;
  }
  let shown = false;
  /* One picture gives way to the next as the signal spreads from a point. Returns whether it could. */
  function become(a, b, from, p) {
    const show = (s) => s ? (picture(ctx, s.name, s.box), ocean(ctx, s.box.area, 1)) : paper(1);
    if (p <= 0) return show(a); if (p >= 1) return show(b);
    if (melt?.draw({ a, b, from, p, W, H, R: meltR(), time: clock })) return ctx.drawImage(melt.canvas, 0, 0, W, H);
    show(a); ctx.save(); ctx.globalAlpha = 1; if (p > 0.5) show(b); ctx.restore();
  }
  const meltR = () => small ? Math.min(R, 1.5) : R;
  /* The signal: one small dot, moving from a to b as u goes from 0 to 1, with a short fading tail. red: 1 when it carries the fault. */
  function signal(a, b, u, alpha = 1, red = 0) {
    if (!lineCtx || !a || !b || alpha <= 0.01) return;
    const g = lineCtx, rgb = [mix(11, 242, red), mix(111, 69, red), mix(200, 41, red)].map(Math.round).join(), lift = Math.min(90, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.16);
    const spot = (v) => { const e = ramp(v, 0, 1); return [mix(a[0], b[0], e), mix(a[1], b[1], e) - Math.sin(e * Math.PI) * lift]; };
    if (u > 0 && u < 1) for (let n = 18; n > 0; n--) { const [x, y] = spot(clamp(u - n * 0.009)); g.fillStyle = `rgba(${rgb},${0.3 * alpha * (1 - n / 19)})`; g.beginPath(); g.arc(x, y, 11 * (1 - n / 24), 0, 7); g.fill(); }
    const [x, y] = spot(clamp(u)), big = 1 + Math.sin(clamp(u) * Math.PI) * 0.9, t = reduced() ? 0.4 : (clock * 0.5) % 1;
    g.strokeStyle = `rgba(${rgb},${0.6 * alpha * (1 - t)})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, (9 + 17 * t) * big, 0, 7); g.stroke();
    g.fillStyle = `rgba(255,255,255,${alpha})`; g.beginPath(); g.arc(x, y, 9.5 * big, 0, 7); g.fill(); g.fillStyle = `rgba(${rgb},${alpha})`; g.beginPath(); g.arc(x, y, 6.5 * big, 0, 7); g.fill();
  }
  const mind = () => pics.mind ? 'mind' : 'ship';
  function think(b, a) { // the brain's orders travel out, and the engine settles
    if (a <= 0) return;
    const u = b.w / 100; lights(ctx, 4, b, a); glow(ctx, at(b, STERN), u * 2.2, GOLD, a); ring(ctx, at(b, STERN), u * 4.5, '255,255,255', a);
    ORDERS.forEach((path, n) => { for (let k = 0; k < 4; k++) { const s = (clock * 0.34 + n * 0.21 + k / 4) % 1; glow(ctx, at(b, along(path, s)), u * 0.8, n ? CYAN : GOLD, a * Math.sin(s * Math.PI)); } });
  }
  function fleetBoxes(from, t) {
    const tall = W / H < 0.9, X = tall ? 0 : W * 0.44, Y = tall ? 80 : H * 0.13, w = tall ? W : W * 0.55, h = tall ? H * 0.4 : H * 0.66;
    return FLEET.map(([x, y, s]) => { // the ship fills 0.565 of its picture's width, around (0.65, 0.54)
      const bw = Math.min(w * s, h * s * 1.5) / 0.565, bh = bw * 9 / 16, bx = X + x * w - 0.65 * bw, by = Y + y * h - 0.54 * bh;
      return { x: mix(from.x, bx, t), y: mix(from.y, by, t), w: mix(from.w, bw, t), h: mix(from.h, bh, t) };
    });
  }
  function share(boxes, a) { // what one ship learns, passed to the others
    if (a <= 0) return;
    const [hub, ...rest] = boxes.map((b) => at(b, [0.65, 0.54])), u = Math.max(5, W / 190);
    rest.forEach((p, n) => {
      const bend = [(hub[0] + p[0]) / 2 + (p[1] - hub[1]) * 0.12, (hub[1] + p[1]) / 2 - (p[0] - hub[0]) * 0.12];
      ctx.strokeStyle = `rgba(11,111,184,${0.45 * a})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...hub); ctx.quadraticCurveTo(...bend, ...p); ctx.stroke();
      for (let k = 0; k < 3; k++) { const s = (clock * 0.3 + n * 0.17 + k / 3) % 1, o = 1 - s; glow(ctx, [o * o * hub[0] + 2 * o * s * bend[0] + s * s * p[0], o * o * hub[1] + 2 * o * s * bend[1] + s * s * p[1]], u, k ? '0,150,210' : '255,176,0', a * Math.sin(s * Math.PI)); }
    });
    ring(ctx, hub, boxes[0].w * 0.3, '11,111,184', a * 0.6);
  }
  function tell(q, still) {
    const i = Math.min(4, Math.floor(q)), t = q - i, near = (n) => clamp(1 - Math.abs(q - n) * 4), engine = place(CLOSE, ENGINE), sheet = chartBox();
    let b, sea = 1, cloud = { alpha: 0, m: 0 }, hull = place(SCENES[3], still);
    if (i === 0) { // the camera runs back along the signal to where it begins
      const go = ramp(t, 0, 0.8), p = clamp((t - 0.2) / 0.62), c = place(CLOSE, [ENGINE[0], ENGINE[1] + 0.5 * (1 - ramp(t, 0.25, 1))]);
      b = t < 0.002 ? place(SCENES[0], still) : place(SCENES[0], [STERN, mix(1, 3, go * go)]);
      const from = at(b, STERN);
      become({ name: 'ship', box: b }, pics.engine && { name: 'engine', box: c }, from, pics.engine ? p : 0); sea = 0;
      if (p >= 1) lights(ctx, 1, c, near(1));
      cloud = { alpha: ramp(t, 0.24, 0.34) * (1 - ramp(t, 0.72, 0.86)), share: 0.3, m: 2 + clamp((t - 0.24) / 0.56), engine: c, ship: b };
      if (t < 0.3) signal(port?.(), from, t / 0.24); else signal(from, at(c, UNIT7), (t - 0.3) / 0.45);
      if (t > 0.5) b = c;
    } else if (i === 1) { // the picture lets go of its readings, and the signal straightens into a chart
      const p = clamp((t - 0.08) / 0.6); become({ name: 'engine', box: engine }, null, at(engine, ENGINE[0]), p); if (p <= 0) lights(ctx, 1, engine, near(1));
      cloud = { alpha: ramp(t, 0.02, 0.12), m: clamp((t - 0.14) / 0.7) }; chart(sheet, ramp(t, 0.84, 1)); sea = 0; b = t < 0.5 ? engine : sheet;
      signal(at(engine, UNIT7), [sheet.x + sheet.w, sheet.y + trend(1) * sheet.h], (t - 0.12) / 0.7, 1 - ramp(t, 0.9, 1), ramp(t, 0.35, 0.8));
    } else if (i === 2) { // the readings gather into the ship, then the signal stands up and scans it into its twin
      const s = clamp((t - 0.31) / 0.33), cut = mix(W * 1.03, -W * 0.32, s), p = at(hull, STERN), w = ramp(t, 0.2, 0.26) * (1 - ramp(t, 0.31, 0.36));
      become(null, { name: 'ship', box: hull }, at(hull, [0.65, 0.55]), clamp((t - 0.12) / 0.15)); chart(sheet, 1 - ramp(t, 0, 0.06));
      cloud = { alpha: 1 - ramp(t, 0.2, 0.27), m: 1 + clamp((t - 0.01) / 0.19) };
      glow(ctx, p, hull.w * 0.02, HOT, w); ring(ctx, p, hull.w * 0.05, HOT, w);
      const work = ramp(t, 0.6, 0.72); if (s > 0) digital(hull, cut, 1e5, ramp(t, 0.62, 0.79), ramp(t, 0.79, 0.93), work, [0.84, 0.88, 0.92, 0.95].map((v) => ramp(t, v, v + 0.05)));
      signal([sheet.x + sheet.w, sheet.y + trend(1) * sheet.h], p, (t - 0.03) / 0.17, ramp(t, 0, 0.04) * (1 - ramp(t, 0.31, 0.36)), 1);
      sea = 0; b = t < 0.1 ? sheet : hull;
    } else if (i === 3) { // the camera returns, and the ship comes back with a mind of its own
      const back = 1 - ramp(t, 0.02, 0.45), cut = mix(W * 1.05, -W * 0.05, ramp(t, 0.42, 0.9)), brain = at(hull, [0.67, 0.29]); b = hull;
      digital(hull, -1e5, cut, back, back, mix(0.5, 1, back), [1, 1, 1, 1].map((v) => v * ramp(back, 0, 0.6)));
      if (t > 0.42) { reveal((g) => { picture(g, mind(), b); ocean(g, b.area, 1); }, cut, W * 0.02); beam(cut, Math.sin(clamp((t - 0.42) / 0.48) * Math.PI)); }
      signal(brain, at(hull, STERN), (t - 0.78) / 0.2, ramp(t, 0.74, 0.8));
      sea = 0; think(b, near(4));
    } else { // one ship becomes many
      const far = ramp(t, 0.3, 0.92), boxes = fleetBoxes(hull, far); become({ name: mind(), box: hull }, null, at(hull, [0.67, 0.29]), clamp((t - 0.06) / 0.5)); think(hull, near(4));
      share(boxes, ramp(t, 0.8, 1)); cloud = { alpha: ramp(t, 0.02, 0.14), m: 2, fleet: boxes }; sea = 0; b = t < 0.5 ? hull : boxes[0];
      signal(at(hull, STERN), at(boxes[0], [0.65, 0.54]), (t - 0.08) / 0.75);
    }
    dots.draw({ engine, chart: sheet, ship: hull, ...cloud, W, H, R, time: clock });
    return { ...b, area: b.area ?? engine.area, sea };
  }
  function reveal(paint, cx, soft) { // draws on the spare layer, then shows only what lies right of cx
    lctx.setTransform(R, 0, 0, R, 0, 0); lctx.clearRect(0, 0, W, H); paint(lctx);
    const f = lctx.createLinearGradient(cx - soft, 0, cx + soft, 0); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000');
    lctx.globalCompositeOperation = 'destination-in'; lctx.fillStyle = f; lctx.fillRect(0, 0, W, H); lctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer, 0, 0); ctx.setTransform(R, 0, 0, R, 0, 0);
  }

  let box = null;
  function draw() {
    const i = Math.min(4, Math.floor(step)), t = step - i, still = [[0.6, 0.5], 1 + 0.012 * Math.sin(clock * 0.35)];
    ctx.setTransform(R, 0, 0, R, 0, 0); ctx.fillStyle = '#3fa3bd'; ctx.fillRect(0, 0, W, H);
    if (lineCtx) { lineCtx.setTransform(R, 0, 0, R, 0, 0); lineCtx.clearRect(0, 0, W, H); }
    shown = false; const telling = step < 0.002; if (!telling) dots.draw({ alpha: 0 });
    if (telling) box = tell(story, still);
    else if (t < 0.002) box = scene(ctx, i, still, 1);
    else if (t > 0.998) box = scene(ctx, i + 1, still, 1);
    else { // the products change the same way the story does: the signal spreads from what matters in one picture and leaves the next behind it
      const sweep = SWEEP.has(i), A = SCENES[i], B = SCENES[i + 1], heart = sweep ? (i === 3 ? BRIDGE : [0.67, 0.29]) : A.to[0];
      const a = place(A, sweep ? still : [A.to[0], mix(1, A.to[1], ramp(t, 0, 0.8))]), c = place(B, sweep ? still : [B.from[0], mix(1, B.from[1], 1 - ramp(t, 0.2, 1))]);
      if (pics[B.pic]) { become({ name: A.pic, box: a }, { name: B.pic, box: c }, at(a, heart), clamp((t - 0.06) / 0.86)); box = { ...(t < 0.5 ? a : c), sea: 0 }; }
      else box = scene(ctx, i, still, 1);
    }
    ocean(ctx, box.area, box.sea ?? 1);
    if (!shown) twin?.clear();
    onFrame(step, (name) => { const p = (telling ? STORY[Math.round(story)] : ANCHORS[Math.round(step)])[name]; return !p ? [-1, -1] : p.length === 3 ? twin?.at(p) ?? [-1, -1] : at(box, p); }, telling ? story : -1);
  }

  function loop(now) {
    raf = 0; const dt = clamp((now - last) / 1000 || 0, 0, 0.05); last = now;
    const calm = reduced(), k = calm ? 1 : 1 - Math.exp(-dt * 8);
    if (!calm) clock += dt;
    step = calm ? Math.round(target) : Math.abs(target - step) < 0.0005 ? target : mix(step, target, k);
    story = calm ? Math.round(storyTo) : Math.abs(storyTo - story) < 0.0005 ? storyTo : mix(story, storyTo, k);
    heat = mix(heat, fault ? 1 : 0, calm ? 1 : k * 0.6); px = mix(px, calm ? 0 : mx, k * 0.5); py = mix(py, calm ? 0 : my, k * 0.5);
    for (const n in lit) lit[n] = mix(lit[n], pick.has(n) ? 1 : 0, calm ? 1 : k * 0.6);
    draw();
    if (live && !calm) raf = requestAnimationFrame(loop);
  }
  function wake() { if (!raf && live) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function size() {
    R = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight;
    for (const c of [canvas, layer]) { c.width = W * R; c.height = H * R; }
    dots.size(W, H, R); twin?.size(W, H, R); melt?.size(W, H, meltR()); if (line) { line.width = W * R; line.height = H * R; }
    wake();
  }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = 1 - 2 * e.clientX / innerWidth; my = 1 - 2 * e.clientY / innerHeight; } }, { passive: true });
  await load('ship');
  new ResizeObserver(size).observe(canvas); size();
  names.slice(1).reduce((p, n) => p.then(() => load(n)).then(() => { if (n === 'engine' && dotCanvas) { dots.build(pics.engine, pics.ship); twin?.wrap(pics.ship, inside); wake(); } }).catch(() => {}), Promise.resolve());

  return {
    setStep(s) { target = s; wake(); }, setStory(q) { storyTo = q; wake(); }, setFault(on) { fault = on; wake(); }, setPackage(on) { pick = on; wake(); },
    setLive(on) { if (on !== live) { live = on; wake(); } }, refresh: wake,
  };
}
