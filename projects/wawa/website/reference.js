/* Keep publication and social destinations inspectable without leaving the preview. */
const dialog = document.createElement('dialog');
dialog.className = 'reference';
dialog.innerHTML = `
  <style>
    .reference { width: min(90%, 28rem); padding: 1.8rem; margin: auto; color: #061722; border: 0; border-radius: 1rem; background: white; font: 1rem/1.5 Arial, sans-serif; }
    .reference::backdrop { background: #06172299; }
    .reference p { font-size: 1.25rem; font-weight: 600; margin: 0 0 1rem; }
    .reference input { display: block; width: 100%; background: #e4edf2; border: none; color: inherit; padding: .8em; border-radius: .3rem; font-size: 16px; }
    .reference button { padding: .65em 1.25em; margin: 1rem 0 0 .5em; background: #00778c; color: white; border-radius: 99px; cursor: pointer; border: 0; font: inherit; }
    .reference button + button { color: inherit; background: transparent; }
  </style>
  <p id="reference-title"></p>
  <label>קישור חיצוני<input dir="ltr" readonly></label>
  <button type="button">העתקת קישור</button>
  <button type="button">סגירה</button>
`;
dialog.setAttribute('aria-labelledby', 'reference-title');
document.body.append(dialog);
const field = dialog.querySelector('input');
const [copy, close] = dialog.querySelectorAll('button');
document.addEventListener('click', event => {
  const link = event.target.closest('[data-reference]');
  if (!link) return;
  event.preventDefault();
  dialog.querySelector('p').textContent = link.getAttribute('aria-label') || link.textContent.trim();
  field.value = link.dataset.reference;
  copy.textContent = 'העתקת קישור';
  dialog.showModal();
}, true);
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(field.value);
    copy.textContent = 'הקישור הועתק';
  } catch {
    field.select();
  }
});
close.addEventListener('click', () => dialog.close());
