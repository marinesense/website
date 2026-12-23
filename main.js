const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
/* Runs both the story (index.html) and the products (products.html). Each has the parts it needs. */
const steps = $$('.step'), links = $$('.dock a'), top_ = $('.top'), after = $('.after'), tags = $$('.tag');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let ship = null, planted = false, current = -1;

/* Where the page is, as a number: 2 is the third scene held still, 2.5 is halfway to the fourth. A change starts well before the end of one
   part and finishes just inside the next, so a link to a part always lands on it at rest. */
function position() {
  const y = innerHeight / 2, OUT = 1.2 * innerHeight, IN = 0.45 * innerHeight;
  let i = steps.findIndex((s) => s.getBoundingClientRect().bottom > y);
  if (i < 0) i = steps.length - 1;
  const r = steps[i].getBoundingClientRect();
  if (i > 0 && y - r.top < IN) return i - 1 + (OUT + Math.max(0, y - r.top)) / (OUT + IN);
  if (i < steps.length - 1 && r.bottom - y < OUT) return i + (OUT - (r.bottom - y)) / (OUT + IN);
  return i;
}

/* The story: 0 is the ship, then signals, the twin, analytics, automation and the fleet. It rests on each before moving on. */
const intro = $('#intro'), parts = $$('.part'), rail = $$('.rail button'), LAST = parts.length - 1;
const reach = () => Math.max(1, intro.offsetHeight - innerHeight);
/* How much scrolling each change gets. The twin is the heart of the story, and automation goes through three levels. */
const LENGTHS = [1.7, 4, 2, 4, 1.7], TOTAL = LENGTHS.reduce((a, b) => a + b, 0), START = LENGTHS.reduce((a, n) => [...a, a[a.length - 1] + n], [0]);
function story() {
  const x = Math.min(1, Math.max(0, (scrollY - intro.offsetTop) / reach())) * TOTAL; let i = 0; while (i < LAST - 1 && x > START[i + 1]) i++;
  const n = LENGTHS[i], f = Math.min(1, Math.max(0, (x - START[i] - 0.2) / (n - 0.4))); return i + (n > 2 ? f : f * f * (3 - 2 * f));
}
let part = -1;
/* Headings arrive letter by letter, as if the signal were spelling them out. Screen readers get the plain words. */
/* On the products page the panels hold still too, and take turns in one place. */
const panels = intro ? [] : steps.map((s) => s.querySelector('.copy'));
panels.forEach((p) => p.classList.add('part')); if (panels.length) document.body.classList.add('live');
[...parts, ...panels].forEach((p) => p.querySelectorAll('h1, h2, .claim').forEach((h) => {
  const plain = h.textContent.trim().replace(/\s+/g, ' '), show = document.createElement('span'); let n = 0; show.setAttribute('aria-hidden', 'true');
  const spell = (from, to) => { for (const node of from.childNodes) {
    if (node.nodeType !== 3) { const same = node.cloneNode(false); to.append(same); spell(node, same); continue; }
    for (const bit of node.data.split(/(\s+)/)) { if (!bit.trim()) { to.append(bit); continue; } const word = document.createElement('span'); word.className = 'word'; for (const l of bit) { const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', n++); s.textContent = l; word.append(s); } to.append(word); }
  } };
  spell(h, show); const said = document.createElement('span'); said.className = 'sr'; said.textContent = plain; h.replaceChildren(said, show); h.classList.add('spelt');
}));
/* The signal starts as the dot in the opening button. */
const port = () => { const r = $('.part .btn .signal-dot').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const builds = $$('.flows li, .levels li'), ARRIVE = [0.45, 1.1, 2.4, 3.1, 4.5], partAt = (q) => ARRIVE.filter((a) => q >= a).length; // when each part's words arrive
function showPart(q) {
  document.body.classList.toggle('sent', q > 0.005);
  builds.forEach((b) => b.classList.toggle('on', q >= +b.dataset.from));
  const n = partAt(q); if (n === part) return; part = n;
  parts.forEach((p, i) => p.classList.toggle('on', i === n));
  rail.forEach((b, i) => { b.classList.toggle('past', i + 1 <= n); if (i + 1 === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
}
const fill = (q) => $('.rail').style.setProperty('--done', Math.max(0, (q - 0.5) / 4.5).toFixed(3)); // both rails have five stops
/* The buttons play the story to a stage, slowly enough to watch the ship change. Any touch, wheel or key hands the scroll back. */
let playing = 0;
const stop = () => { cancelAnimationFrame(playing); playing = 0; };
function goTo(n) {
  stop(); const from = scrollY, to = intro.offsetTop + (START[n] / TOTAL) * reach(), units = Math.abs(to - from) / reach() * TOTAL;
  if (motion.matches) return scrollTo({ top: to, behavior: 'instant' });
  const time = to > from ? 500 + units * 1900 : 900, t0 = performance.now(), tick = (now) => { const t = Math.min(1, Math.max(0, (now - t0) / time)), e = t < 0.1 ? t * t / 0.18 : t > 0.9 ? 1 - (1 - t) * (1 - t) / 0.18 : (t - 0.05) / 0.9; scrollTo({ top: from + (to - from) * e, behavior: 'instant' }); playing = t < 1 ? requestAnimationFrame(tick) : 0; };
  playing = requestAnimationFrame(tick);
}
for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(e, stop, { passive: true });
$$('button[data-part]').forEach((b) => b.addEventListener('click', () => goTo(+b.dataset.part)));
parts[0]?.addEventListener('focusin', () => { if (part > 0) goTo(0); });

function showFault() {
  if (intro) return;
  const on = planted; ship?.setFault(on);
  const b = $('.tag.fault b'); b.textContent = on ? b.dataset.fault : b.dataset.ok; b.parentElement.classList.toggle('hot', on);
}

function onScroll() {
  const s = position(), i = Math.round(s), end = after ? after.getBoundingClientRect().top : Infinity;
  if (intro) { const q = story(); showPart(q); fill(q); ship?.setStory(q); }
  else { fill(s); $('.dock').classList.toggle('away', end < innerHeight - 40); }
  ship?.setStep(s); ship?.setLive(end > 0);
  top_.classList.toggle('solid', end < 70);
  if (i === current) return;
  current = i; panels.forEach((p, n) => p.classList.toggle('on', n === i));
  links.forEach((a) => a.hash === '#' + steps[i].id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  showFault();
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);

/* Packages */
const boxes = $$('.picks input');
const NAMES = {
  '': ['Nothing chosen yet', 'Pick a product to start.'],
  'connect': ['Signals only', 'One read-only stream of the ship’s signals, for systems you already run.'],
  'crew': ['Watch on its own', 'Manuals, maintenance and logs. Add Pulse to see live signals.'],
  'llm': ['Offline answers', 'Questions answered from the ship’s manuals. Add Pulse to include live readings.'],
  'sim': ['Training ashore', 'The simulated engine room, for crews, yards and test teams.'],
  'connect crew': ['Live signals for the crew', 'Signals from the ship’s systems, with advisories and logs for the crew.'],
  'connect llm': ['Answers with live data', 'Brain reads the ship’s signals alongside its manuals.'],
  'crew llm': ['Paperwork and answers', 'Manuals, maintenance and offline answers. Add Pulse for live signals.'],
  'connect sim': ['Integration bench', 'Test the signal path against a simulated ship before going aboard.'],
  'crew sim': ['Crew training', 'Practise on a simulated ship with the app used on board.'],
  'llm sim': ['Answers, tested ashore', 'Ask Brain about faults planted in the simulated ship.'],
  'connect crew llm': ['Full onboard set', 'Signals, advisories and offline answers, all on the ship.'],
  'connect crew sim': ['Live signals, with training', 'The crew’s app, plus a simulated ship to practise on.'],
  'connect llm sim': ['Live answers, tested ashore', 'Brain with live signals, proven first on the simulated ship.'],
  'crew llm sim': ['Training with answers', 'Watch and Brain, both working on a simulated ship.'],
  'connect crew llm sim': ['The complete suite', 'Everything on board, plus the simulator for training and testing.'],
};
function choose() {
  if (intro) return;
  const on = new Set(boxes.filter((b) => b.checked).map((b) => b.value));
  const [name, text] = NAMES[[...on].sort().join(' ')];
  $('#pack-name').textContent = name; $('#pack-text').textContent = text;
  tags.forEach((t) => { if (t.dataset.product) t.dataset.off = on.has(t.dataset.product) ? '' : '1'; });
  $('#ask').href = 'demo.html' + (on.size ? '?with=' + [...on].map((k) => ({ connect: 'pulse', crew: 'watch', sim: 'twin', llm: 'brain' })[k]).join(',') : '');
  ship?.setPackage(on);
}
boxes.forEach((b) => b.addEventListener('change', choose));

/* Tags follow points on the ship, and hide when they would leave the screen or sit under the words. */
const tagInfo = tags.map((el) => ({ el, at: el.dataset.at, from: +el.dataset.from || 0, to: +el.dataset.to, below: 'below' in el.dataset, on: (el.dataset.on || '').split(' ').map(Number) }));
function placeTags(step, project, q) {
  if (!intro) q = -1;
  const wide = innerWidth > 900, placed = [];
  const panel = (q >= 0 ? parts[partAt(q)] : steps[Math.round(step)].querySelector('.copy')).getBoundingClientRect();
  for (const { el, at, on, from, to, below } of tagInfo) {
    let show = from ? q >= from && q < to : q < 0 && on.some((n) => Math.abs(step - n) < 0.2) && !el.dataset.off;
    if (show) {
      const [x, y] = project(at), w = el.offsetWidth, h = el.offsetHeight;
      const left = Math.min(innerWidth - w - 8, Math.max(8, x - w / 2)); let up = below ? y + 12 : y - h - 10;
      // Step upwards past any tag already placed.
      for (let n = 0; n < 6; n++) { const hit = placed.find((q) => left < q[2] + 6 && left + w > q[0] - 6 && up < q[3] + 4 && up + h > q[1] - 4); if (!hit) break; up = below ? hit[3] + 5 : hit[1] - h - 5; }
      show = x > 0 && x < innerWidth && up > 64 && (wide ? left > panel.right + 8 : up + h < panel.top - 4);
      if (show) { placed.push([left, up, left + w, up + h]); if (from) { el.style.setProperty('--x', `${Math.min(w - 6, Math.max(6, x - left)).toFixed(1)}px`); el.style.setProperty('--lead', `${Math.max(0, below ? up - y : y - up - h).toFixed(1)}px`); } el.style.transform = `translate(${left.toFixed(1)}px, ${up.toFixed(1)}px)`; }
    }
    el.classList.toggle('on', show);
  }
}

if (!intro) try { // the playable demos, each opened by its Try button; without them the words still stand
  const { mount } = await import('./play.js');
  mount(steps, { reduced: () => motion.matches, onFault: (on) => { if (on !== planted) { planted = on; showFault(); } } });
} catch (error) { console.warn('The playable windows could not start.', error); }
choose(); onScroll();
try {
  const { createScene } = await import('./scene.js?v=3');
  ship = await createScene($('#ship'), $('#dots'), $('#twin-view'), { line: $('#line'), port: intro && port, onFrame: placeTags, reduced: () => motion.matches, names: intro ? ['ship', 'crew', 'engine', 'mind'] : ['ship', 'engine', 'mind', 'crew', 'twin'] });
  motion.addEventListener('change', () => ship.refresh());
  current = -1; choose(); onScroll();
} catch (error) {
  // No picture: the words and the package picker still work on a plain background.
  console.warn('The ship could not be drawn.', error);
  $('.stage').hidden = true; document.body.classList.add('no-ship'); document.body.classList.remove('live');
}
