/* Two drawings for the story: readings from the whole ship woven into findings, and the mind a fleet shares.
   Everything is drawn from the clock and the scroll, so it looks right at any moment and when nothing moves. */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ramp = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const NAVY = '#0b1d3f', RED = '#e23c22';

/* The five areas of the ship, in the colours the page uses for them. */
export const AREA = { drive: '255,138,92', power: '255,209,51', water: '115,247,255', nav: '255,255,255', load: '125,255,176' };
/* Where readings leave the ship: a place on the twin, and the area it belongs to. */
const SOURCES = { propeller: 'drive', pumps: 'water', engine: 'drive', bridge: 'nav', generators: 'power', board: 'power', purifiers: 'water', fuel: 'water', cargo: 'load', ballast: 'load', thruster: 'power' };
/* Each finding needs readings from several places. They meet two or three at a time, then in one answer. */
const FINDINGS = [
  { title: 'Engine health', from: ['Heat', 'load', 'cooling', 'fuel'], meets: [['engine', 'pumps'], ['engine', 'purifiers', 'fuel'], ['propeller', 'engine']], says: 'Unit 7 runs 38 °C hotter than its load explains.', chart: 'fan' },
  { title: 'Fuel and speed', from: ['Speed', 'weather', 'draught', 'fuel'], meets: [['bridge', 'ballast'], ['propeller', 'fuel'], ['bridge', 'engine']], says: 'More fuel for the same speed than in spring.', chart: 'curves' },
  { title: 'Power on board', from: ['Generators', 'cargo', 'pumps'], meets: [['generators', 'cargo'], ['board', 'pumps'], ['thruster', 'cargo']], says: 'Two generators share a load that one could carry.', chart: 'stack' },
];

