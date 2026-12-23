/* The ship behind the words: five pictures of one ship, a camera that flies between them, and live light on top.
   Points are fractions of the picture, [across, down]. */
import { createDots, inside } from './dots.js?v=3';
import { createTwin, PHOTO, SPOTS } from './twin.js?v=3';
import { createMelt } from './melt.js';
import { AREA, findings, learning, mind as fleetMind } from './figures.js?v=3';

const BRIDGE = [0.808, 0.357], STERN = [0.856, 0.567], BOW = [0.45, 0.627], BOX = [0.634, 0.641], HOLO = [0.49, 0.417];

/* How each picture sits. shift: moves it right, clear of the words. phone: which part a phone shows. */
const SAIL = { shift: 0.03, whole: true, phone: 0.66 }, CLOSE = { phone: 0.7 }, DECK = { shift: 0.09, phone: 0.6 };
const HORIZON = { ship: 0.35, engine: 0.35, crew: 0.425 };
/* The engineer's tablet, measured on the picture. TABLET: how the view lies on it (top left, top right, bottom left), a little larger than the glass.
   GLASS: the corners of the glass itself. HAND: the outline of the hand that holds it, which stays in front. */
const TABLET = [[0.4945, 0.5474], [0.5562, 0.5227], [0.5270, 0.6463]];
const GLASS = [[0.4990, 0.5476], [0.5539, 0.5294], [0.5867, 0.6167], [0.5268, 0.6443]];
const HAND = [[0.5037, 0.5939], [0.5057, 0.5864], [0.5093, 0.5824], [0.5126, 0.5857], [0.5156, 0.5915], [0.5208, 0.5992], [0.5286, 0.6074], [0.5331, 0.6157], [0.5378, 0.6263], [0.5394, 0.6362], [0.5405, 0.6468], [0.5357, 0.6680], [0.5060, 0.6680], [0.4985, 0.6283]];

/* The opening story: signals from the whole ship, the twin, the analytics, three levels of automation, and the fleet. */
/* Points the story's labels follow. Three numbers are a place on the twin, two a place in the picture. */
const STORY = { ...SPOTS, holo: [0.49, 0.29], engineer: [0.74, 0.62], gate: BOX, machine: [0.7, 0.68], mind: [0.67, 0.24], stern: STERN };
/* With reduced motion the picture changes only when the words do: from this point in the story, rest here. */
const RESTS = [[0, 0], [0.45, 1], [1.1, 2], [2.4, 3], [3.1, 3.3], [3.46, 3.6], [3.78, 4], [4.5, 5]];
/* Where the ship speaks: place, area, how far into the first change it wakes, and the readings it sends. */
const VOICES = [
  [STERN, 'drive', 0.5, ['100 rpm', '75 % load']], [[0.905, 0.533], 'drive', 0.54, ['14.2 kn']], [[0.785, 0.625], 'power', 0.58, ['450 V', '700 kW']], [[0.735, 0.575], 'power', 0.62, ['60.0 Hz']],
  [[0.66, 0.7], 'water', 0.66, ['78 °C']], [[0.6, 0.655], 'water', 0.7, ['2.9 bar']], [[0.764, 0.335], 'nav', 0.74, ['Wind 18 kn', '1.29° N']], [[0.812, 0.275], 'nav', 0.77, ['Course 312°']],
  [[0.68, 0.43], 'load', 0.82, ['−18 °C']], [[0.52, 0.49], 'load', 0.85, ['4,180 boxes']], [[0.455, 0.66], 'load', 0.88, ['Draught 12.4 m']],
];
const ORDERS = [[[0.67, 0.29], [0.76, 0.33], [0.84, 0.44], STERN], [[0.67, 0.29], [0.74, 0.3], BRIDGE], [[0.67, 0.29], [0.56, 0.4], [0.46, 0.52]]]; // from the brain out to the ship
/* The fleet at the end: middle of each ship and its length, in fractions of the space beside the words. The first is the ship we know. */
const FLEET = [[0.5, 0.46, 0.5], [0.17, 0.16, 0.24], [0.52, 0.07, 0.2], [0.85, 0.17, 0.26], [0.14, 0.74, 0.29], [0.84, 0.76, 0.32], [0.5, 0.92, 0.25]];

