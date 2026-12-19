const gallery = document.querySelector('.project-case-gallery');
const dialog = document.querySelector('.project-case-lightbox');

if (gallery && dialog) {
  const tiles = [...gallery.querySelectorAll('[data-gallery-open]')];
  const image = dialog.querySelector('img');
  const title = dialog.querySelector('.project-case-lightbox-title');
  const count = dialog.querySelector('.project-case-lightbox-count');
  let current = 0;
  let opener;

  function show(index) {
    current = (index + tiles.length) % tiles.length;
    const tile = tiles[current];
    image.src = tile.dataset.image;
    image.alt = tile.dataset.alt;
    title.textContent = tile.dataset.alt;
    count.textContent = `${current + 1} / ${tiles.length}`;
  }

  tiles.forEach((tile, index) => tile.addEventListener('click', () => {
    opener = tile;
    show(index);
    dialog.showModal();
    dialog.querySelector('.project-case-lightbox-close').focus();
  }));
  dialog.querySelector('[data-gallery-prev]').addEventListener('click', () => show(current - 1));
  dialog.querySelector('[data-gallery-next]').addEventListener('click', () => show(current + 1));
  dialog.querySelector('.project-case-lightbox-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); show(current - 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); show(current + 1); }
  });
  dialog.addEventListener('close', () => opener?.focus());
}