function wrap(g, text, x, y, w, line) {
  let row = ''; for (const word of text.split(' ')) { const next = row ? `${row} ${word}` : word; if (row && g.measureText(next).width > w) { g.fillText(row, x, y); y += line; row = word; } else row = next; }
  g.fillText(row, x, y); return y + line;
}
const thread = (a, b) => (s) => { const m = (b[1] - a[1]) * 0.55, o = 1 - s, k = [o * o * o, 3 * o * o * s, 3 * o * s * s, s * s * s]; return [a[0] * (k[0] + k[1]) + b[0] * (k[2] + k[3]), a[1] * k[0] + (a[1] + m) * k[1] + (b[1] - m) * k[2] + b[1] * k[3]]; };
function strand(g, at, grow, rgb, alpha, width, time, seed) {
  if (grow <= 0) return;
  g.strokeStyle = `rgba(${rgb},${0.5 * alpha})`; g.lineWidth = width; g.beginPath(); for (let n = 0; n <= 24; n++) g.lineTo(...at((n / 24) * grow)); g.stroke();
  for (let k = 0; k < 2; k++) { const s = (time * 0.3 + seed + k / 2) % 1; if (s > grow) continue; const [x, y] = at(s); g.fillStyle = `rgba(${rgb},${alpha * Math.sin(s * Math.PI)})`; g.beginPath(); g.arc(x, y, width * 1.9, 0, 7); g.fill(); }
}
function knot(g, [x, y], r, rgb, a) {
  if (a <= 0) return;
  g.fillStyle = `rgba(${rgb},${0.28 * a})`; g.beginPath(); g.arc(x, y, r * 2.1, 0, 7); g.fill();
  g.fillStyle = `rgba(10,58,116,${a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = `rgba(${rgb},${a})`; g.lineWidth = 2; g.stroke();
}

const note = (g, text, x, y, colour, align = 'left') => { g.font = '600 11.5px Inter, sans-serif'; g.fillStyle = colour; g.textAlign = align; g.fillText(text, x, y); g.textAlign = 'left'; };
const CHARTS = {
  /* Eight units against load: seven keep together, one leaves them. */
  fan(g, x, y, w, h, t) {
    for (let u = 0; u < 8; u++) { const hot = u === 6; g.strokeStyle = hot ? RED : 'rgba(11,111,184,.45)'; g.lineWidth = hot ? 2.6 : 1.3; g.beginPath(); for (let n = 0; n <= 40 * t; n++) { const s = n / 40, away = hot ? 0.46 * Math.pow(clamp((s - 0.35) / 0.65), 1.6) : 0; g.lineTo(x + s * w, y + h * (0.92 - 0.38 * s - away - (u - 3.5) * 0.026 + 0.018 * Math.sin(s * 22 + u * 1.9))); } g.stroke(); }
    if (t > 0.98) { g.fillStyle = RED; g.beginPath(); g.arc(x + w, y + h * 0.05, 4, 0, 7); g.fill(); note(g, 'Unit 7', x + w * 0.76, y + h * 0.13 + 4, RED, 'right'); }
  },
  /* Fuel against speed: measured points have moved above the curve they used to follow. */
  curves(g, x, y, w, h, t) {
    const at = (s, up) => y + h * (0.94 - 0.62 * s * s - up);
    for (const [up, colour, dash] of [[0, 'rgba(11,29,63,.6)', [5, 4]], [0.17, '#0b6fb8', []]]) { g.setLineDash(dash); g.strokeStyle = colour; g.lineWidth = 2; g.beginPath(); for (let n = 0; n <= 30 * t; n++) { const s = n / 30; g.lineTo(x + s * w, at(s, up * (0.4 + 0.6 * s))); } g.stroke(); }
    g.setLineDash([]); g.fillStyle = 'rgba(0,150,170,.75)';
    for (let n = 0; n < 34 * t; n++) { const s = 0.06 + 0.9 * rnd(n), up = 0.17 * (0.4 + 0.6 * s) + (rnd(n + 50) - 0.5) * 0.13; g.beginPath(); g.arc(x + s * w, at(s, up), 2.1, 0, 7); g.fill(); }
    if (t > 0.98) { note(g, 'Now', x + w * 0.66, at(0.7, 0.28), '#0b5a98', 'right'); note(g, 'Spring', x + w, y + h * 0.95, 'rgba(11,29,63,.8)', 'right'); }
  },
  /* What uses the power, through a day, under what two generators could give. */
  stack(g, x, y, w, h, t) {
    const parts = [['#0b6fb8', 0.19, 0.02], ['#00a3b8', 0.13, 0.03], ['#2fbf7d', 0.1, 0.03]], N = 30, base = Array(N + 1).fill(0);
    parts.forEach(([colour, size, swing], p) => { const low = [...base]; for (let n = 0; n <= N; n++) base[n] += size + swing * Math.sin(n * 0.42 + p * 2) ; g.fillStyle = colour; g.beginPath(); const last = Math.round(N * t); for (let n = 0; n <= last; n++) g.lineTo(x + (n / N) * w, y + h * (1 - base[n])); for (let n = last; n >= 0; n--) g.lineTo(x + (n / N) * w, y + h * (1 - low[n])); g.fill(); });
    g.strokeStyle = 'rgba(11,29,63,.65)'; g.lineWidth = 1.6; g.setLineDash([5, 4]); const caps = [[0.46, 'One generator'], [0.06, 'Two generators']]; for (const [v] of caps) { g.beginPath(); g.moveTo(x, y + h * v); g.lineTo(x + w * t, y + h * v); g.stroke(); } g.setLineDash([]);
    if (t > 0.98) for (const [v, name] of caps) note(g, name, x, y + h * v + (v < 0.1 ? 14 : -5), 'rgba(11,29,63,.8)');
  },
};

/* spot(name): where a part of the twin is on screen. weave: how far the threads have grown. show: how far the findings have opened. */
export function findings(g, box, spot, { weave, show, time, narrow, top = g, edge = Infinity }) { // top: where the cards are drawn, clear of the haze behind the words. edge: nothing of them right of this
  if (weave <= 0) return;
  const list = narrow ? FINDINGS.slice(0, 2) : FINDINGS, gap = narrow ? 8 : 16, w = (box.w - gap * (list.length - 1)) / list.length, low = box.y + box.h, u = narrow ? 1.3 : 2;
  const span = Math.max(40, Math.min(...Object.keys(SOURCES).map((k) => spot(k)[1])) - low), hubY = low + span * 0.2, meetY = low + span * 0.56; g.lineCap = 'round';
  const hubs = list.map((_, n) => [box.x + n * (w + gap) + w / 2, hubY]);
  list.forEach((f, n) => f.meets.forEach((names, m) => {
    const p = [hubs[n][0] + (m - 1) * w * 0.31, meetY + (m === 1 ? -span * 0.07 : 0)];
    names.forEach((name, i) => strand(g, thread(spot(name), p), ramp(weave, 0.02 + m * 0.05, 0.5 + m * 0.05), AREA[SOURCES[name]], 1, u, time, n * 0.31 + m * 0.17 + i * 0.4));
    strand(g, thread(p, hubs[n]), ramp(weave, 0.5, 0.82), '255,255,255', 1, u * 1.2, time, n * 0.2 + m * 0.33);
    knot(g, p, narrow ? 3 : 5, AREA[SOURCES[names[names.length - 1]]], ramp(weave, 0.42, 0.55));
  }));
  // Findings also inform each other.
  g.strokeStyle = `rgba(255,206,60,${0.9 * ramp(weave, 0.85, 1)})`; g.lineWidth = u; for (let n = 1; n < hubs.length; n++) { const [a, b] = [hubs[n - 1], hubs[n]]; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); const s = (time * 0.35 + n * 0.5) % 1; g.fillStyle = `rgba(255,236,170,${ramp(weave, 0.85, 1)})`; g.beginPath(); g.arc(mix(a[0], b[0], s), a[1], u * 1.8, 0, 7); g.fill(); }
  hubs.forEach((p, n) => { strand(g, thread(p, [p[0], low]), ramp(weave, 0.85, 1), '255,206,60', 1, u * 1.6, time, n * 0.4); knot(g, p, narrow ? 5 : 8, '255,206,60', ramp(weave, 0.75, 0.88)); });
  g = top; g.save(); g.beginPath(); g.rect(0, 0, Math.min(edge, 1e4), 1e4); g.clip();
  list.forEach((f, n) => {
    const t = clamp(show * 1.5 - n * 0.25), a = ramp(t, 0, 0.3); if (a <= 0) return;
    const x = hubs[n][0] - w / 2, y = box.y + (1 - a) * 18, pad = narrow ? 9 : 14, s = narrow ? 12 : 13.5, foot = s * 1.32 * 3;
    g.globalAlpha = a; g.fillStyle = 'rgba(248,252,255,.96)'; g.beginPath(); g.roundRect(x, y, w, box.h, 12); g.fill();
    g.fillStyle = NAVY; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `600 ${s + (narrow ? 1.5 : 3)}px "Space Grotesk", sans-serif`; g.fillText(f.title, x + pad, y + pad + s);
    g.fillStyle = '#2b3d5e'; g.font = `500 ${s - 0.5}px Inter, sans-serif`; const top = wrap(g, `${f.from.slice(0, -1).join(', ')} and ${f.from[f.from.length - 1]}`, x + pad, y + pad + s * 2.5, w - pad * 2, s * 1.3) - s;
    CHARTS[f.chart](g, x + pad, top + 8, w - pad * 2 - 4, y + box.h - pad - foot - top - 14, ramp(t, 0.2, 0.9));
    g.globalAlpha = a * ramp(t, 0.6, 0.95); g.fillStyle = NAVY; g.font = `600 ${s}px Inter, sans-serif`; wrap(g, f.says, x + pad, y + box.h - pad - foot + s * 1.2, w - pad * 2, s * 1.32); g.globalAlpha = 1;
  });
  g.restore();
}

/* The fleet. One mind lies behind every ship. A ship learns something (its ring turns gold); the mind itself grows, and every ship's ring gains a step
   at the same moment. Nothing travels from ship to ship. */
const DOTS = Array.from({ length: 160 }, (_, n) => { const c = 16, r = 10; return [((n % c) + 0.5 + (rnd(n) - 0.5) * 0.85) / c, (Math.floor(n / c) + 0.5 + (rnd(n + 200) - 0.5) * 0.85) / r]; });
const TIES = DOTS.flatMap((a, i) => DOTS.map((b, j) => [Math.hypot((a[0] - b[0]) * 1.4, a[1] - b[1]), j]).sort((p, q) => p[0] - q[0]).slice(1, 6).filter(([, j]) => j > i).map(([, j]) => [i, j]));
const FLAT = 0.24, BEAT = 3.4, STEPS = 12, START = 4;
const moment = (time) => { const n = Math.floor(time / BEAT), p = (time / BEAT) % 1; return { who: n, p, level: START + (n % (STEPS - START + 1)) }; };
export function mind(g, box, ships, a, time) {
  if (a <= 0) return;
  const { p, level } = moment(time), beat = Math.exp(-Math.pow((p - 0.55) / 0.13, 2)), grown = mix(0.62, 1, (level - START + ramp(p, 0.45, 0.7)) / (STEPS - START + 1)) * DOTS.length;
  const at = (n) => [box.x + DOTS[n][0] * box.w + Math.sin(time * 0.5 + n) * 4, box.y + DOTS[n][1] * box.h + Math.cos(time * 0.43 + n * 1.7) * 4], here = (n) => clamp(grown - ((n * 37) % DOTS.length));
  for (const [i, j] of TIES) { const k = Math.min(here(i), here(j)); if (k <= 0) continue; g.strokeStyle = `rgba(11,111,184,${a * k * (0.32 + 0.45 * beat)})`; g.lineWidth = 1.2 + beat; g.beginPath(); g.moveTo(...at(i)); g.lineTo(...at(j)); g.stroke(); }
  // Every ship is part of the same mind.
  for (const [x, y, r] of ships) for (const [, n] of DOTS.map((_, n) => { const [u, v] = at(n); return [Math.hypot(u - x, v - y), n]; }).filter(([d, n]) => d > r * 0.75 && here(n) > 0).sort((p, q) => p[0] - q[0]).slice(0, 5)) { g.strokeStyle = `rgba(${beat > 0.3 ? '235,165,0' : '11,111,184'},${a * (0.42 + 0.5 * beat)})`; g.lineWidth = 1.6 + 1.4 * beat; g.beginPath(); g.moveTo(x, y); g.lineTo(...at(n)); g.stroke(); }
  DOTS.forEach((_, n) => { const k = here(n); if (k <= 0) return; const fresh = k < 1 || beat > 0.05 && grown - ((n * 37) % DOTS.length) < 7, [x, y] = at(n); g.fillStyle = fresh ? `rgba(255,184,0,${a})` : `rgba(0,140,200,${a * (0.5 + 0.5 * beat)})`; g.beginPath(); g.arc(x, y, (fresh ? 5 : 2.8) + beat * 1.4, 0, 7); g.fill(); });
}
/* rings: [x, y, radius] of the halo lying on the water under each ship. */
export function learning(g, rings, a, time) {
  if (a <= 0) return;
  const { who, p, level } = moment(time), gain = ramp(p, 0.48, 0.66), glow = Math.exp(-Math.pow((p - 0.56) / 0.12, 2)), finds = Math.sin(clamp(p / 0.46) * Math.PI);
  rings.forEach(([x, y, r], n) => {
    const mine = n === who % rings.length ? finds : 0, step = (Math.PI * 2) / STEPS;
    if (mine > 0) { g.strokeStyle = `rgba(255,184,0,${a * mine})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, r * (0.7 + 0.22 * clamp(p / 0.46)), r * FLAT * (0.7 + 0.22 * clamp(p / 0.46)), 0, 0, 7); g.stroke(); }
    for (let s = 0; s < STEPS; s++) { const on = s < level ? 1 : s === level ? gain : 0, new_ = s === level && gain > 0; g.strokeStyle = on ? (new_ ? `rgba(255,184,0,${a * on})` : `rgba(11,111,184,${a * (0.8 + 0.2 * glow)})`) : `rgba(11,29,63,${0.16 * a})`; g.lineWidth = Math.min(7, Math.max(2.5, r * 0.045)) * (on ? 1 + 0.5 * glow : 1); g.beginPath(); g.ellipse(x, y, r, r * FLAT, 0, Math.PI - (s + 1) * step + 0.06, Math.PI - s * step - 0.06); g.stroke(); }
  });
}