/* The products, one entry per step: the ship, Pulse, Twin, Brain, Watch and the package. */
const ANCHORS = [
  {},
  { gateway: [0.634, 0.615], engine: [0.681, 0.7], generators: [0.563, 0.69], pumps: [0.794, 0.81] },
  { gateway: SPOTS.gateway, unit7: SPOTS.unit7, twin: [160, 34, 0] },
  { server: BRIDGE, link: [0.69, 0.15] },
  { unit7: [0.42, 0.55] },
  { connect: STERN, crew: BRIDGE, llm: [0.66, 0.2], shipsim: BOW },
];
const SUITE = [['connect', STERN], ['sim', BOW], ['llm', [0.66, 0.24]], ['crew', BRIDGE]]; // the order they build on each other
const PARTS = [['engine', 'drive'], ['generators', 'power'], ['pumps', 'water'], ['bridge', 'nav'], ['cargo', 'load'], ['fuel', 'water'], ['propeller', 'drive'], ['ballast', 'load'], ['board', 'power'], ['thruster', 'power']];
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
  const dots = dotCanvas ? createDots(dotCanvas, small ? 4000 : 8500) : { draw() {}, size() {}, build() {} };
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
    if (b.x + b.w < W) g.drawImage(im, im.width - 6, 0, 6, im.height, b.x + b.w - 1, b.y, W - b.x - b.w + 1, b.h); // while the camera moves, open water to the right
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
    if (i === 'engine') {
      WIRES.forEach((w, n) => { for (let k = 0; k < 3; k++) { const t = (clock * 0.42 + n * 0.17 + k / 3) % 1; glow(g, at(b, along(w, t)), u * 0.75, CYAN, a * Math.sin(t * Math.PI)); } });
      glow(g, at(b, BOX), u * (3.2 + Math.sin(clock * 3) * 0.5), GOLD, a * 0.75);
    }
    if (i === 'crew') {
      const p = at(b, [0.42, 0.55]); glow(g, p, u * 1.6, HOT, a * (0.6 + 0.3 * Math.sin(clock * 4))); ring(g, p, u * 3, HOT, a);
      for (let k = 0; k < 9; k++) { const t = (clock * 0.3 + k / 9) % 1; glow(g, at(b, [mix(0.54, 0.4 + k * 0.022, t), mix(0.577, 0.44, t)]), u * 0.45, CYAN, a * Math.sin(t * Math.PI) * 0.8); }
    }
    if (i === 'mind' || (i === 'all' && lit.llm > 0)) {
      const m = a * (i === 'all' ? lit.llm : 1);
      NODES.forEach((n, k) => glow(g, at(b, n), u * (0.8 + 0.5 * Math.sin(clock * 2.2 + k * 1.7)), k % 3 ? CYAN : GOLD, m * (0.55 + 0.35 * Math.sin(clock * 2.2 + k * 1.7))));
      LINKS.forEach(([p, q], k) => { const t = (clock * 0.55 + k * 0.137) % 1; glow(g, at(b, [mix(p[0], q[0], t), mix(p[1], q[1], t)]), u * 0.55, k % 4 ? CYAN : GOLD, m * Math.sin(t * Math.PI)); });
    }
    if (i === 'all') for (const [k, p] of [['connect', STERN], ['crew', BRIDGE], ['sim', BOW]]) { glow(g, at(b, p), u * 2, k === 'sim' ? CYAN : GOLD, a * lit[k]); ring(g, at(b, p), u * 3.6, k === 'sim' ? CYAN : GOLD, a * lit[k]); }
  }

  /* The twin's own world: blue, with the skeleton drawn over it. turn and close move the camera from the photograph to the side of the ship, then to its engine room; away sets the ship below the findings. */
  function digital(hull, cutA, cutB, turn, close, work, flows, away = 0, { full = false, hot = 1, fade = 1 } = {}) { // full: blue from edge to edge, with no scan. hot: whether unit 7 is. fade: the lines alone
    const from = full ? 0 : Math.max(0, cutA), f = ctx.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#2f9be0'); f.addColorStop(0.5, '#1274c4'); f.addColorStop(1, '#0a4f9c');
    ctx.fillStyle = f; ctx.fillRect(from, 0, W - from, H);
    if (!twin) { picture(ctx, 'ship', hull); return; }
    const tall = W / H < 0.9, whole = W * (tall ? 0.94 : 0.53), cx = W * (tall ? 0.5 : 0.71), sway = reduced() ? 0 : Math.sin(clock * 0.32) * 0.07;
    const photo = { ...PHOTO, cx: hull.x + PHOTO.cu * hull.w, cy: hull.y + PHOTO.cv * hull.h, f: PHOTO.f * hull.h };
    const side = { az: 1.12, el: 0.24, dist: 360, tx: 112, ty: 10, cx, cy: H * (tall ? 0.31 : 0.5), f: whole * 360 / 215 };
    const near = { az: 1.36 + sway, el: 0.2, dist: 330, tx: tall ? 57 : 61, ty: 10, cx, cy: H * (tall ? 0.31 : 0.5), f: whole * 330 / (tall ? 126 : 127) }, pose = {};
    for (const k of ['az', 'el', 'dist', 'tx', 'ty', 'cx', 'cy']) pose[k] = mix(mix(photo[k], side[k], turn), near[k], close);
    pose.f = Math.exp(mix(mix(Math.log(photo.f), Math.log(side.f), turn), Math.log(near.f), close));
    pose.cy = mix(pose.cy, H * (tall ? 0.52 : 0.745), away); pose.el = mix(pose.el, 0.16, away);
    twin.draw({ pose, show: [mix(1, 0.5, close), mix(0.9, mix(0.4, 0.16, close), turn), mix(1, 0.75, close), work, work, ...flows, turn * mix(0.8, 0.3, away), hot * mix(1, 0.75, close), (1 - hot) * mix(1, 0.75, close)].map((v) => v * fade), lift: turn * mix(0.5, 0.2, away), cutA, cutB, photo: hull, W, H, R, time: clock });
    if (!full && cutA > -W * 0.1 && cutA < W) beam(cutA, 1);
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
    const show = (s) => { if (s) { picture(ctx, s.name, s.box); ocean(ctx, s.box.area, 1); } else { const f = ctx.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#f6fbfe'); f.addColorStop(1, '#d9eef7'); ctx.fillStyle = f; ctx.fillRect(0, 0, W, H); } };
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
    const u = b.w / 100; lights(ctx, 'mind', b, a); glow(ctx, at(b, STERN), u * 2.2, GOLD, a); ring(ctx, at(b, STERN), u * 4.5, '255,255,255', a);
    ORDERS.forEach((path, n) => { for (let k = 0; k < 4; k++) { const s = (clock * 0.34 + n * 0.21 + k / 4) % 1; glow(ctx, at(b, along(path, s)), u * 0.8, n ? CYAN : GOLD, a * Math.sin(s * Math.PI)); } });
  }
  function fleetBoxes(from, t) {
    const tall = W / H < 0.9, X = tall ? 0 : W * 0.44, Y = tall ? 80 : H * 0.13, w = tall ? W : W * 0.55, h = tall ? H * 0.285 : H * 0.66;
    return FLEET.map(([x, y, s]) => { // the ship fills 0.565 of its picture's width, around (0.65, 0.54)
      const bw = Math.min(w * s, h * s * 1.5) / 0.565, bh = bw * 9 / 16, bx = X + x * w - 0.65 * bw, by = Y + y * h - 0.54 * bh;
      return { x: mix(from.x, bx, t), y: mix(from.y, by, t), w: mix(from.w, bw, t), h: mix(from.h, bh, t) };
    });
  }
  /* One part of the ship, sending its readings. wake: 0 to 1 as it starts. */
  function voice([p, area, , says], n, box, wake) {
    if (!lineCtx || wake <= 0) return;
    const g = lineCtx, [x, y] = at(box, p), rgb = AREA[area], still_ = reduced();
    for (let k = 0; k < 2; k++) { const t = still_ ? 0.3 + k * 0.3 : (clock * 0.4 + n * 0.23 + k / 2) % 1; g.strokeStyle = `rgba(${rgb},${0.95 * wake * (1 - t)})`; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 7 + 24 * t, 0, 7); g.stroke(); }
    g.fillStyle = `rgba(15,99,176,${wake})`; g.beginPath(); g.arc(x, y, 9.5 * wake, 0, 7); g.fill(); g.fillStyle = `rgba(${rgb},${wake})`; g.beginPath(); g.arc(x, y, 6 * wake, 0, 7); g.fill();
    const turn = clock / 4.4 + n * 0.37, t = still_ ? 0.4 : turn % 1, a = wake * ramp(t, 0.02, 0.14) * (1 - ramp(t, 0.5, 0.68)); if (a < 0.02) return; // readings take turns, so the ship is never covered in them
    const text = says[Math.floor(turn) % says.length], small_ = W < 900; g.font = `500 ${small_ ? 12 : 14}px "JetBrains Mono", monospace`; const w = g.measureText(text).width + 16, h = small_ ? 21 : 25, left = Math.min(W - w - 8, Math.max(8, x - w / 2)), top = y - 22 - h - t * 26;
    g.globalAlpha = a; g.fillStyle = 'rgba(6,18,42,.88)'; g.beginPath(); g.roundRect(left, top, w, h, 6); g.fill(); g.fillStyle = `rgb(${rgb})`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, left + 8, top + h / 2 + 1); g.globalAlpha = 1;
  }
  function command(b, a) { // the answer goes straight to the machinery
    if (a <= 0) return;
    const u = b.w / 100; WIRES.forEach((w, n) => { const back = [...w].reverse(); for (let k = 0; k < 3; k++) { const t = (clock * 0.42 + n * 0.17 + k / 3) % 1; glow(ctx, at(b, along(back, t)), u * 0.75, GOLD, a * Math.sin(t * Math.PI)); } });
    glow(ctx, at(b, BOX), u * (3.2 + Math.sin(clock * 3) * 0.5), GOLD, a * 0.75); ring(ctx, at(b, [0.7, 0.7]), u * 5, '255,255,255', a);
  }
  const fig = () => W / H < 0.9 ? { x: 12, y: 78, w: W - 24, h: H * 0.225 } : { x: W * 0.45, y: H * 0.13, w: W * 0.52, h: H * 0.34 };
  function tell(q, still) {
    const i = Math.min(4, Math.floor(q)), t = q - i, hull = place(SAIL, still), sails = { name: 'ship', box: hull }, NONE = 1e5;
    let b = hull, cloud = { alpha: 0 };
    if (i === 0) { // the dot from the button reaches the ship, and one part after another starts to speak
      become(sails, null, [0, 0], 0); const heart = at(hull, STERN);
      signal(port?.(), heart, t / 0.42, 1 - ramp(t, 0.46, 0.54));
      VOICES.forEach((v, n) => { const start = v[2] - 0.1; if (n && t > start && t < v[2]) signal(at(hull, VOICES[n - 1][0]), at(hull, v[0]), (t - start) / 0.1, 0.9); voice(v, n, hull, ramp(t, v[2] - 0.02, v[2] + 0.05)); });
    } else if (i === 1) { // the signals stand up as light, and scan the ship into its twin
      const s = clamp((t - 0.06) / 0.33), edge = mix(W * 1.03, -W * 0.32, s); become(sails, null, [0, 0], 0);
      if (s > 0) { const out = ramp(t, 0.8, 0.95), close = ramp(t, 0.52, 0.64) * (1 - out); digital(hull, edge, NONE, ramp(t, 0.36, 0.52), close, ramp(t, 0.34, 0.46), [0.6, 0.66, 0.72, 0.8].map((v) => ramp(t, v, v + 0.05))); }
      VOICES.forEach((v, n) => voice(v, n, hull, s > 0 ? ramp(edge - at(hull, v[0])[0], 0, W * 0.04) : 1));
    } else if (i === 2) { // readings from every part rise out of the twin and are woven into findings
      const away = ramp(t, 0, 0.32); digital(hull, -NONE, NONE, 1, 0, 1, [1, 1, 1, 1].map((v) => mix(v, 0.55, away)), away);
      findings(ctx, fig(), (n) => twin?.at(SPOTS[n]) ?? at(hull, STERN), { weave: clamp((t - 0.2) / 0.5), show: clamp((t - 0.58) / 0.4), time: clock, narrow: W / H < 0.9, top: lineCtx ?? ctx });
    } else if (i === 3) { // three levels: people act, systems act, the ship acts
      const has = pics.crew && pics.engine, edge = has ? mix(W * 1.05, -W * 0.06, ramp(t, 0.02, 0.18)) : mix(W * 1.05, -W * 0.06, ramp(t, 0.6, 0.84));
      const deck = place(DECK, [[0.56, 0.5], mix(1, 1.12, ramp(t, 0.02, 0.44))]), room = place(CLOSE, [[0.7, 0.68], mix(1.75, 1.6, ramp(t, 0.4, 0.8))]), brain = { name: mind(), box: hull };
      if (edge > -W * 0.05) {
        digital(hull, -NONE, edge, 1, 0, 1, [0.55, 0.55, 0.55, 0.55], 1); findings(ctx, fig(), (n) => twin?.at(SPOTS[n]) ?? at(hull, STERN), { weave: 1, show: 1, time: clock, narrow: W / H < 0.9, top: lineCtx ?? ctx, edge });
        const [name, box] = has ? ['crew', deck] : [mind(), hull]; reveal((g) => { picture(g, name, box); ocean(g, box.area, 1); }, edge, W * 0.02); beam(edge, 1); b = box;
      } else if (!has) become(brain, null, [0, 0], 0);
      else if (t < 0.6) { const p = clamp((t - 0.38) / 0.13); become({ name: 'crew', box: deck }, { name: 'engine', box: room }, at(deck, [0.545, 0.585]), p); b = p < 0.5 ? deck : room; }
      else { const p = clamp((t - 0.67) / 0.16); become({ name: 'engine', box: room }, brain, at(room, BOX), p); b = p < 0.5 ? room : hull; }
      if (has) {
        const one = ramp(t, 0.18, 0.23) * (1 - ramp(t, 0.35, 0.39)); if (one > 0) { const hot = at(deck, [0.42, 0.55]), u = deck.w / 100; glow(ctx, hot, u * 1.6, HOT, one * (0.6 + 0.3 * Math.sin(clock * 4))); ring(ctx, hot, u * 3, HOT, one); signal(at(deck, [0.545, 0.585]), at(deck, [0.7, 0.42]), (t - 0.22) / 0.08, one); }
        command(room, ramp(t, 0.5, 0.55) * (1 - ramp(t, 0.65, 0.69)));
      }
      think(hull, ramp(t, 0.83, 0.92));
    } else { // one ship becomes a fleet with one mind
      const far = ramp(t, 0.24, 0.86), boxes = fleetBoxes(hull, far), tall = W / H < 0.9; become({ name: mind(), box: hull }, null, at(hull, [0.67, 0.29]), clamp((t - 0.04) / 0.46)); think(hull, 1 - ramp(t, 0, 0.12));
      fleetMind(ctx, tall ? { x: 0, y: 66, w: W, h: H * 0.35 } : { x: W * 0.43, y: H * 0.09, w: W * 0.56, h: H * 0.76 }, boxes.map((q_) => [...at(q_, [0.65, 0.56]), q_.w * 0.3]), ramp(t, 0.6, 0.95), clock);
      learning(ctx, boxes.map((q_) => [...at(q_, [0.65, 0.73]), q_.w * 0.3]), ramp(t, 0.82, 1), clock);
      cloud = { alpha: ramp(t, 0.02, 0.14), loose: Math.sin(clamp((t - 0.1) / 0.75) * Math.PI), boxes }; b = t < 0.5 ? hull : boxes[0];
    }
    dots.draw({ ...cloud, W, H, R, time: clock });
    return { ...b, area: b.area ?? H, sea: 0 };
  }
  function reveal(paint, cx, soft, side = 'right') { // draws on the spare layer, then shows only what lies right of cx, left of it, or above it
    lctx.setTransform(R, 0, 0, R, 0, 0); lctx.clearRect(0, 0, W, H); paint(lctx);
    const f = side === 'above' ? lctx.createLinearGradient(0, cx + soft, 0, cx - soft) : side === 'left' ? lctx.createLinearGradient(cx + soft, 0, cx - soft, 0) : lctx.createLinearGradient(cx - soft, 0, cx + soft, 0); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000');
    lctx.globalCompositeOperation = 'destination-in'; lctx.fillStyle = f; lctx.fillRect(0, 0, W, H); lctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer, 0, 0); ctx.setTransform(R, 0, 0, R, 0, 0);
  }

  /* ---- The products. Each hands something to the next: readings to Pulse, signals to Twin, what they mean to Brain, and all of it to Watch. ---- */
  const has = (n) => pics[n] ? n : 'ship';
  function mote(a, b, u, rgb, r = 5.5, bend = 0.14) { // one small light on its way from a to b
    if (!lineCtx || u <= 0 || u >= 1) return;
    const g = lineCtx, lift = Math.min(110, Math.hypot(b[0] - a[0], b[1] - a[1]) * bend), a_ = ramp(u, 0, 0.1) * (1 - ramp(u, 0.93, 1));
    const spot = (v) => { const e = ramp(v, 0, 1); return [mix(a[0], b[0], e), mix(a[1], b[1], e) - Math.sin(e * Math.PI) * lift]; };
    for (let n = 12; n > 0; n--) { const [x, y] = spot(clamp(u - n * 0.011)); g.fillStyle = `rgba(${rgb},${0.34 * a_ * (1 - n / 13)})`; g.beginPath(); g.arc(x, y, r * (1.1 - n / 16), 0, 7); g.fill(); }
    const [x, y] = spot(u); g.fillStyle = `rgba(15,99,176,${a_})`; g.beginPath(); g.arc(x, y, r + 2.5, 0, 7); g.fill(); g.fillStyle = `rgba(${rgb},${a_})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  /* The camera travels along one sea from picture a to picture b, keeping the horizon level. way: 1 to the right, -1 to the left. Returns where both are. */
  function pan(a, nameA, b, nameB, way, k) {
    const line_ = mix(a.y + HORIZON[nameA] * a.h, b.y + HORIZON[nameB] * b.h, k), area = mix(a.area, b.area, k);
    const level = (q, n) => { const z = HORIZON[n], up = Math.max(1, line_ / (z * q.h), (area - line_) / ((1 - z) * q.h)), w = q.w * up; return { x: q.x - (w - q.w) / 2, y: line_ - z * q.h * up, w, h: q.h * up, area }; };
    const A = level(a, nameA), B = level(b, nameB), soft = W * 0.07, way_ = way > 0, left = Math.min(B.x, 0), right = B.x + B.w, join = way_ ? mix(W, left, k) : mix(0, right, k); // join: the leading edge of the new picture
    if (way_) { A.x = mix(A.x + A.w, left + soft * 2, k) - A.w; B.x += join - left; } else { A.x = mix(A.x, right - soft * 2, k); B.x += join - right; }
    picture(ctx, has(nameA), A); if (k > 0) reveal((g) => picture(g, has(nameB), B), k >= 1 ? (way_ ? -W : W * 2) : join + soft * way, soft, way_ ? 'right' : 'left');
    ocean(ctx, area, 1); return [A, B];
  }
  function screen(name, b, m, edge, low) { // a whole view, words aside, drawn small: m says where its corners go
    ctx.save(); ctx.transform(...m); ctx.beginPath(); ctx.roundRect(0, 0, W, low, edge); ctx.clip(); picture(ctx, has(name), b); ocean(ctx, b.area, 1); ctx.restore();
  }
  /* The view on the tablet. It fills the window at first; as the camera pulls back it settles inside the glass, corners rounded, behind the hand. */
  function onGlass(deck, zoom, m, view, p, alpha) {
    if (alpha <= 0) return;
    const out = ([x, y]) => { const q = zoom.transformPoint(new DOMPoint(...at(deck, [x, y]))); return [q.x, q.y]; }, set = ramp(p, 0, 0.3), [tl, tr, bl] = TABLET, whole = [tl, tr, [tr[0] + bl[0] - tl[0], tr[1] + bl[1] - tl[1]], bl];
    const c = GLASS.map((g, n) => out([mix(whole[n][0], g[0], set), mix(whole[n][1], g[1], set)])), size = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), away = 1 - ramp(p, 0.02, 0.34), hand = HAND.map(([x, y]) => out([x - 0.05 * away, y + 0.09 * away]));
    const edge = new Path2D(), mid = [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2]; edge.moveTo(...mid); for (let n = 1; n <= 4; n++) edge.arcTo(...c[n % 4], ...c[(n + 1) % 4], size * 0.045 * set); edge.closePath();
    const free = new Path2D(); free.rect(-W, -H, W * 3, H * 3); hand.forEach((h, n) => { const e = hand[(n + 1) % hand.length], half = [(h[0] + e[0]) / 2, (h[1] + e[1]) / 2]; if (n) free.quadraticCurveTo(...h, ...half); else free.moveTo(...half); }); free.quadraticCurveTo(...hand[0], (hand[0][0] + hand[1][0]) / 2, (hand[0][1] + hand[1][1]) / 2); free.closePath();
    ctx.save(); ctx.clip(free, 'evenodd'); ctx.save(); ctx.clip(edge); ctx.transform(...m); picture(ctx, has('mind'), view, alpha); ocean(ctx, view.area, alpha); ctx.restore();
    const f = ctx.createLinearGradient(...c[1], ...c[3]); f.addColorStop(0, `rgba(255,255,255,${0.2 * set * alpha})`); f.addColorStop(0.42, 'rgba(255,255,255,0)'); f.addColorStop(1, `rgba(4,18,40,${0.16 * set * alpha})`); ctx.fillStyle = f; ctx.fill(edge); // light across the glass
    ctx.strokeStyle = `rgba(6,18,36,${0.55 * set * alpha})`; ctx.lineWidth = Math.max(1, size * 0.009); ctx.stroke(edge); ctx.restore();
  }
  let hub = null;
  const spotAt = (p, or) => twin ? twin.at(p) : or;
  function rest(i, still) {
    const hull = place(SAIL, still);
    if (i === 1 || i === 4) { const n = i === 1 ? 'engine' : 'crew', b = place(i === 1 ? CLOSE : DECK, still); picture(ctx, has(n), b); lights(ctx, n, b, 1); return b; }
    if (i === 2) { digital(hull, -1e5, 1e5, 1, 0, 1, [1, 1, 1, 1], 0, { full: true, hot: heat }); if (lineCtx && twin) ring(lineCtx, twin.at([39.5, 6, 1]), W * 0.028, HOT, heat); return { ...hull, sea: 0 }; }
    picture(ctx, has(i === 3 ? 'mind' : 'ship'), hull);
    if (i === 3) lights(ctx, 'mind', hull, 1); if (i === 5) together(hull, 1);
    return hull;
  }
  function together(b, a) { // the whole package: what is chosen lights up, and keeps passing signals round
    picture(ctx, 'mind', b, a * lit.llm, 'lighten'); picture(ctx, 'twin', b, a * lit.sim, 'lighten'); lights(ctx, 'all', b, a);
    const on = SUITE.filter(([k]) => lit[k] > 0.5); if (a < 1 || on.length < 2 || reduced()) return;
    on.forEach(([, p], n) => { const next = on[(n + 1) % on.length][1]; if (on.length === 2 && n) return; for (let k = 0; k < 2; k++) mote(at(b, p), at(b, next), (clock * 0.22 + n * 0.25 + k / 2) % 1, n % 2 ? CYAN : GOLD, 4.5, 0.2); });
  }
  function suite(i, t, still) {
    if (t < 0.002) return rest(i, still); if (t > 0.998) return rest(i + 1, still);
    const hull = place(SAIL, still), room = place(CLOSE, still), deck = place(DECK, still), NONE = 1e5, foot = W / H < 0.9 ? hull.area : H; // foot: where the picture ends; on a phone the words take the rest
    if (i === 0) { // readings leave every part of the ship and gather in one box
      const [A, B] = pan(hull, 'ship', room, 'engine', 1, ramp(t, 0.16, 0.84)), to = at(B, BOX);
      lights(ctx, 'engine', B, ramp(t, 0.7, 0.98));
      VOICES.forEach((v, n) => { const p = at(A, v[0]), go = 0.12 + ((n * 5) % 11) * 0.022; voice(v, n, A, ramp(t, 0.02, 0.1) * (1 - ramp(t, go, go + 0.05))); for (let k = 0; k < 2; k++) mote(p, to, (t - go - k * 0.09) / 0.5, AREA[v[1]], 6.5 - k * 1.5); });
      return { ...(t < 0.5 ? A : B), sea: 0 };
    }
    if (i === 1) { // the engine room folds into its box, and the signals inside run out and draw the ship around it
      const p = ramp(t, 0.04, 0.5), grow = ramp(t, 0.27, 0.9) * W * 1.15, gx = hub?.[0] ?? W * 0.73;
      digital(hull, gx - grow, gx + grow, 1, 0, ramp(t, 0.3, 0.5), [0.6, 0.68, 0.74, 0.8].map((v) => ramp(t, v, v + 0.1)), 0, { full: true, hot: heat, fade: ramp(t, 0.24, 0.34) });
      hub = spotAt(SPOTS.gateway, [W * 0.73, H * 0.45]);
      const end = W * 0.03 / W, s = Math.exp(mix(0, Math.log(end), p)), from = at(room, BOX), f = (1 - s) / (1 - end), c_ = [mix(from[0], hub[0], f), mix(from[1], hub[1], f)], left = 1 - ramp(t, 0.49, 0.57);
      if (left > 0) { const m = [s, 0, 0, s, c_[0] - from[0] * s, c_[1] - from[1] * s]; ctx.globalAlpha = 1; if (left < 1) { ctx.save(); ctx.globalAlpha = left; }
        ctx.save(); ctx.transform(...m); ctx.shadowColor = 'rgba(4,30,70,.5)'; ctx.shadowBlur = 40 * R * Math.min(1, p * 8); ctx.fillStyle = '#ffce3c'; ctx.beginPath(); const rim = Math.min(1, p * 5) * 5 / s, round = Math.min(1, p * 5) * 26 / Math.max(s, 0.2); const low = mix(H, foot, ramp(p, 0, 0.2)); ctx.roundRect(-rim, -rim, W + rim * 2, low + rim * 2, round + rim); ctx.fill(); ctx.restore();
        screen('engine', room, m, round, mix(H, foot, ramp(p, 0, 0.2))); if (left < 1) ctx.restore(); }
      const u = W / 100; glow(lineCtx ?? ctx, hub, u * (2 + 5 * Math.sin(clamp((t - 0.42) / 0.26) * Math.PI)), GOLD, ramp(t, 0.4, 0.5) * (1 - ramp(t, 0.66, 0.9)));
      PARTS.forEach(([n, area], k) => { for (let r = 0; r < 3; r++) mote(hub, spotAt(SPOTS[n], hub), (t - 0.4 - k * 0.014 - r * 0.06) / 0.3, AREA[area], 5.5 - r, 0.1); });
      return { ...(t < 0.5 ? room : hull), sea: 0 };
    }
    if (i === 2) { // every part of the twin sends up what it knows; together it becomes a mind, and the real ship fills in beneath it
      const back = ramp(t, 0.03, 0.4), pour = ramp(t, 0.58, 0.93);
      digital(hull, -NONE, NONE, 1 - back, 0, 1 - ramp(t, 0.5, 0.8), [1, 1, 1, 1].map((v) => v * (1 - ramp(t, 0.42, 0.7))), 0, { full: true, hot: heat, fade: 1 - ramp(t, 0.74, 0.94) });
      if (pour > 0) reveal((g) => { picture(g, has('mind'), hull); ocean(g, hull.area, 1); }, mix(-H * 0.2, H * 1.22, pour), H * 0.2, 'above');
      const g = lineCtx, gone = 1 - ramp(t, 0.74, 0.92), come = (n) => 0.16 + ((n * 7) % 22) * 0.011;
      if (g && gone > 0) {
        LINKS.forEach(([a, b], n) => { const k = ramp(t, 0.5 + (n % 9) * 0.008, 0.62 + (n % 9) * 0.008); if (k <= 0) return; const [p, q] = [at(hull, a), at(hull, b)]; g.strokeStyle = `rgba(190,250,255,${0.8 * gone})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...p); g.lineTo(mix(p[0], q[0], k), mix(p[1], q[1], k)); g.stroke(); });
        NODES.forEach((node, n) => { const [name, area] = PARTS[n % PARTS.length], p = at(hull, node), from = come(n); for (let r = 0; r < 2; r++) mote(spotAt(SPOTS[name], at(hull, STERN)), p, (t - from - r * 0.03) / 0.25, AREA[area], 5.5 - r, 0.05); glow(g, p, hull.w / 100 * 1.3, n % 3 ? CYAN : GOLD, ramp(t, from + 0.22, from + 0.28) * gone); });
      }
      lights(ctx, 'mind', hull, ramp(t, 0.82, 0.99));
      return { ...hull, sea: 0 };
    }
    if (i === 3) { // the camera pulls back: all of it was on the engineer's screen
      const [tl, tr, bl] = TABLET.map((p) => at(deck, p)), ex = [tr[0] - tl[0], tr[1] - tl[1]], ey = [bl[0] - tl[0], bl[1] - tl[1]], lx = Math.hypot(...ex), ly = Math.hypot(...ey);
      const p = ramp(t, 0.05, 0.86), q = ramp(p, 0, 0.55), S0 = W / lx, S = Math.exp(Math.log(S0) * (1 - p)), f = (S - 1) / (S0 - 1);
      const ax = Math.atan2(ex[1], ex[0]) * q, ay = mix(Math.PI / 2, Math.atan2(ey[1], ey[0]), q), wide = lx * S, high = ly * S * mix(foot / ly / S0, 1, q);
      const mid = [mix(tl[0] + (ex[0] + ey[0]) / 2, W / 2, f), mix(tl[1] + (ex[1] + ey[1]) / 2, foot / 2, f)], u = [Math.cos(ax) * wide, Math.sin(ax) * wide], v = [Math.cos(ay) * high, Math.sin(ay) * high];
      const now = [u[0] / W, u[1] / W, v[0] / foot, v[1] / foot, mid[0] - (u[0] + v[0]) / 2, mid[1] - (u[1] + v[1]) / 2], then = new DOMMatrix([ex[0] / W, ex[1] / W, ey[0] / foot, ey[1] / foot, ...tl]), c_ = new DOMMatrix(now).multiply(then.inverse());
      ctx.save(); ctx.transform(c_.a, c_.b, c_.c, c_.d, c_.e, c_.f); picture(ctx, has('crew'), deck); ocean(ctx, deck.area, 1); ctx.restore();
      onGlass(deck, c_, now, hull, p, 1 - ramp(t, 0.84, 0.97)); if (foot < H) ocean(ctx, foot, 1);
      if (t < 0.16) lights(ctx, 'mind', hull, 1 - ramp(t, 0, 0.06));
      const holo = ramp(t, 0.72, 0.9); if (holo > 0) for (let n = 0; n < 10; n++) mote(at(deck, [0.545, 0.585]), at(deck, [0.4 + n * 0.022, 0.44 - (n % 3) * 0.03]), (t - 0.72 - (n % 5) * 0.02) / 0.18, n % 3 ? CYAN : GOLD, 4, 0);
      lights(ctx, 'crew', deck, ramp(t, 0.9, 1));
      return { ...(t < 0.5 ? hull : deck), sea: 0 };
    }
    const [A, B] = pan(deck, 'crew', hull, 'ship', -1, ramp(t, 0.12, 0.82)); // out from the deck to the ship, where all four take their places
    lights(ctx, 'crew', A, 1 - ramp(t, 0, 0.12)); SUITE.forEach(([k, p], n) => { if (lit[k] > 0.5) for (let r = 0; r < 2; r++) mote(at(A, [0.545, 0.585]), at(B, p), (t - 0.14 - n * 0.06 - r * 0.03) / 0.56, n % 2 ? CYAN : GOLD, 8 - r * 2); });
    if (t > 0.82) together(B, ramp(t, 0.82, 0.99));
    return { ...(t < 0.5 ? A : B), sea: 0 };
  }

  let box = null;
  function draw() {
    const i = Math.min(4, Math.floor(step)), t = step - i, still = [[0.6, 0.5], 1 + 0.012 * Math.sin(clock * 0.35)];
    ctx.setTransform(R, 0, 0, R, 0, 0); ctx.fillStyle = '#3fa3bd'; ctx.fillRect(0, 0, W, H);
    if (lineCtx) { lineCtx.setTransform(R, 0, 0, R, 0, 0); lineCtx.clearRect(0, 0, W, H); }
    shown = false; const telling = !!dotCanvas; box = telling ? tell(story, still) : suite(i, t, still);
    ocean(ctx, box.area, box.sea ?? 1);
    if (!shown) twin?.clear();
    onFrame(step, (name) => { const p = (telling ? STORY : ANCHORS[Math.round(step)])[name]; return !p ? [-1, -1] : p.length === 3 ? twin?.at(p) ?? [-1, -1] : at(box, p); }, telling ? story : -1);
  }

  function loop(now) {
    raf = 0; const dt = clamp((now - last) / 1000 || 0, 0, 0.05); last = now;
    const calm = reduced(), k = calm ? 1 : 1 - Math.exp(-dt * 8);
    if (!calm) clock += dt;
    step = calm ? Math.round(target) : Math.abs(target - step) < 0.0005 ? target : mix(step, target, k);
    story = calm ? RESTS.findLast(([from]) => storyTo >= from)[1] : Math.abs(storyTo - story) < 0.0005 ? storyTo : mix(story, storyTo, k);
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
  if (port) { dots.build?.(pics.ship); twin?.wrap(pics.ship, inside); }
  new ResizeObserver(size).observe(canvas); size();
  names.slice(1).reduce((p, n) => p.then(() => load(n)).catch(() => {}), Promise.resolve());

  return {
    setStep(s) { target = s; wake(); }, setStory(q) { storyTo = q; wake(); }, setFault(on) { fault = on; wake(); }, setPackage(on) { pick = on; wake(); },
    setLive(on) { if (on !== live) { live = on; wake(); } }, refresh: wake,
  };
}
