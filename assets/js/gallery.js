const gallery = document.querySelector('#projects');
const archive = gallery.querySelector('.project-archive');
const cards = [...gallery.querySelectorAll('.gallery__grid > li')];
const filters = gallery.querySelector('.gallery__filters');
const buttons = filters.querySelectorAll('[data-filter]');
const status = gallery.querySelector('[role="status"]');

function announceVisibleCount() {
  const count = cards.filter(card => !card.hidden && (archive.open || !archive.contains(card))).length;
  status.textContent = count + (count === 1 ? ' project' : ' projects');
}

function showCategory(category) {
  for (const card of cards) {
    card.hidden = category !== 'all' && !card.dataset.categories.split(' ').includes(category);
  }
  archive.hidden = !archive.querySelector('li:not([hidden])');
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === category));
  }
  announceVisibleCount();
}

archive.addEventListener('toggle', announceVisibleCount);
for (const button of buttons) {
  button.addEventListener('click', () => showCategory(button.dataset.filter));
}
filters.hidden = false;

// About links can open the gallery with a matching service already selected.
const entry = new URL(location.href);
const requested = entry.searchParams.get('category');
if (location.hash === '#projects' && [...buttons].some(button => button.dataset.filter === requested)) {
  showCategory(requested);
  // Keep the normal gallery address as the visitor changes filters.
  entry.searchParams.delete('category');
  history.replaceState(history.state, '', entry);
}

for (const link of document.querySelectorAll('a[href="#projects"]')) {
  link.addEventListener('click', () => showCategory(link.dataset.category || 'all'));
}
