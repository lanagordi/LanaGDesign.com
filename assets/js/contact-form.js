const form = document.querySelector('.inquiry');
const name = form.elements.namedItem('name');
const email = form.elements.namedItem('email');
const send = form.querySelector('button');
const status = form.querySelector('[role="status"]');
const recipient = form.getAttribute('action').slice('mailto:'.length);
const wordpress = location.origin === 'https://lanagdesign.com';

// The portfolio also runs on GitHub Pages, without a server-side form handler.
if (wordpress) {
  document.getElementById('send-hint').textContent = 'Send your contact details to Lana.';
} else {
  send.title = 'Opens your email app with a draft';
}

function check(input) {
  let message = '';
  if (input === name && !input.value.trim()) message = 'Please enter your name.';
  if (input === email && !email.validity.valid) message = 'Please enter a valid email address.';
  input.setAttribute('aria-invalid', String(!!message));
  document.getElementById(input.id + '-error').textContent = message;
  return !message;
}

for (const input of [name, email]) {
  input.addEventListener('input', () => {
    status.textContent = '';
    if (input.getAttribute('aria-invalid') === 'true') check(input);
  });
}

// Use the existing Elementor form only on its own origin. Its message is required.
async function submitInquiry(message) {
  const data = new FormData();
  data.set('action', 'elementor_pro_forms_send_form');
  data.set('post_id', '24');
  data.set('queried_id', '24');
  data.set('form_id', '9cd1b62');
  data.set('referer_title', 'Contact - Lana G Design');
  data.set('form_fields[name]', name.value.trim());
  data.set('form_fields[email]', email.value);
  data.set('form_fields[message]', message);
  const response = await fetch('/wp-admin/admin-ajax.php', {
    method: 'POST', body: data, signal: AbortSignal.timeout(15000),
  });
  if (!response.ok || (await response.json()).success !== true) throw new Error('Unconfirmed submission');
}

form.noValidate = true;
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (send.getAttribute('aria-disabled') === 'true') return;
  const invalid = [name, email].filter(input => !check(input));
  if (invalid.length) {
    invalid[0].focus();
    return;
  }

  const body = `Hi Lana,\r\n\r\nI’d love to discuss a project. Please get in touch with me at ${email.value}.\r\n\r\n${name.value.trim()}`;
  const subject = 'New project inquiry';
  const draft = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  if (!wordpress) {
    status.textContent = 'Finish sending in your email app, or ';
    const gmail = document.createElement('a');
    gmail.textContent = 'open Gmail';
    gmail.href = 'https://mail.google.com/mail/?' + new URLSearchParams({
      view: 'cm', to: recipient, su: subject, body,
    });
    gmail.target = '_blank';
    gmail.rel = 'noopener noreferrer';
    status.append(gmail, '.');
    location.href = draft;
    return;
  }

  send.setAttribute('aria-disabled', 'true');
  name.readOnly = email.readOnly = true;
  status.textContent = 'Sending…';
  try {
    await submitInquiry(body);
    form.reset();
    status.textContent = 'Thank you. I’ve received your details.';
  } catch {
    const retry = document.createElement('a');
    retry.href = draft;
    retry.textContent = 'Email me directly';
    status.replaceChildren('I couldn’t confirm delivery. ', retry, '.');
  } finally {
    name.readOnly = email.readOnly = false;
    send.removeAttribute('aria-disabled');
  }
});
