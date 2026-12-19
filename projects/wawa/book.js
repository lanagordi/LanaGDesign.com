(() => {
  const status = document.querySelector('.wa-status');
  let hideStatus;
  document.querySelectorAll('[data-paint]').forEach(button => {
    button.addEventListener('click', async () => {
      const color = button.dataset.paint || button.style.getPropertyValue('--swatch').trim();
      try {
        await navigator.clipboard.writeText(color);
        status.textContent = button.dataset.paint ? color + ' copied' : 'Gradient copied';
      } catch {
        status.textContent = color;
      }
      clearTimeout(hideStatus);
      hideStatus = setTimeout(() => { status.textContent = ''; }, 1600);
    });
  });

  const track = document.querySelector('.wa-book__track');
  const slides = Array.from(track.querySelectorAll('li'));
  const count = document.querySelector('.wa-book__nav output');
  const previous = document.querySelector('.wa-book .prev');
  const next = document.querySelector('.wa-book .book-next');
  const { gsap, ScrollTrigger } = window;

  if (!gsap || !ScrollTrigger) {
    let index = 0;
    function step(direction) {
      index = (index + direction + slides.length) % slides.length;
      slides[index].scrollIntoView({ block: 'nearest', inline: 'center' });
      count.textContent = String(index + 1).padStart(2, '0') + ' / ' + slides.length;
    }
    previous.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wrap = gsap.utils.wrap(0, slides.length);
  const distance = gsap.utils.wrap(-slides.length / 2, slides.length / 2);
  const position = { page: 0 };
  let target = 0;
  let selected = -1;
  let stride;
  let drag;
  let manualUntil = 0;
  let scrollPage;

  // Reuse the original slides on both sides of the seam, including page 24 beside page 1.
  track.classList.add('looping');
  function renderBook() {
    const index = wrap(Math.round(position.page));
    if (selected !== index) {
      slides[selected]?.firstElementChild.removeAttribute('aria-current');
      selected = index;
      slides[index].firstElementChild.setAttribute('aria-current', 'true');
      count.textContent = String(index + 1).padStart(2, '0') + ' / ' + slides.length;
    }
    slides.forEach((slide, i) => {
      const offset = distance(i - position.page);
      const visible = Math.abs(offset) < 2.6;
      if (!visible) {
        if (!slide.hidden) slide.hidden = true;
        return;
      }
      slide.hidden = false;
      const amount = Math.min(1, Math.abs(offset));
      slide.style.transform = 'translate3d(' + (-offset * stride) + 'px,0,0) scale(' + (1 - .055 * amount) + ')';
      slide.style.opacity = 1 - .42 * amount;
      slide.style.cursor = index === i ? 'grab' : 'pointer';
    });
  }
  function sizeBook() {
    const row = track.querySelector('ul');
    stride = row.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap);
    renderBook();
  }
  sizeBook();
  new ResizeObserver(sizeBook).observe(track);

  function glide(page, duration) {
    target = page;
    gsap.to(position, {
      page, duration: reduced.matches ? 0 : duration,
      ease: 'power3.out', overwrite: true, onUpdate: renderBook
    });
  }
  const settle = gsap.delayedCall(.55, () => glide(Math.round(target), 1.05)).pause();
  function navigate(page) {
    manualUntil = performance.now() + 850;
    scrollPage = undefined;
    settle.pause();
    glide(page, .85);
  }
  function step(direction) {
    navigate(Math.round(target) + direction);
  }
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  track.addEventListener('dragstart', event => event.preventDefault());
  // Let the centered link open on click, after the touch has ended. Opening
  // on pointerup would pass that same tap through to the dialog backdrop.
  track.addEventListener('click', event => {
    const index = slides.indexOf(event.target.closest('li'));
    if (index < 0 || index === selected) return;
    event.preventDefault();
    event.stopPropagation();
    navigate(Math.round(position.page) + distance(index - selected));
  }, true);
  track.addEventListener('viewerselect', event => {
    const index = slides.indexOf(event.target.closest('li'));
    if (index !== selected) navigate(Math.round(position.page) + distance(index - selected));
  });
  track.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      slides[selected].firstElementChild.click();
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') step(1);
    if (event.key === 'ArrowRight') step(-1);
    if (event.key === 'Home' || event.key === 'End') {
      const index = event.key === 'Home' ? 0 : slides.length - 1;
      navigate(Math.round(target) + distance(index - Math.round(target)));
    }
  });

  track.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    settle.pause();
    gsap.killTweensOf(position);
    target = position.page;
    drag = { x: event.clientX, page: target };
  });
  track.addEventListener('pointermove', event => {
    if (!drag || !event.isPrimary) return;
    const dx = event.clientX - drag.x;
    if (Math.abs(dx) < 4 && !drag.moved) return;
    if (!drag.moved) track.setPointerCapture(event.pointerId);
    drag.moved = true;
    track.classList.add('dragging');
    target = position.page = drag.page + dx / stride;
    renderBook();
  });
  function release(event) {
    if (!drag || !event.isPrimary) return;
    const start = drag;
    drag = null;
    track.classList.remove('dragging');
    if (event.type === 'pointercancel') {
      glide(Math.round(target), .5);
      return;
    }
    if (!start.moved) return;
    const delta = position.page - start.page;
    const bias = Math.abs(delta) > .08 ? Math.sign(delta) * .31 : 0;
    navigate(Math.round(position.page + bias));
  }
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);
  track.addEventListener('wheel', event => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || event.ctrlKey) return;
    event.preventDefault();
    manualUntil = performance.now() + 500;
    scrollPage = undefined;
    glide(target - event.deltaX / stride, .32);
    settle.restart(true);
  }, { passive: false });

  // Keep page scrolling relative so it always picks up from the visitor's chosen slide.
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    let last;
    ScrollTrigger.create({
      trigger: track,
      start: 'top bottom',
      end: 'bottom top',
      onRefresh(self) { last = self.progress; },
      onUpdate(self) {
        const delta = self.progress - (last ?? self.progress);
        last = self.progress;
        if (!delta || ScrollTrigger.isRefreshing || drag || performance.now() < manualUntil) return;
        // Retain small scroll increments across pauses without jumping back to an old slide.
        scrollPage = (scrollPage ?? target) + delta * 1.65;
        glide(scrollPage, .95);
        settle.restart(true);
      }
    });
  });
})();
