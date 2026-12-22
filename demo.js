/* The demo request form. It checks the answers but has nowhere to send them yet: replace the last line of submit when it does. */
const form = document.querySelector('#demo-form'), note = document.querySelector('#form-note');
const PRODUCTS = { pulse: 'MarineSense Pulse', watch: 'MarineSense Watch', twin: 'MarineSense Twin', brain: 'MarineSense Brain' };
const chosen = (new URLSearchParams(location.search).get('with') || '').split(',').filter((k) => Object.hasOwn(PRODUCTS, k)).map((k) => PRODUCTS[k]);
if (chosen.length) form.notes.value = 'I am interested in: ' + chosen.join(', ') + '.';

const bad = (el) => !el.value.trim() || (el.type === 'email' && el.validity.typeMismatch);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const wrong = [...form.querySelectorAll('[required]')].filter((el) => { const b = bad(el); el.setAttribute('aria-invalid', b); return b; });
  note.classList.toggle('bad', wrong.length > 0);
  if (wrong.length) { note.textContent = 'Please check: ' + wrong.map((el) => el.labels[0].textContent.toLowerCase()).join(', ') + '.'; wrong[0].focus(); return; }
  note.textContent = 'Your answers are complete, but this preview cannot send requests yet. Nothing was submitted.';
});
