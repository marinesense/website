/* A small simulated ship. All four products on the page read this one, so a change in Twin shows in Pulse, Watch and Brain.
   The figures are simple made-up arithmetic for the page, not the real simulator. */
export const N = 8; // units (cylinders) in the main engine
const SPREAD = [3, 0, 4, 1, -3, -2, 0, -3]; // healthy units are never quite equal
export const LEVER = [['Stop', 0], ['D.Slow', 0.1], ['Slow', 0.2], ['Half', 0.45], ['Full', 0.75], ['Max', 0.9]];
export const FAULTS = {
  exhaust: ['Unit 7 exhaust valve leaking', 'Its exhaust climbs away from the others.'],
  filter: ['Lube oil filter blocking', 'Oil pressure falls as the filter clogs.'],
  turbo: ['Turbocharger fouled', 'It turns slower than it should.'],
};
export const SOURCES = { me: 'Main engine', dg: 'Generators', pur: 'Fuel purifier', al: 'Alarm system' };
/* Every signal: its source, name, unit, decimals and how to read it. */
export const SIGNALS = {
  rpm: ['me', 'Engine speed', 'rpm', 0, (s) => s.rpm], load: ['me', 'Engine load', '%', 0, (s) => s.load * 100],
  u7: ['me', 'Unit 7 exhaust', '°C', 0, (s) => s.ex[6]], mean: ['me', 'Exhaust, mean of units', '°C', 0, (s) => mean(s)],
  tc: ['me', 'Turbocharger speed', 'rpm', 0, (s) => s.tc], jw: ['me', 'Jacket water out', '°C', 1, (s) => s.jw],
  lo: ['me', 'Lube oil pressure', 'bar', 2, (s) => s.lo], dp: ['me', 'Lube oil filter, pressure drop', 'bar', 2, (s) => s.dp],
  g1: ['dg', 'Generator 1 load', 'kW', 0, (s) => s.dg[0].kw], g2: ['dg', 'Generator 2 load', 'kW', 0, (s) => s.dg[1].kw],
  volt: ['dg', 'Switchboard voltage', 'V', 0, (s) => s.volt], hz: ['dg', 'Switchboard frequency', 'Hz', 1, (s) => s.hz],
  feed: ['pur', 'Purifier feed temperature', '°C', 0, (s) => s.pur.temp], bowl: ['pur', 'Purifier bowl speed', '%', 0, (s) => s.pur.bowl * 100],
  alarms: ['al', 'Active alarms', '', 0, (s) => s.alarms.filter((a) => !a.end).length],
};
export const mean = (s) => s.ex.reduce((a, b, i) => i === 6 ? a : a + b, 0) / (N - 1); // of the other units
export const normalTurbo = (s) => 11800 * Math.max(0, s.load) ** 0.45;
const RULES = { // when each advisory holds
  exhaust: (s) => s.ex[6] - mean(s) > 25,
  filter: (s) => s.dp > 0.5,
  turbo: (s) => s.tc < normalTurbo(s) * 0.95,
};
export const HISTORY = 240; // seconds kept of every signal

