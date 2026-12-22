/* The ship behind the words: five pictures of one ship, a camera that flies between them, and live light on top.
   Points are fractions of the picture, [across, down]. */
const NAMES = ['ship', 'engine', 'crew', 'mind', 'twin'];
const BRIDGE = [0.808, 0.357], STERN = [0.856, 0.567], BOW = [0.45, 0.627], BOX = [0.634, 0.641], HOLO = [0.49, 0.417];

/* One per step. from and to: where the camera comes in and goes out, and how close. shift: moves the picture right, clear of the words. */
const SCENES = [
  { pic: 'ship', to: [STERN, 2.3], shift: 0.03, whole: true, phone: 0.66 },
  { pic: 'engine', from: [[0.7, 0.6], 1.35], to: [BOX, 2], phone: 0.7 },
  { pic: 'crew', from: [[0.54, 0.577], 1.35], to: [HOLO, 2.4], shift: 0.09, phone: 0.6 },
  { pic: 'mind', from: [[0.66, 0.45], 1.35], shift: 0.03, whole: true, phone: 0.66 },
  { pic: 'twin', shift: 0.03, whole: true, phone: 0.7 },
  { pic: 'ship', shift: 0.03, whole: true, phone: 0.66 },
];
const SWEEP = new Set([3, 4]); // leaving these steps, the next picture is swept in along the ship instead of flown to

const ANCHORS = [
  { connect: STERN, crew: BRIDGE, llm: [0.687, 0.44], shipsim: BOW },
  { gateway: [0.634, 0.615], engine: [0.681, 0.7], generators: [0.563, 0.69], pumps: [0.794, 0.81] },
  { unit7: [0.42, 0.55] },
  { server: BRIDGE, link: [0.69, 0.15] },
  { unit7: STERN, twin: [0.47, 0.45] },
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

export async function createScene(canvas, { onFrame, reduced }) {
  const ctx = canvas.getContext('2d'), layer = document.createElement('canvas'), lctx = layer.getContext('2d');
  const pics = {}, small = matchMedia('(max-width: 900px)').matches; // must match the preload lines in index.html
  const load = async (n) => { const i = new Image(); i.src = `img/${n}${small ? '-small' : ''}.webp`; await i.decode(); pics[n] = i; wake(); };
  let W = 0, H = 0, R = 1, step = 0, target = 0, live = true, raf = 0, last = 0, clock = 0, heat = 0, fault = false, pick = new Set();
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
    if (i === 3 || (i === 5 && lit.llm > 0)) {
      const m = a * (i === 5 ? lit.llm : 1);
      NODES.forEach((n, k) => glow(g, at(b, n), u * (0.8 + 0.5 * Math.sin(clock * 2.2 + k * 1.7)), k % 3 ? CYAN : GOLD, m * (0.55 + 0.35 * Math.sin(clock * 2.2 + k * 1.7))));
      LINKS.forEach(([p, q], k) => { const t = (clock * 0.55 + k * 0.137) % 1; glow(g, at(b, [mix(p[0], q[0], t), mix(p[1], q[1], t)]), u * 0.55, k % 4 ? CYAN : GOLD, m * Math.sin(t * Math.PI)); });
    }
    if (i === 4) {
      const t = (clock * 0.16) % 1, x = mix(0.38, 0.92, t); scan(g, b, x, a * Math.sin(t * Math.PI) * 0.8);
      const p = at(b, STERN); glow(g, p, u * 4.5, HOT, a * heat * (0.75 + 0.2 * Math.sin(clock * 5))); ring(g, p, u * 6, HOT, a * heat);
    }
    if (i === 0) for (const p of [STERN, BRIDGE, [0.687, 0.44], BOW]) { glow(g, at(b, p), u * 1, GOLD, a * 0.9); ring(g, at(b, p), u * 2.4, '255,255,255', a * 0.9); }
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

  let box = null;
  function draw() {
    const i = Math.min(4, Math.floor(step)), t = step - i, still = [[0.6, 0.5], 1 + 0.012 * Math.sin(clock * 0.35)];
    ctx.setTransform(R, 0, 0, R, 0, 0); ctx.fillStyle = '#3fa3bd'; ctx.fillRect(0, 0, W, H);
    if (t < 0.002) box = scene(ctx, i, still, 1);
    else if (t > 0.998) box = scene(ctx, i + 1, still, 1);
    else if (SWEEP.has(i)) {
      box = scene(ctx, i, still, 1);
      const x = mix(1.04, 0.3, t), [cx] = at(box, [x, 0]), soft = box.w * 0.03;
      lctx.setTransform(R, 0, 0, R, 0, 0); lctx.clearRect(0, 0, W, H); scene(lctx, i + 1, still, 1);
      const f = lctx.createLinearGradient(cx - soft, 0, cx + soft, 0); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000');
      lctx.globalCompositeOperation = 'destination-in'; lctx.fillStyle = f; lctx.fillRect(0, 0, W, H); lctx.globalCompositeOperation = 'source-over';
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer, 0, 0); ctx.setTransform(R, 0, 0, R, 0, 0);
      scan(ctx, box, x, 1);
    } else {
      const go = ramp(t, 0, 0.72), come = 1 - ramp(t, 0.3, 1), [p, z] = SCENES[i].to, [q, y] = SCENES[i + 1].from, a = ramp(t, 0.42, 0.6);
      const out = scene(ctx, i, [p, mix(1, z, go)], 1);
      const into = a > 0 ? scene(ctx, i + 1, [q, mix(1, y, come)], a) : out;
      box = t < 0.5 ? out : into;
    }
    // On a phone or a squarer screen the sea carries on beneath the picture, behind the words.
    if (box.area < H) { const f = ctx.createLinearGradient(0, box.area - H * 0.16, 0, box.area); f.addColorStop(0, 'rgba(63,163,189,0)'); f.addColorStop(1, '#3fa3bd'); ctx.fillStyle = f; ctx.fillRect(0, box.area - H * 0.16, W, H); }
    onFrame(step, (name) => { const p = ANCHORS[Math.round(step)][name]; return p ? at(box, p) : [-1, -1]; });
  }

  function loop(now) {
    raf = 0; const dt = clamp((now - last) / 1000 || 0, 0, 0.05); last = now;
    const calm = reduced(), k = calm ? 1 : 1 - Math.exp(-dt * 8);
    if (!calm) clock += dt;
    step = calm ? Math.round(target) : Math.abs(target - step) < 0.0005 ? target : mix(step, target, k);
    heat = mix(heat, fault ? 1 : 0, calm ? 1 : k * 0.6); px = mix(px, calm ? 0 : mx, k * 0.5); py = mix(py, calm ? 0 : my, k * 0.5);
    for (const n in lit) lit[n] = mix(lit[n], pick.has(n) ? 1 : 0, calm ? 1 : k * 0.6);
    draw();
    if (live && !calm) raf = requestAnimationFrame(loop);
  }
  function wake() { if (!raf && live) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function size() {
    R = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight;
    for (const c of [canvas, layer]) { c.width = W * R; c.height = H * R; }
    wake();
  }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = 1 - 2 * e.clientX / innerWidth; my = 1 - 2 * e.clientY / innerHeight; } }, { passive: true });
  await load('ship');
  new ResizeObserver(size).observe(canvas); size();
  NAMES.slice(1).reduce((p, n) => p.then(() => load(n)).catch(() => {}), Promise.resolve());

  return {
    setStep(s) { target = s; wake(); }, setFault(on) { fault = on; wake(); }, setPackage(on) { pick = on; wake(); },
    setLive(on) { if (on !== live) { live = on; wake(); } }, refresh: wake,
  };
}
