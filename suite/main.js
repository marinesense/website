const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const steps = $$('.step'), links = $$('.top nav a'), top_ = $('.top'), after = $('.after'), tags = $$('.tag');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let ship = null, planted = false, current = -1;

/* Where the page is, as a number: 2 is the third scene held still, 2.5 is halfway to the fourth. */
function position() {
  const y = innerHeight / 2;
  let i = steps.findIndex((s) => s.getBoundingClientRect().bottom > y);
  if (i < 0) i = steps.length - 1;
  const r = steps[i].getBoundingClientRect(), t = (y - r.top) / r.height, edge = 0.28;
  const ease = (x) => x * x * (3 - 2 * x);
  if (t < edge && i > 0) return i - 1 + ease(0.5 + Math.max(0, t) / edge / 2);
  if (t > 1 - edge && i < steps.length - 1) return i + ease((t - 1 + edge) / edge / 2);
  return i;
}

function showFault() {
  const on = current === 4 ? planted : true; // the simulator starts healthy; the other scenes show the finding
  ship?.setFault(planted);
  $('#sim-value').textContent = planted ? '438 °C' : '400 °C';
  $('#sim-value').classList.toggle('hot', planted);
  $('#plant').textContent = planted ? 'Clear the fault' : 'Plant the fault';
  const b = $('.tag.fault b'); b.textContent = on ? b.dataset.fault : b.dataset.ok; b.parentElement.classList.toggle('hot', on);
}

function onScroll() {
  const s = position(), i = Math.round(s), end = after.getBoundingClientRect().top;
  ship?.setStep(s); ship?.setLive(end > 0);
  top_.classList.toggle('solid', end < 70);
  if (i === current) return;
  current = i;
  links.forEach((a) => a.hash === '#' + steps[i].id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  showFault();
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);

$('#plant').addEventListener('click', () => { planted = !planted; showFault(); });

/* Packages */
const boxes = $$('.picks input');
const NAMES = {
  '': ['Nothing chosen yet', 'Pick a product to start.'],
  'connect': ['Signals only', 'One read-only stream of the ship’s signals, for systems you already run.'],
  'crew': ['Crew app on its own', 'Manuals, maintenance and logs. Add Connect to see live signals.'],
  'llm': ['Offline answers', 'Questions answered from the ship’s manuals. Add Connect to include live readings.'],
  'sim': ['Training ashore', 'The simulated engine room, for crews, yards and test teams.'],
  'connect crew': ['Live watch', 'Signals from the ship’s systems, with advisories and logs for the crew.'],
  'connect llm': ['Answers with live data', 'The model reads the ship’s signals alongside its manuals.'],
  'crew llm': ['Paperwork and answers', 'Manuals, maintenance and offline answers. Add Connect for live signals.'],
  'connect sim': ['Integration bench', 'Test the signal path against a simulated ship before going aboard.'],
  'crew sim': ['Crew training', 'Practise on a simulated ship with the app used on board.'],
  'llm sim': ['Model test bench', 'Ask the model about faults planted in the simulator.'],
  'connect crew llm': ['Full onboard set', 'Signals, advisories and offline answers, all on the ship.'],
  'connect crew sim': ['Live watch with training', 'The onboard app, plus a simulated ship to practise on.'],
  'connect llm sim': ['Answers, tested ashore', 'The model with live signals, proven first in the simulator.'],
  'crew llm sim': ['Training with answers', 'The crew app and the model, both working on a simulated ship.'],
  'connect crew llm sim': ['The complete suite', 'Everything on board, plus the simulator for training and testing.'],
};
function choose() {
  const on = new Set(boxes.filter((b) => b.checked).map((b) => b.value));
  const [name, text] = NAMES[[...on].join(' ')];
  $('#pack-name').textContent = name; $('#pack-text').textContent = text;
  tags.forEach((t) => { if (t.dataset.product) t.dataset.off = on.has(t.dataset.product) ? '' : '1'; });
  ship?.setPackage(on);
}
boxes.forEach((b) => b.addEventListener('change', choose));

/* Tags follow points on the ship, and hide when they would leave the screen or sit under the words. */
const tagInfo = tags.map((el) => ({ el, at: el.dataset.at, on: el.dataset.on.split(' ').map(Number) }));
function placeTags(step, project) {
  const wide = innerWidth > 900, placed = [];
  const panel = steps[Math.round(step)].querySelector('.copy').getBoundingClientRect();
  for (const { el, at, on } of tagInfo) {
    let show = on.some((n) => Math.abs(step - n) < 0.2) && !el.dataset.off;
    if (show) {
      const [x, y] = project(at), w = el.offsetWidth, h = el.offsetHeight;
      const left = Math.min(innerWidth - w - 8, Math.max(8, x - w / 2)); let up = y - h - 10;
      // Step upwards past any tag already placed.
      for (let n = 0; n < 6; n++) { const hit = placed.find((q) => left < q[2] + 6 && left + w > q[0] - 6 && up < q[3] + 4 && up + h > q[1] - 4); if (!hit) break; up = hit[1] - h - 5; }
      show = x > 0 && x < innerWidth && up > 64 && (wide ? left > panel.right + 8 : up + h < panel.top - 4);
      if (show) { placed.push([left, up, left + w, up + h]); el.style.transform = `translate(${left.toFixed(1)}px, ${up.toFixed(1)}px)`; }
    }
    el.classList.toggle('on', show);
  }
}

choose(); onScroll();
try {
  const { createScene } = await import('./scene.js');
  ship = await createScene($('#ship'), { onFrame: placeTags, reduced: () => motion.matches });
  motion.addEventListener('change', () => ship.refresh());
  current = -1; choose(); onScroll();
} catch (error) {
  // No picture: the words and the package picker still work on a plain background.
  console.warn('The ship could not be drawn.', error);
  $('.stage').hidden = true; document.body.classList.add('no-ship');
}
