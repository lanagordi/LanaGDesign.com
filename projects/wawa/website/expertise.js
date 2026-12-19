export function createExpertise(section) {
  const list = section.querySelector('.expertise-list');
  const links = [...list.querySelectorAll('.expertise-link')];
  const desktop = matchMedia('(min-width: 701px) and (hover: hover) and (pointer: fine)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const viewer = section.querySelector('.expertise-viewer');
  const media = viewer.querySelector('.expertise-viewer-media');
  let pointerOpener = null;
  let hoveredLink = null;
  let focusedLink = null;
  section.classList.add('is-enhanced');

  function updateSelection() {
    const selected = hoveredLink || focusedLink;
    const image = selected?.parentElement.querySelector('[data-service-image]');
    const ready = desktop.matches && image?.complete && image.naturalWidth > 0;
    section.classList.toggle('has-preview', Boolean(ready));
    for (const link of links) {
      link.parentElement.classList.toggle('is-active', link === selected);
    }
  }

  function preloadImages() {
    if (!desktop.matches) return;
    for (const image of list.querySelectorAll('[data-service-image][data-src]')) {
      image.addEventListener('load', updateSelection, {once: true});
      image.src = image.dataset.src;
      image.removeAttribute('data-src');
    }
  }

  // Use the original still or an optional animated WebP/GIF in the same viewer.
  function enlarge(item) {
    const preview = item.querySelector('[data-service-image]');
    const still = preview.currentSrc || preview.src || preview.dataset.src;
    const image = new Image();
    image.alt = preview.alt;
    image.addEventListener('error', () => {
      if (image.getAttribute('src') !== still) image.src = still;
      else if (media.contains(image)) media.textContent = 'לא ניתן לטעון את התמונה.';
    });
    image.src = preview.dataset.animation || still;
    viewer.querySelector('h3').textContent = item.querySelector('.expertise-name').textContent;
    media.replaceChildren(image);
    viewer.showModal();
  }
  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target.closest('.expertise-viewer-media')) viewer.close();
  });
  viewer.addEventListener('close', () => {
    media.replaceChildren();
    // Escape can restore keyboard focus after a mouse click, pinning the hover state.
    if (pointerOpener && document.activeElement === pointerOpener) pointerOpener.blur();
    pointerOpener = null;
  });

  for (const link of links) {
    const item = link.parentElement;
    item.querySelector('.expertise-preview').addEventListener('click', event => {
      pointerOpener = event.detail ? event.currentTarget : null;
      enlarge(item);
    });
    link.addEventListener('pointerenter', event => {
      if (!finePointer.matches || event.pointerType === 'touch') return;
      hoveredLink = link;
      preloadImages();
      updateSelection();
    });
    item.addEventListener('focusin', event => {
      if (!event.target.matches(':focus-visible')) return;
      focusedLink = link;
      hoveredLink = null;
      preloadImages();
      updateSelection();
    });
    item.addEventListener('focusout', event => {
      if (item.contains(event.relatedTarget)) return;
      focusedLink = null;
      updateSelection();
    });
  }

  function clearHover() {
    hoveredLink = null;
    updateSelection();
  }
  list.addEventListener('pointerleave', clearHover);
  list.addEventListener('pointercancel', clearHover);
  finePointer.addEventListener('change', clearHover);
  desktop.addEventListener('change', () => {
    if (desktop.matches && (hoveredLink || focusedLink)) preloadImages();
    updateSelection();
  });

  const rowObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      rowObserver.unobserve(entry.target);
    }
  }, {rootMargin: '0px 0px 80px 0px'});
  links.forEach(link => rowObserver.observe(link.parentElement));

  const sectionObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && finePointer.matches) preloadImages();
    if (!entry.isIntersecting) clearHover();
  }, {rootMargin: '320px 0px'});
  sectionObserver.observe(section);
}
