/* The demo request form. It sends to the inbox of our CRM, where each request becomes a lead (everything-deploy, server/requests.mjs). */
const INBOX = ['127.0.0.1', 'localhost'].includes(location.hostname) ? 'http://127.0.0.1:4174/api/demo-request' : 'https://crm.marinesense.in/api/demo-request';
const form = document.querySelector('#demo-form'), note = document.querySelector('#form-note');
const PRODUCTS = { pulse: 'MarineSense Pulse', watch: 'MarineSense Watch', twin: 'MarineSense Twin', brain: 'MarineSense Brain' };
const chosen = (new URLSearchParams(location.search).get('with') || '').split(',').filter((k) => Object.hasOwn(PRODUCTS, k)).map((k) => PRODUCTS[k]);
if (chosen.length) form.notes.value = 'I am interested in: ' + chosen.join(', ') + '.';

const bad = (el) => !el.value.trim() || (el.type === 'email' && el.validity.typeMismatch);
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const wrong = [...form.querySelectorAll('[required]')].filter((el) => { const b = bad(el); el.setAttribute('aria-invalid', b); return b; });
  note.classList.toggle('bad', wrong.length > 0);
  if (wrong.length) { note.textContent = 'Please check: ' + wrong.map((el) => el.labels[0].textContent.toLowerCase()).join(', ') + '.'; wrong[0].focus(); return; }
  const send = form.querySelector('[type="submit"]');
  if (send.disabled) return;
  send.disabled = true; note.textContent = 'Sending…';
  let status = 0;
  try {
    status = (await fetch(INBOX, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))), signal: AbortSignal.timeout(15000) })).status;
  } catch { /* no answer: said below */ }
  send.disabled = false;
  const sent = status === 200;
  note.classList.toggle('bad', !sent);
  if (sent) form.reset();
  note.textContent = sent ? 'Thank you. Your request has reached us, and we will reply by email.'
    : status === 429 ? 'We have had many requests in a short time. Your answers are still here, so please try again in an hour.'
      : status === 400 ? 'Something in your answers could not be read. Please check your email address and try again.'
        : 'Your request was not sent. Your answers are still here, so please check your connection and try again.';
});
