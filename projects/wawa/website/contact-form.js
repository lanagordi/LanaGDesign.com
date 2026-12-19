const form = document.querySelector('#enquiry-form');
const status = document.querySelector('#enquiry-status');
form.addEventListener('submit', event => {
  event.preventDefault();
  for (const name of ['name', 'email', 'message']) {
    const field = form.elements.namedItem(name);
    field.value = field.value.trim();
  }
  if (!form.reportValidity()) return;
  status.hidden = false;
  status.dataset.state = 'success';
  status.textContent = 'הטופס מולא בהצלחה. זו תצוגה לדוגמה, הפרטים לא נשלחו.';
});
form.addEventListener('input', () => { status.hidden = true; });
