const dialog = document.querySelector('.project-preview');
const title = dialog.querySelector('h2');
const image = dialog.querySelector('img');

// Show the first matching archive row without scrolling the toggle out of reach.
const archive = document.querySelector('.project-archive');
archive.addEventListener('toggle', () => {
  if (!archive.open) return;
  const first = archive.querySelector('li:not([hidden]) a');
  if (!first) return;
  const margin = 24;
  const overflow = first.getBoundingClientRect().bottom + margin - innerHeight;
  const distance = Math.min(overflow, archive.getBoundingClientRect().top - margin);
  if (distance > 0) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({ top: distance, behavior: reduced ? 'instant' : 'smooth' });
  }
});

for (const link of document.querySelectorAll('a[data-preview]')) {
  link.setAttribute('aria-haspopup', 'dialog');
}

// The carousel title switches between case studies and image previews as it turns.
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[data-preview]');
  if (!link) return;
  event.preventDefault();
  title.textContent = link.dataset.name || link.querySelector('h2, h3').textContent;
  image.src = link.href;
  image.alt = link.querySelector('img')?.alt || title.textContent + ' on a laptop and phone';
  dialog.showModal();
});

dialog.querySelector('button').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