export function createPlant() {
  let s, hist, jitter = 0; const seen = new Set();
  const say = () => seen.forEach((f) => f(s));
  const log = (text, kind = 'note') => { s.log.unshift({ at: s.now, text, kind }); s.log.length = Math.min(s.log.length, 60); };
  const alarm = (key, text) => { if (!s.alarms.some((a) => a.key === key && !a.end)) { s.alarms.unshift({ key, text, at: s.now, end: 0 }); log(text, 'alarm'); } };
  const clear = (key) => s.alarms.forEach((a) => { if (a.key === key && !a.end) { a.end = s.now; log(a.text + ': cleared', 'ok'); } });
  const toward = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-dt / rate));
  const live = () => s.dg.some((g) => g.closed && g.state === 'RUNNING');

  function step(dt, record) {
    s.now += dt * 1000; jitter += dt; const wob = (n, a) => a * Math.sin(jitter * (0.31 + n * 0.077) + n * 2.3);
    // Power first: everything else hangs on the switchboard.
    s.dg.forEach((g, i) => { if (g.state === 'STARTING' && (g.wait -= dt) <= 0) { g.state = 'RUNNING'; log(`Generator ${i + 1} running`); } });
    const on = live(), closed = s.dg.filter((g) => g.closed && g.state === 'RUNNING').length;
    if (!on && s.powered) { alarm('blackout', 'Blackout: main switchboard dead'); if (s.me !== 'STOPPED') trip('lube oil pumps lost power'); Object.assign(s.pur, { pump: false, heat: false, motor: false, process: false }); }
    if (on && !s.powered) { clear('blackout'); log('Main switchboard live again', 'ok'); }
    s.powered = on; s.volt = on ? 450 + wob(1, 0.6) : toward(s.volt, 0, 0.4, dt); s.hz = on ? 60 + wob(2, 0.05) : toward(s.hz, 0, 0.4, dt);
    const demand = 470 + 150 * (s.me === 'RUNNING') + 81 * s.pur.pump * s.pur.heat;
    s.dg.forEach((g, i) => { g.kw = g.closed && g.state === 'RUNNING' ? toward(g.kw, demand / closed + wob(3 + i, 4), 0.8, dt) : 0; });
    // Main engine
    if (s.me === 'STARTING' && (s.wait -= dt) <= 0) { s.me = 'RUNNING'; log('Main engine running'); }
    const order = s.me === 'RUNNING' ? Math.max(0.1, s.lever) : 0;
    s.load = toward(s.load, order, 3, dt); if (s.load < 0.002) s.load = 0;
    s.rpm = toward(s.rpm, s.me === 'STARTING' ? 24 : 110 * Math.cbrt(order) + wob(5, 0.3) * (order > 0), s.me === 'STARTING' ? 1 : 2.4, dt); if (s.rpm < 0.4) s.rpm = 0;
    const hot = s.me === 'RUNNING' ? 290 + 147 * s.load : 45;
    s.valve = toward(s.valve, s.faults.exhaust ? 1 : 0, 9, dt); s.clog = toward(s.clog, s.faults.filter ? 1 : 0, 9, dt); s.foul = toward(s.foul, s.faults.turbo ? 1 : 0, 7, dt);
    s.ex = s.ex.map((t, i) => toward(t, hot + (order ? SPREAD[i] + wob(6 + i, 1) + (i === 6 ? 38 * s.valve : 0) : 0), 4, dt));
    s.tc = toward(s.tc, order ? normalTurbo(s) * (1 - 0.09 * s.foul) + wob(16, 12) : 0, 2.5, dt); if (s.tc < 5) s.tc = 0;
    s.jw = toward(s.jw, s.me === 'RUNNING' ? 78.6 + wob(17, 0.2) : 62, 12, dt);
    s.dp = on ? 0.18 + 0.62 * s.clog + wob(18, 0.01) : 0; s.lo = toward(s.lo, on ? 2.9 - 0.7 * s.clog + wob(19, 0.02) : 0, 1, dt);
    // Purifier
    const p = s.pur; p.temp = toward(p.temp, p.heat && p.pump ? 98.4 + wob(20, 0.3) : 45, p.heat ? 4 : 14, dt); p.bowl = p.motor ? Math.min(1, p.bowl + dt / 5) : Math.max(0, p.bowl - dt / 8);
    p.state = p.process ? 'SEPARATING' : p.motor ? (p.bowl < 1 ? 'RUNNING UP' : 'READY') : p.bowl > 0.02 ? 'RUNNING DOWN' : 'STOPPED';
    // Advisories: a rule must hold for a moment before one is raised
    s.steady = s.me === 'RUNNING' && Math.abs(order - s.load) < 0.02 ? s.steady + dt : 0;
    for (const k in RULES) {
      if (k === 'filter' ? !on : s.steady < 12) { s.hold[k] = 0; continue; } // only a steady engine can be judged
      s.hold[k] = RULES[k](s) ? s.hold[k] + dt : 0; const open = s.advisories.find((a) => a.key === k && !a.end);
      if (!open && s.hold[k] > 2) { s.advisories.unshift({ id: ++s.ids, key: k, at: s.now, end: 0, done: 0, note: '' }); log(`Advisory: ${ADVICE[k].title}`, 'advisory'); }
      if (open && !RULES[k](s) && (open.quiet = (open.quiet || 0) + dt) > 2) { open.end = s.now; log(`Back to normal: ${ADVICE[k].title}`, 'ok'); } else if (open && RULES[k](s)) open.quiet = 0;
    }
    if (record) for (const k in SIGNALS) { const h = hist[k]; h.push([s.now, s.plugged[SIGNALS[k][0]] ? SIGNALS[k][4](s) : null]); if (h.length > HISTORY) h.shift(); }
  }
  function trip(why) { s.me = 'TRIPPED'; s.lever = 0; alarm('trip', `Main engine tripped: ${why}`); }

  function reset() {
    s = { now: Date.now() - HISTORY * 1000, powered: true, volt: 450, hz: 60, me: 'RUNNING', wait: 0, lever: 0.75, load: 0.75, rpm: 100, ex: SPREAD.map((d) => 400 + d), tc: 10370, jw: 78.6, lo: 2.9, dp: 0.18,
      dg: [{ state: 'RUNNING', closed: true, kw: 701, wait: 0 }, { state: 'STOPPED', closed: false, kw: 0, wait: 0 }], pur: { pump: true, heat: true, motor: true, process: true, temp: 98, bowl: 1, state: 'SEPARATING' },
      faults: { exhaust: false, filter: false, turbo: false }, steady: 60, valve: 0, clog: 0, foul: 0, plugged: { me: true, dg: true, pur: true, al: true }, hold: { exhaust: 0, filter: 0, turbo: 0 }, advisories: [], alarms: [], log: [], ids: 0 };
    hist = Object.fromEntries(Object.keys(SIGNALS).map((k) => [k, []]));
    // Four minutes have already passed, and unit 7 began to drift along the way.
    for (let i = 0; i < HISTORY; i++) { if (i === 110) s.faults.exhaust = true; step(1, true); }
  }
  reset();

  /* Every control answers with null when it worked, or the reason it was refused. */
  const acts = {
    start() {
      if (s.me === 'RUNNING' || s.me === 'STARTING') return 'The main engine is already running.';
      const no = checks().find((c) => !c.ok); if (no) return `Start blocked: ${no.no}`;
      s.me = 'STARTING'; s.wait = 3; s.lever = s.lever || 0.1; log('Main engine: start ordered');
    },
    stop() { if (s.me !== 'RUNNING' && s.me !== 'STARTING') return 'The main engine is not running.'; s.me = 'STOPPED'; s.lever = 0; log('Main engine: stopped'); },
    resetTrip() { if (s.me !== 'TRIPPED') return 'There is no trip to reset.'; if (!s.powered) return 'Restore power first.'; s.me = 'STOPPED'; clear('trip'); log('Main engine: trip reset'); },
    lever(v) { v = +v; if (s.me !== 'RUNNING') return 'Start the engine first.'; if (!v) return acts.stop(); s.lever = v; log(`Lever to ${LEVER.find((l) => l[1] === v)[0]}`); },
    dgStart(i) { const g = s.dg[i]; if (g.state !== 'STOPPED') return `Generator ${+i + 1} is already ${g.state.toLowerCase()}.`; g.state = 'STARTING'; g.wait = 4; log(`Generator ${+i + 1}: start ordered`); },
    dgStop(i) { const g = s.dg[i]; if (g.state === 'STOPPED') return `Generator ${+i + 1} is already stopped.`; if (g.closed) return 'Open its breaker first.'; g.state = 'STOPPED'; log(`Generator ${+i + 1}: stopped`); },
    close(i) { const g = s.dg[i]; if (g.closed) return 'The breaker is already closed.'; if (g.state !== 'RUNNING') return `Generator ${+i + 1} must be running first.`; g.closed = true; log(`Generator ${+i + 1}: breaker closed`); },
    open(i) { const g = s.dg[i]; if (!g.closed) return 'The breaker is already open.'; g.closed = false; log(`Generator ${+i + 1}: breaker opened`); },
    pump() { const p = s.pur; if (!p.pump && !s.powered) return 'No power on the switchboard.'; if (p.pump && p.process) return 'Stop the process first.'; p.pump = !p.pump; if (!p.pump) p.heat = false; log(`Purifier: feed pump ${p.pump ? 'on' : 'off'}`); },
    heat() { const p = s.pur; if (!p.heat && !p.pump) return 'Start the feed pump first: never heat fuel that is standing still.'; if (p.heat && p.process) return 'Stop the process first.'; p.heat = !p.heat; log(`Purifier: heating ${p.heat ? 'on' : 'off'}`); },
    motor() { const p = s.pur; if (!p.motor && !s.powered) return 'No power on the switchboard.'; if (p.motor && p.process) return 'Stop the process first.'; p.motor = !p.motor; log(`Purifier: motor ${p.motor ? 'started' : 'stopped'}`); },
    process() {
      const p = s.pur; if (p.process) { p.process = false; log('Purifier: process stopped'); return; }
      if (p.bowl < 1) return p.motor ? 'Wait for the bowl to reach full speed.' : 'Start the motor first.'; if (!p.heat || p.temp < 95) return `Fuel is at ${p.temp.toFixed(0)} °C. It needs 95 °C.`;
      p.process = true; log('Purifier: separating');
    },
    fault(k) { s.faults[k] = !s.faults[k]; log(`Instructor: ${FAULTS[k][0].toLowerCase()} ${s.faults[k] ? 'planted' : 'cleared'}`); },
    plug(k) { s.plugged[k] = !s.plugged[k]; log(`Pulse: ${SOURCES[k].toLowerCase()} ${s.plugged[k] ? 'connected' : 'disconnected'}`); },
  };
  const checks = () => [
    { ok: s.powered, text: 'Switchboard live', no: 'the switchboard is dead.' }, { ok: s.lo > 2, text: 'Lube oil above 2 bar', no: 'lube oil pressure is still building.' },
    { ok: true, text: 'Starting air 29.7 bar', no: '' }, { ok: s.me !== 'TRIPPED', text: 'No trip standing', no: 'reset the trip first.' },
  ];
  let since = 0;
  return {
    get s() { return s; }, checks, history: (k) => hist[k], watch(f) { seen.add(f); },
    act(name, arg) { const no = acts[name](arg); step(0.01); say(); return no || null; }, reset() { reset(); say(); },
    tick(dt) { since += dt; const rec = since >= 1; if (rec) since -= 1; step(dt, rec); say(); },
    /* The value as a product sees it: null when Pulse is not connected to that system. */
    read: (k) => s.plugged[SIGNALS[k][0]] ? SIGNALS[k][4](s) : null,
    say(k) { const [src, , unit, d, f] = SIGNALS[k]; if (!s.plugged[src]) return 'No reading'; return `${f(s).toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/, ',').replace(/^-0$/, '0')}${unit && ' ' + unit}`; },
    usable: () => Object.keys(SIGNALS).filter((k) => s.plugged[SIGNALS[k][0]]).length,
  };
}

