/* The four playable miniatures on the products page. Each is a small window modelled on the real app, and all four read
   the same simulated ship (plant.js). A Try button opens one in a popup, which locks the page behind it, and the open one is redrawn twice a second. */
import { createPlant, SIGNALS, SOURCES, FAULTS, LEVER, ADVICE, HISTORY, mean } from './plant.js';
import { answer, DOCS, SUGGEST } from './ask.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clock = (ms, sec = true) => new Date(ms).toLocaleTimeString('en-GB', sec ? {} : { hour: '2-digit', minute: '2-digit' });

/* Makes el look like html while keeping its elements, so a press, the focus and any running animation survive a redraw. */
function morph(el, html) {
  const t = document.createElement('template'); t.innerHTML = html; sync(el, t.content);
}
function sync(a, b) {
  const from = [...a.childNodes], to = [...b.childNodes];
  to.forEach((n, i) => {
    const o = from[i]; if (!o) return a.append(n);
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (n.dataset?.key ?? '') !== (o.dataset?.key ?? '')) return o.replaceWith(n);
    if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; }
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
    for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    sync(o, n);
  });
  from.slice(to.length).forEach((n) => n.remove());
}

/* A line of a signal's last four minutes. The scale never zooms in so far that a healthy wobble looks like trouble. */
function scale(list, extra = []) {
  const v = list.flat().map((p) => p[1]).filter((x) => x !== null).concat(extra); if (!v.length) return [0, 1];
  const lo = Math.min(...v), hi = Math.max(...v), span = Math.max(hi - lo, Math.abs(hi) * 0.05, 0.4) * 1.25, mid = (hi + lo) / 2; return [mid - span / 2, mid + span / 2];
}
function line(points, [lo, hi], h) {
  let d = '', pen = false; const shift = HISTORY - points.length;
  points.forEach(([, v], i) => { if (v === null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${((i + shift) / (HISTORY - 1) * 300).toFixed(1)} ${(h - (v - lo) / (hi - lo) * h).toFixed(1)}`; pen = true; }); return d;
}

export function mount(steps, { onFault, reduced }) {
  const plant = createPlant(), views = {}; let open = null;
  const ui = { sig: 'u7', refused: 0, tab: 'signals', watch: 'u7', adv: null, logs: 'readings', find: '', changed: false, row: null, unit: 6, eq: 'me', msg: '', bad: false, confirm: null, turns: [], busy: false, page: null, hover: null };
  const h = plant.history;

  const spark = (k) => { const p = h(k); return `<svg class="sp" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true"><path d="${line(p, scale([p]), 30)}"/></svg>`; };
  function chart(k, { vs, limit, mark, tall = 110 } = {}) {
    const p = h(k), q = vs && h(vs), lists = q ? [p, q] : [p], sc = scale(lists, limit == null ? [] : [limit]), y = (v) => tall - (v - sc[0]) / (sc[1] - sc[0]) * tall, unit = SIGNALS[k][2], d = sc[1] - sc[0] < 3 ? 2 : 0;
    const i = ui.hover == null ? -1 : Math.min(p.length - 1, Math.round(ui.hover * (p.length - 1))), at = p[i];
    const x = mark && p.length ? (mark - p[0][0]) / (p[p.length - 1][0] - p[0][0]) * 300 : -1;
    return `<figure class="ch-box"><div class="ch-read"><b>${esc(SIGNALS[k][1])}</b><span>${at ? `${clock(at[0])} · ${at[1] === null ? 'No reading' : at[1].toFixed(SIGNALS[k][3]) + ' ' + unit}` : plant.say(k)}</span></div>
      <div class="ch-plot" data-hover><svg viewBox="0 0 300 ${tall}" preserveAspectRatio="none" role="img" aria-label="${esc(SIGNALS[k][1])} over the last four minutes, now ${plant.say(k)}">${limit == null ? '' : `<path class="lim" d="M0 ${y(limit).toFixed(1)}H300"/>`}${x > 0 && x < 300 ? `<path class="mk" d="M${x.toFixed(1)} 0V${tall}"/>` : ''}${q ? `<path class="ln two" d="${line(q, sc, tall)}"/>` : ''}<path class="ln" d="${line(p, sc, tall)}"/>${at ? `<path class="cur" d="M${(ui.hover * 300).toFixed(1)} 0V${tall}"/>` : ''}</svg><i>${sc[1].toFixed(d)}</i><i>${sc[0].toFixed(d)}</i></div>
      <figcaption><span>4 min ago</span>${q ? `<span class="k2">${esc(SIGNALS[vs][1])}</span>` : ''}${limit == null ? '' : '<span class="k3">Advisory limit</span>'}${x > 0 && x < 300 ? '<span class="k4">Raised</span>' : ''}<span>Now</span></figcaption></figure>`;
  }
  const pill = () => { const n = plant.usable(), all = Object.keys(SIGNALS).length; return `<span class="pill${n < all ? ' low' : ''}"><i class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></i><b>${n}/${all}</b> signals</span>`; };
  const tab = (name, id, on, label) => `<button type="button" data-do="${name}" data-arg="${id}" aria-pressed="${on}">${label}</button>`;

  /* ---- Pulse: plug systems in and out, follow a signal, and find out that it cannot send ---- */
  function pulse() {
    const s = plant.s;
    return `<div class="pu"><div class="pu-src"><h3>Ship systems</h3>${Object.entries(SOURCES).map(([k, n]) => `<button type="button" class="plug" role="switch" aria-checked="${s.plugged[k]}" data-act="plug" data-arg="${k}"><span><b>${n}</b><small>${s.plugged[k] ? 'Connected' : 'Unplugged'}</small></span><i class="sw"></i><i class="cable" aria-hidden="true"></i></button>`).join('')}
        <div class="box"><button type="button" class="b" data-do="send">Try to send a command</button><p role="status">${ui.refused ? '<b>Not possible.</b> Pulse can only listen, so nothing was sent to the engine.' : 'Pulse listens to the ship. Can it also steer it?'}</p></div></div>
      <div class="pu-sig"><h3>One stream</h3><div class="list" tabindex="0" aria-label="Signals">${Object.keys(SIGNALS).map((k) => `<button type="button" class="sig${plant.read(k) === null ? ' off' : ''}" data-do="sig" data-arg="${k}" aria-pressed="${ui.sig === k}"><span>${SIGNALS[k][1]}</span>${spark(k)}<b>${plant.say(k)}</b></button>`).join('')}</div>
        ${chart(ui.sig, { tall: 80 })}</div></div>`;
  }

  /* ---- Watch: signals, advisories and logs ---- */
  const gauge = (k, max) => { const v = plant.read(k), t = v === null ? 0 : Math.min(1, v / max); return `<button type="button" class="gauge" data-do="watch" data-arg="${k}" aria-pressed="${ui.watch === k}"><svg viewBox="0 0 60 52" aria-hidden="true"><path pathLength="100" d="M12 48A25 25 0 1 1 48 48"/><path class="v" pathLength="100" stroke-dasharray="${(t * 100).toFixed(1)} 200" d="M12 48A25 25 0 1 1 48 48"/></svg><span>${SIGNALS[k][1]}<b>${plant.say(k)}</b></span></button>`; };
  function signals() {
    const s = plant.s, on = s.plugged.me, m = mean(s), u = ui.unit;
    return `<div class="gauges">${gauge('rpm', 125)}${gauge('load', 100)}${gauge('tc', 13000)}${gauge('lo', 4)}</div>
      <div class="two"><div class="card"><h3>Exhaust by unit</h3><div class="units">${s.ex.map((t, i) => `<button type="button" class="${on && t - m > 25 ? 'hot' : ''}" data-do="unit" data-arg="${i}" aria-pressed="${u === i}" aria-label="Unit ${i + 1}, ${on ? t.toFixed(0) + ' °C' : 'no reading'}"><i style="height:${on ? Math.max(3, Math.min(100, (t - 250) / 2.1)).toFixed(0) : 0}%"></i><span>${i + 1}</span></button>`).join('')}</div>
        <p class="say">${on ? `Unit ${u + 1}: <b>${s.ex[u].toFixed(0)} °C</b>, ${Math.abs(s.ex[u] - m).toFixed(0)} °C ${s.ex[u] >= m ? 'above' : 'below'} the mean of the others` : 'No reading. Pulse is unplugged from the main engine.'}</p></div>
      <div class="card">${chart(ui.watch, { vs: ui.watch === 'u7' ? 'mean' : null, tall: 92 })}</div></div>
      <div class="gens">${[0, 1].map((i) => { const g = s.dg[i], ok = s.plugged.dg; return `<div><i class="dot ${ok && g.closed ? 'ok' : ''}"></i><span>Generator ${i + 1}<small>${!ok ? 'No reading' : g.closed ? 'On the board' : g.state === 'STOPPED' ? 'Standby' : g.state === 'RUNNING' ? 'Running, breaker open' : 'Starting'}</small></span><b>${ok ? g.kw.toFixed(0) + ' kW' : '–'}</b></div>`; }).join('')}<div><i class="dot ${s.plugged.pur && s.pur.process ? 'ok' : ''}"></i><span>Fuel purifier<small>${!s.plugged.pur ? 'No reading' : s.pur.state[0] + s.pur.state.slice(1).toLowerCase()}</small></span><b>${s.plugged.pur ? s.pur.temp.toFixed(0) + ' °C' : '–'}</b></div></div>`;
  }
  const chosen = () => plant.s.advisories.find((a) => a.id === ui.adv) || plant.s.advisories.find((a) => !a.end) || plant.s.advisories[0];
  function advisories() {
    const s = plant.s, a = chosen(), item = (x) => `<button type="button" data-key="a${x.id}" data-do="adv" data-arg="${x.id}" aria-pressed="${x === a}"><i class="dot ${x.end ? 'ok' : 'warn'}"></i><span>${ADVICE[x.key].title}<small>${ADVICE[x.key].where} · ${clock(x.at, false)}</small></span></button>`;
    const now = s.advisories.filter((x) => !x.end), was = s.advisories.filter((x) => x.end).slice(0, 6);
    if (!a) return '<p class="none">No advisories. Plant a fault in Twin and one will be raised here.</p>';
    const d = ADVICE[a.key], left = d.steps.length - a.done;
    return `<div class="adv"><div class="adv-list" aria-label="Advisories"><h3>Needs attention <em>${now.length}</em></h3>${now.map(item).join('') || '<p class="none">Nothing now.</p>'}${was.length ? `<h3>Earlier <em>${was.length}</em></h3>${was.map(item).join('')}` : ''}</div>
      <div class="adv-one" data-key="d${a.id}"><p class="meta"><span class="tagg ${a.end ? 'ok' : ''}">${a.end ? 'Back to normal' : 'Watch'}</span> Raised ${clock(a.at)}${a.end ? `, settled ${clock(a.end)}` : ''}</p><h3>${d.title}</h3><p>${d.why}</p>
        <div class="chips">${d.show.map((k) => `<div><span>${SIGNALS[k][1]}</span><b>${plant.say(k)}</b></div>`).join('')}</div>
        ${chart(d.sig, { vs: d.vs, limit: s.me === 'RUNNING' || a.key === 'filter' ? d.limit(s) : null, mark: a.at, tall: 84 })}
        <h4>What to do <span>${a.done} of ${d.steps.length} done</span></h4><ol>${d.steps.map((t, i) => `<li class="${i < a.done ? 'done' : i === a.done ? 'next' : ''}"><span>${t}</span>${i === a.done && !a.end ? '<button type="button" class="b y" data-do="done">Done</button>' : ''}</li>`).join('')}</ol>
        ${!left && !a.end ? '<p class="say" role="status">Every step is done, but the reading is still off. It stays open until the reading settles. <button type="button" class="lk" data-do="go" data-arg="twin">Clear the fault in Twin</button></p>' : ''}${a.end ? '<p class="say" role="status">The reading has settled, so this advisory closed itself.</p>' : ''}</div></div>`;
  }
  function moved(k) { const v = h(k).map((p) => p[1]).filter((x) => x !== null), hi = Math.max(...v), lo = Math.min(...v); return v.length && (hi - lo > Math.max(Math.abs(hi) * 0.04, 0.3)) || h(k).some((p) => p[1] === null); }
  function logs() {
    const words = ui.find.toLowerCase().split(/\s+/).filter(Boolean), hit = (t) => words.every((w) => t.toLowerCase().includes(w));
    const rows = Object.keys(SIGNALS).filter((k) => hit(`${SIGNALS[k][1]} ${SOURCES[SIGNALS[k][0]]}`) && (!ui.changed || moved(k))), ev = plant.s.log.filter((l) => hit(l.text));
    return ui.logs === 'readings' ? `<div class="log">${rows.map((k) => `<div data-key="${k}"><button type="button" class="sig${plant.read(k) === null ? ' off' : ''}" data-do="row" data-arg="${k}" aria-expanded="${ui.row === k}"><span>${SIGNALS[k][1]}<small>${SOURCES[SIGNALS[k][0]]}</small></span>${spark(k)}<b>${plant.say(k)}</b></button>${ui.row === k ? chart(k, { tall: 90 }) : ''}</div>`).join('') || '<p class="none">Nothing matches.</p>'}</div>`
      : `<ul class="events">${ev.map((l) => `<li data-key="${l.at}${esc(l.text)}"><time>${clock(l.at)}</time><i class="dot ${{ alarm: 'bad', advisory: 'warn', ok: 'ok' }[l.kind] || ''}"></i><span>${esc(l.text)}</span></li>`).join('') || '<li class="none">Nothing matches.</li>'}</ul>`;
  }

  /* ---- Twin: the engine room in 3D, its controls and an instructor ---- */
  const S = 18, iso = (x, y, z = 0) => [(230 + (x - y) * 0.866 * S).toFixed(1), (78 + (x + y) * 0.62 * S - z * S).toFixed(1)].join();
  const face = (c, ...p) => `<polygon class="${c}" points="${p.join(' ')}"/>`;
  const block = (x, y, w, d, t, z = 0) => face('tp', iso(x, y, z + t), iso(x + w, y, z + t), iso(x + w, y + d, z + t), iso(x, y + d, z + t)) + face('lf', iso(x, y + d, z + t), iso(x + w, y + d, z + t), iso(x + w, y + d, z), iso(x, y + d, z)) + face('rt', iso(x + w, y, z + t), iso(x + w, y + d, z + t), iso(x + w, y + d, z), iso(x + w, y, z));
  const run = (c, ...p) => `<polyline class="pipe ${c}" points="${p.map((q) => iso(...q)).join(' ')}"/>`;
  const GRID = Array.from({ length: 8 }, (_, i) => `<path d="M${iso(i * 2, 0)}L${iso(i * 2, 14)}M${iso(0, i * 2)}L${iso(14, i * 2)}"/>`).join('');
  function room() {
    const s = plant.s, me = s.me === 'RUNNING' || s.me === 'STARTING', mach = (id, on, shape, bad) => `<g class="mach${on ? ' on' : ''}${ui.eq === id ? ' sel' : ''}${bad ? ' bad' : ''}" data-do="eq" data-arg="${id}">${shape}</g>`;
    const label = (x, y, z, id, name, text, on) => { const [a, b] = iso(x, y, z).split(','); return `<button type="button" class="lab${on ? ' on' : ''}" style="left:${(a / 4.6).toFixed(1)}%;top:${(b / 4.1).toFixed(1)}%" data-do="eq" data-arg="${id}" aria-pressed="${ui.eq === id}"><b>${name}</b> ${text}</button>`; };
    return `<div class="room"><svg viewBox="0 0 460 410" aria-hidden="true">${face('floor', iso(0, 0), iso(14, 0), iso(14, 14), iso(0, 14))}<g class="grid">${GRID}</g>
      ${run('el' + (s.dg[0].closed && s.powered ? ' on' : ''), [2.9, 1.8], [7, 1.8])}${run('el' + (s.dg[1].closed && s.powered ? ' on' : ''), [2.9, 6.2], [4.6, 6.2], [4.6, 1.8], [7, 1.8])}${run('el' + (s.powered ? ' on' : ''), [8.6, 1.8], [12, 1.8], [12, 3.6])}${run('fu' + (s.pur.process ? ' on' : ''), [12, 5.2], [12, 9.6])}
      ${mach('dg', s.dg[0].state === 'RUNNING', block(0.3, 1, 2.6, 1.6, 1.4))}<g class="mach${s.powered ? ' on' : ''}" data-do="eq" data-arg="dg">${block(6, 1.2, 3.2, 0.9, 2.6)}</g>${mach('dg', s.dg[1].state === 'RUNNING', block(0.3, 5.4, 2.6, 1.6, 1.4))}${mach('pur', s.pur.process, block(11.1, 3.6, 1.7, 1.7, 0.8) + block(11.5, 4, 0.9, 0.9, 1, 0.8))}
      ${mach('me', me, run('shaft' + (s.rpm > 1 ? ' on' : ''), [3.6, 11, 0.8], [0.3, 11, 0.8]) + block(3.6, 9.6, 9.4, 2.8, 2.2) + s.ex.map((t, i) => `<g class="${me && t - mean(s) > 25 ? 'hotu' : ''}">${block(3.95 + i * 1.1, 10.4, 0.75, 1.2, 0.8, 2.2)}</g>`).join(''), s.me === 'TRIPPED')}
      </svg>${label(1.6, 1.8, 2, 'dg', 'Gen 1', s.dg[0].closed ? s.dg[0].kw.toFixed(0) + ' kW' : s.dg[0].state.toLowerCase(), s.dg[0].closed)}${label(1.6, 6.2, 2, 'dg', 'Gen 2', s.dg[1].closed ? s.dg[1].kw.toFixed(0) + ' kW' : s.dg[1].state.toLowerCase(), s.dg[1].closed)}${label(7.6, 1.6, 3, 'dg', 'Board', s.volt.toFixed(0) + ' V', s.powered)}${label(12, 4.4, 2.3, 'pur', 'Purifier', s.pur.state.toLowerCase(), s.pur.process)}${label(6.8, 11, 4.4, 'me', 'Main engine', s.me === 'RUNNING' ? s.rpm.toFixed(0) + ' rpm' : s.me.toLowerCase(), me)}</div>`;
  }
  const key = (label, act, arg, on, cls = '') => `<button type="button" class="b ${cls}${on ? ' lit' : ''}" ${on === undefined ? '' : `aria-pressed="${!!on}"`} data-act="${act}"${arg === undefined ? '' : ` data-arg="${arg}"`}>${label}</button>`;
  const vals = (list) => `<dl>${list.map(([a, b, hot]) => `<div><dt>${a}</dt><dd${hot ? ' class="hot"' : ''}>${b}</dd></div>`).join('')}</dl>`;
  const val = (k) => { const [, , unit, d, f] = SIGNALS[k]; return `${f(plant.s).toFixed(d)} ${unit}`; }; // Twin is the ship itself, so it reads without Pulse
  function controls() {
    const s = plant.s, p = s.pur;
    if (ui.eq === 'me') return `<h3>Main engine <em${s.me === 'TRIPPED' ? ' class="off"' : ''}>${s.me}</em></h3><div class="keys">${key('Start', 'start', undefined, s.me === 'RUNNING' || s.me === 'STARTING', 'go')}${key('Stop', 'stop', undefined, s.me === 'STOPPED')}${key('Reset trip', 'resetTrip', undefined, undefined, s.me === 'TRIPPED' ? 'y' : '')}</div>
      <h4>Lever, ahead</h4><div class="keys lever">${LEVER.map(([n, v]) => key(n, 'lever', v, s.lever === v)).join('')}</div>${vals([['Speed', val('rpm')], ['Load', val('load')], ['Unit 7 exhaust', val('u7'), s.ex[6] - mean(s) > 25], ['Other units', val('mean')], ['Lube oil', val('lo'), s.lo < 2.4], ['Turbocharger', val('tc')]])}
      ${s.me === 'RUNNING' ? '' : `<h4>Start checks</h4><ul class="checks">${plant.checks().map((c) => `<li class="${c.ok ? 'ok' : ''}">${c.text}</li>`).join('')}</ul>`}`;
    if (ui.eq === 'dg') return `<h3>Generators <em${s.powered ? '' : ' class="off"'}>${s.powered ? `${s.volt.toFixed(0)} V, ${s.hz.toFixed(1)} Hz` : 'BLACKOUT'}</em></h3>${s.dg.map((g, i) => `<h4>Generator ${i + 1} <span>${g.state.toLowerCase()}, ${g.kw.toFixed(0)} kW</span></h4><div class="keys four">${key('Start', 'dgStart', i, g.state !== 'STOPPED', 'go')}${key('Stop', 'dgStop', i, g.state === 'STOPPED')}${key('Close breaker', 'close', i, g.closed, 'go')}${key('Open breaker', 'open', i, !g.closed)}</div>`).join('')}<p class="hint">Try running the ship on Generator 2 alone, without losing power.</p>`;
    if (ui.eq === 'pur') return `<h3>Fuel purifier <em>${p.state}</em></h3><p class="hint">Bring it up in order.</p><ol class="seq">${[['Feed pump', 'pump', p.pump, p.pump ? 'on' : 'off'], ['Heating', 'heat', p.heat, `${p.temp.toFixed(0)} °C, needs 95`], ['Bowl motor', 'motor', p.motor, `${(p.bowl * 100).toFixed(0)} % speed`], ['Separate', 'process', p.process, p.process ? 'cleaning fuel' : 'waiting']].map(([n, a, on, t]) => `<li><span>${n}<small>${t}</small></span><button type="button" class="b sww${on ? ' lit go' : ''}" role="switch" aria-checked="${on}" aria-label="${n}" data-act="${a}">${on ? 'On' : 'Off'}</button></li>`).join('')}</ol>`;
    return `<h3>Instructor <em>${Object.values(s.faults).filter(Boolean).length} planted</em></h3><p class="hint">Plant a fault, then look for it in Watch.</p><ol class="seq">${Object.entries(FAULTS).map(([k, [n, t]]) => `<li><span>${n}<small>${t}</small></span><button type="button" class="b sww${s.faults[k] ? ' lit hot' : ''}" role="switch" aria-checked="${s.faults[k]}" aria-label="${n}" data-act="fault" data-arg="${k}">${s.faults[k] ? 'Clear' : 'Plant'}</button></li>`).join('')}</ol><div class="keys"><button type="button" class="b" data-do="go" data-arg="watch">See it in Watch</button><button type="button" class="b" data-do="reset">Reset the ship</button></div>`;
  }
  function twin() {
    const s = plant.s, up = s.alarms.filter((a) => !a.end), al = up[up.length - 1];
    return `<div class="tw">${al ? `<p class="alarm" role="alert"><b>ALARM</b> ${al.text}${up.length > 1 ? `, and ${up.length - 1} more` : ''}</p>` : ''}${room()}<div class="desk"><div class="tabs">${[['me', 'Engine'], ['dg', 'Power'], ['pur', 'Purifier'], ['ins', 'Faults']].map(([k, n]) => tab('eq', k, ui.eq === k, n)).join('')}</div>
      ${ui.confirm ? `<div class="ask-ok" role="alertdialog" aria-label="Confirm"><p>${ui.confirm.text}</p><button type="button" class="b hot lit" data-do="yes">Open it</button><button type="button" class="b" data-do="no">Cancel</button></div>` : `<p class="msg${ui.bad ? ' bad' : ''}" role="status">${ui.msg || 'Press a control. The room answers.'}</p>`}<div class="panel" data-key="${ui.eq}">${controls()}</div></div></div>`;
  }

  /* ---- Brain: Ask MarineSense, answering from this ship and a small shelf of example manuals ---- */
  function brain() {
    if (ui.page) { const d = DOCS[ui.page.doc]; return `<div class="page"><button type="button" class="b" data-do="back">Back to the answer</button><article><p class="meta">${d.manual} · page ${d.page}</p><h3>${d.title}</h3>${d.text.map((t, i) => `<p>${i === ui.page.n ? `<mark>${t}</mark>` : t}</p>`).join('')}<p class="fine">An example page written for this website, not a maker’s manual.</p></article></div>`; }
    const turn = (t, i) => { let left = t.shown; const parts = t.a ? t.a.lines.map((l) => { const w = l.text.split(' '), n = Math.max(0, Math.min(w.length, left)); left -= w.length; return n ? `<${l.step ? 'li' : 'p'}${l.warn ? ' class="warn"' : ''}>${esc(w.slice(0, n).join(' '))}${n === w.length && l.cite ? ` <button type="button" class="cite" data-do="page" data-arg="${l.cite.join()}" aria-label="Open ${DOCS[l.cite[0]].manual}, page ${DOCS[l.cite[0]].page}">p.${DOCS[l.cite[0]].page}</button>` : ''}</${l.step ? 'li' : 'p'}>` : ''; }) : [];
      const joined = parts.join('').replace(/(<li.*<\/li>)/s, '<ol>$1</ol>'), full = t.a && left >= 0;
      return `<div class="turn" data-key="t${i}"><p class="q">${esc(t.q)}</p>${t.a ? `<div class="a">${joined}${full && t.a.live?.length ? `<div class="chips">${t.a.live.map((k) => `<div><span>${SIGNALS[k][1]}</span><b>${plant.say(k)}</b></div>`).join('')}</div>` : ''}${full && t.a.plot ? chart(t.a.plot, { vs: t.a.plot === 'u7' ? 'mean' : null, tall: 80 }) : ''}${full ? `<p class="src">${[...new Set(t.a.lines.filter((l) => l.cite).map((l) => l.cite[0]))].map((k) => `<button type="button" data-do="page" data-arg="${k}">${DOCS[k].manual}, p.${DOCS[k].page}</button>`).join('')}${t.a.live?.length || t.a.plot ? '<span>Live readings from Pulse</span>' : ''}</p>` : ''}</div>` : '<p class="a wait"><i></i><i></i><i></i> Reading the ship and the manuals…</p>'}</div>`; };
    return ui.turns.length ? ui.turns.map(turn).join('') : '<div class="hello"><i class="orb"></i><h3>Good watch, Chief Engineer.</h3><p>Ask about this ship, its machinery or its manuals. I answer from the pages on board and show you which one I used. I will not guess.</p></div>';
  }
  const later = () => ui.turns.some((t) => t.a) ? SUGGEST(plant).filter((q) => !ui.turns.some((t) => t.q === q)) : SUGGEST(plant);
  let speaking = 0;
  function ask(q) {
    q = q.trim().slice(0, 200); if (!q || ui.busy) return; const t = { q, a: null, shown: 0 }; ui.turns.push(t); ui.busy = true; ui.page = null; draw(); foot();
    setTimeout(() => {
      t.a = answer(q, plant); const total = t.a.lines.reduce((n, l) => n + l.text.split(' ').length, 0); ui.busy = false;
      const end = () => { clearInterval(speaking); t.shown = total; draw(); foot(); views.brain.querySelector('.sr').textContent = t.a.lines.map((l) => l.text).join(' '); };
      if (reduced()) return end(); clearInterval(speaking); t.shown = 1; speaking = setInterval(() => { t.shown += 2; if (t.shown >= total) end(); else { draw(); foot(); } }, 45);
    }, reduced() ? 0 : 900);
  }
  function foot() { const b = views.brain.querySelector('.body'), last = b.querySelector('.turn:last-child'); if (last) b.scrollTop = Math.min(b.scrollHeight, last.offsetTop - 12); }

  /* ---- The popup. A modal dialog, so nothing behind it can be pressed, focused or scrolled. ---- */
  const sheet = document.createElement('dialog'); sheet.className = 'sheet'; sheet.tabIndex = -1; document.body.append(sheet);
  const DRAW = { pulse, watch: () => ({ signals, advisories, logs })[ui.tab](), twin, brain };
  const icon = (k) => `<img src="icons/${k}.svg" width="28" height="28" alt="">`;
  for (const [k, Name] of [['pulse', 'Pulse'], ['watch', 'Watch'], ['twin', 'Twin'], ['brain', 'Brain']]) {
    const v = document.createElement('section'); v.className = `play ${k}-app`; v.hidden = true;
    v.innerHTML = `<header>${icon(k)}<b class="nm">${Name}</b><div class="mid"></div><div class="end"></div><button type="button" class="b shut" data-do="shut">Close</button></header>
      ${k === 'watch' ? '<div class="tools" hidden><div class="seg"></div><input type="search" placeholder="Search the log" aria-label="Search the log"><label><input type="checkbox"> Changed only</label></div>' : ''}<div class="body"></div>
      ${k === 'brain' ? '<form><div class="sug"></div><div class="compose"><input type="text" maxlength="200" placeholder="Ask about the ship or its manuals" aria-label="Your question" autocomplete="off"><button class="b y">Ask</button></div><p class="fine">A small example with prepared answers. The real Brain reads the manuals on board.</p></form><p class="sr" role="status"></p>' : ''}`;
    views[k] = v; sheet.append(v);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn try'; b.textContent = `Try ${Name}`; b.addEventListener('click', () => show(k)); steps.find((s) => s.id === k).querySelector('.acts').prepend(b);
  }
  function draw(k = open) {
    const v = views[k]; if (!v) return; const mid = v.querySelector('.mid'), end = v.querySelector('.end'), n = plant.s.advisories.filter((a) => !a.end).length;
    morph(v.querySelector('.body'), DRAW[k]());
    if (k === 'watch') {
      morph(mid, `<div class="tabs">${tab('tab', 'signals', ui.tab === 'signals', 'Signals')}${tab('tab', 'advisories', ui.tab === 'advisories', `Advisories${n ? ` <em>${n}</em>` : ''}`)}${tab('tab', 'logs', ui.tab === 'logs', 'Logs')}</div>`);
      v.querySelector('.tools').hidden = ui.tab !== 'logs'; morph(v.querySelector('.seg'), tab('logs', 'readings', ui.logs === 'readings', 'Readings') + tab('logs', 'events', ui.logs === 'events', 'Events')); v.querySelector('.tools label').hidden = ui.logs !== 'readings';
    }
    if (k === 'brain') { const list = later().slice(0, 3); morph(v.querySelector('.sug'), list.map((q) => `<button type="button" data-do="ask" data-arg="${esc(q)}">${esc(q)}</button>`).join('')); }
    morph(end, k === 'twin' ? '<span class="pill">Simulated</span>' : k === 'brain' ? `<span class="pill">${new Set(Object.values(DOCS).map((d) => d.manual)).size} manuals, ${plant.usable()} signals</span>` : pill());
  }
  const top = (v) => { v.querySelector('.body').scrollTop = 0; };
  const go = (k) => { document.getElementById(k).scrollIntoView({ block: 'center' }); show(k); }; // the page follows, so closing leaves you at the same product
  const doing = {
    sig: (a) => { ui.sig = a; }, send: () => { ui.refused++; }, tab: (a, v) => { ui.tab = a; top(v); }, watch: (a) => { ui.watch = a; }, unit: (a) => { ui.unit = +a; if (a === '6') ui.watch = 'u7'; },
    adv: (a) => { ui.adv = +a; }, done: () => { const a = chosen(); a.done++; plant.s.log.unshift({ at: plant.s.now, text: `Step done: ${ADVICE[a.key].steps[a.done - 1].replace(/\.$/, '')}`, kind: 'note' }); }, logs: (a, v) => { ui.logs = a; top(v); }, row: (a) => { ui.row = ui.row === a ? null : a; },
    eq: (a) => { if (ui.eq !== a) { ui.msg = ''; ui.bad = false; } ui.eq = a; ui.confirm = null; }, yes: () => { const c = ui.confirm; ui.confirm = null; act('open', c.arg); }, no: () => { ui.confirm = null; ui.msg = 'Cancelled. Nothing changed.'; ui.bad = false; },
    reset: () => { plant.reset(); ui.msg = 'The ship is back where it started.'; ui.bad = false; ui.adv = null; }, go: (a) => { if (a === 'twin') ui.eq = 'ins'; if (a === 'watch') { ui.tab = 'advisories'; ui.adv = null; } go(a); },
    page: (a, v) => { const [doc, n] = a.split(','); ui.back = v.querySelector('.body').scrollTop; ui.page = { doc, n: +(n ?? -1) }; draw(); top(v); v.querySelector('.page .b').focus({ preventScroll: true }); }, back: (_, v) => { ui.page = null; draw(); v.querySelector('.body').scrollTop = ui.back; }, ask: (a) => ask(a), shut: () => shut(),
  };
  function act(name, arg) {
    const s = plant.s;
    if (name === 'open' && !ui.sure && s.dg[arg].closed && s.dg.filter((g) => g.closed).length === 1) { ui.confirm = { arg, text: `Generator ${+arg + 1} is the only supply. Opening its breaker will black out the ship.` }; ui.sure = true; return; }
    ui.sure = false; const no = plant.act(name, arg); ui.bad = !!no; ui.msg = no || `${s.log[0].text}.`;
  }
  function click(e) {
    const b = e.target.closest('[data-do], [data-act]'), v = e.target.closest('.play'); if (!b || !v) return;
    if (b.dataset.act) { if (b.dataset.act !== 'open') ui.sure = false; act(b.dataset.act, b.dataset.arg); } else { doing[b.dataset.do](b.dataset.arg, v); if (b.dataset.do === 'no' || b.dataset.do === 'eq') ui.sure = false; }
    draw(); onFault(plant.s.faults.exhaust);
  }
  Object.values(views).forEach((v) => {
    v.addEventListener('click', click);
    v.addEventListener('pointermove', (e) => { const p = e.target.closest?.('[data-hover]'); const was = ui.hover; if (p) { const r = p.getBoundingClientRect(); ui.hover = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); } else ui.hover = null; if (was !== ui.hover) draw(); });
    v.addEventListener('pointerleave', () => { if (ui.hover !== null) { ui.hover = null; draw(); } });
  });
  const [find, box] = views.watch.querySelectorAll('.tools input'); find.addEventListener('input', () => { ui.find = find.value; draw(); }); box.addEventListener('change', () => { ui.changed = box.checked; draw(); });
  views.brain.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const i = e.target.querySelector('input'); if (ui.busy) return; const q = i.value; i.value = ''; ask(q); });

  function show(k) {
    open = k; Object.entries(views).forEach(([n, v]) => { v.hidden = n !== k; }); sheet.setAttribute('aria-label', `MarineSense ${k[0].toUpperCase() + k.slice(1)} demo`); draw();
    if (!sheet.open) { document.documentElement.classList.add('held'); sheet.showModal(); } sheet.focus();
  }
  const shut = () => sheet.close();
  sheet.addEventListener('close', () => { document.documentElement.classList.remove('held'); document.querySelector(`#${open} .try`).focus({ preventScroll: true }); open = null; });

  let last = performance.now();
  setInterval(() => { const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now; if (document.hidden) return; plant.tick(dt); draw(); }, 500);
  onFault(plant.s.faults.exhaust);
}