/* What Watch says about each finding. */
export const ADVICE = {
  exhaust: { title: 'Unit 7 exhaust is higher than the other units', where: 'Main engine', sig: 'u7', vs: 'mean', limit: (s) => mean(s) + 25, why: 'Unit 7 has moved away from the other units at the same load. The fuel setting has not changed, which points to its exhaust valve.', show: ['u7', 'mean', 'load'],
    steps: ['Compare unit 7 with the other units at this load.', 'Check the fuel index on unit 7.', 'Plan to inspect the exhaust valve at the next stop.'] },
  filter: { title: 'Main engine lube oil filter is blocking', where: 'Main engine', sig: 'dp', limit: () => 0.5, why: 'The pressure drop across the filter is rising while oil pressure to the engine falls.', show: ['dp', 'lo', 'rpm'],
    steps: ['Confirm the pressure drop on the local gauge.', 'Change over to the clean filter.', 'Take an oil sample and look at what the filter caught.'] },
  turbo: { title: 'Turbocharger is running slower than normal for this load', where: 'Main engine', sig: 'tc', limit: (s) => normalTurbo(s) * 0.95, low: true, why: 'It turned faster than this at the same load when the engine was healthy, which points to fouling.', show: ['tc', 'load', 'mean'],
    steps: ['Compare the speed with the log at this load.', 'Listen and feel for unusual noise or vibration.', 'Plan a turbine wash as the maker describes.'] },
};
