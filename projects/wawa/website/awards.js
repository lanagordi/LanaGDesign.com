// Coverflow geometry adapted from the supplied carousel reference.
export function revealAwards(section) {
  const carousel = section?.querySelector('.awards-carousel');
  const frame = carousel?.querySelector('.awards-frame');
  const cards = [...(carousel?.querySelectorAll('.award-card') || [])];
  if (!frame || !cards.length) return;

  const count = cards.length;
  const previous = carousel.querySelector('.awards-prev');
  const next = carousel.querySelector('.awards-next');
  const title = carousel.querySelector('.awards-caption-title');
  const subtitle = carousel.querySelector('.awards-caption-subtitle');
  const documentLink = carousel.querySelector('.awards-document');
  const currentCount = carousel.querySelector('.awards-count-current');
  const totalCount = carousel.querySelector('.awards-count-total');
  const dots = [...carousel.querySelectorAll('[data-award-index]')];
  const images = cards.map(card => card.querySelector('.award-face'));
  const events = new AbortController();
  const listen = (element, type, handler, options = {}) => element?.addEventListener(type, handler, {...options, signal: events.signal});
  const indexAt = value => ((Math.round(value) % count) + count) % count;
  const isReduced = () => document.body.classList.contains('reduced-motion');
  let position = 0, target = 0, width = 0, raf = 0, drag = null, selected = -1;
  let suppressClick = false;

  function updateCaption(index) {
    if (index === selected) return;
    selected = index;
    const card = cards[index];
    if (title) title.textContent = card.dataset.title || '';
    if (subtitle) subtitle.textContent = card.dataset.subtitle || '';
    if (currentCount) currentCount.textContent = String(index + 1).padStart(2, '0');
    if (documentLink) {
      const href = card.dataset.document;
      documentLink.hidden = !href;
      if (href) {
        documentLink.href = href;
        documentLink.setAttribute('aria-label', 'פתיחת המסמך: ' + (card.dataset.title || '') + ' (נפתח בחלון חדש)');
      } else documentLink.removeAttribute('href');
    }
    dots.forEach(dot => {
      if (Number(dot.dataset.awardIndex) === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    carousel.dataset.selected = String(index);
  }

  function paint() {
    if (!width) return;
    const pitch = width * 1.05;
    const nearest = indexAt(position);
    updateCaption(nearest);
    cards.forEach((card, index) => {
      let offset = ((index - position) % count + count) % count;
      if (offset > count / 2) offset -= count;
      const distance = Math.abs(offset);
      const ramp = Math.pow(distance, .56);
      const tilt = Math.min(44 * ramp, 82) * Math.sign(offset);
      const edge = count === 1 ? 1 : Math.min(1, Math.max(0, count / 2 - distance));
      const opacity = Math.max(0, 1 - .1 * distance) * edge;
      card.style.transform = 'translateX(calc(-50% + ' + -offset * pitch + 'px)) translateZ(' + -0.6 * width * ramp + 'px) rotateY(' + tilt + 'deg)';
      card.style.opacity = String(opacity);
      card.style.zIndex = String(100 - Math.round(distance));
      card.style.pointerEvents = opacity < .02 ? 'none' : 'auto';
      card.setAttribute('aria-hidden', String(opacity < .02));
      card.classList.toggle('is-current', index === nearest);
      images[index].tabIndex = index === nearest ? 0 : -1;
    });
  }

  function stopAnimation() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function settle(value) {
    stopAnimation();
    target = Math.round(value);
    if (isReduced()) {
      position = target = indexAt(target);
      paint();
      return;
    }
    let lastTime = 0;
    const step = now => {
      raf = 0;
      const remaining = target - position;
      if (Math.abs(remaining) < .002) {
        position = target = indexAt(target);
        paint();
        return;
      }
      const dt = lastTime ? Math.min(64, now - lastTime) : 1000 / 60;
      lastTime = now;
      position += remaining * (1 - Math.pow(.73, dt / (1000 / 60)));
      paint();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function goTo(index) {
    settle(index + Math.round((target - index) / count) * count);
  }

  function nudge(by) {
    if (count > 1) settle(Math.round(target) + by);
  }

  function releasePointer(id) {
    if (frame.hasPointerCapture(id)) frame.releasePointerCapture(id);
  }

  function endDrag(event, cancelled = false) {
    if (!drag || drag.id !== event.pointerId) return;
    const completed = drag;
    drag = null;
    frame.classList.remove('is-dragging');
    releasePointer(completed.id);
    // A tap or click follows the image's native document link. Only a drag consumes it.
    suppressClick = suppressClick || completed.moved || cancelled;
    const freshVelocity = performance.now() - completed.t < 100 ? completed.v : 0;
    const carried = cancelled ? 0 : Math.max(-2, Math.min(2, freshVelocity * .18));
    settle(Math.round(position + carried));
  }

  listen(frame, 'pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag || count < 2) return;
    stopAnimation();
    target = position;
    suppressClick = false;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, pos: position, v: 0, t: performance.now(), moved: false};
  });

  listen(window, 'pointermove', event => {
    if (!drag || drag.id !== event.pointerId || !width) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      suppressClick = true;
      if (Math.abs(dy) > Math.abs(dx)) return;
      drag.moved = true;
      frame.setPointerCapture(event.pointerId);
    }
    drag.lastX = event.clientX;
    frame.classList.add('is-dragging');
    const now = performance.now();
    const before = position;
    position = drag.pos + dx / (width * 1.05);
    drag.v = (position - before) / Math.max(1, now - drag.t) * 1000;
    drag.t = now;
    paint();
  });

  listen(window, 'pointerup', event => endDrag(event));
  listen(window, 'pointercancel', event => endDrag(event, true));
  listen(frame, 'click', event => {
    if (event.detail && suppressClick) {
      event.preventDefault();
      suppressClick = false;
    }
  }, {capture: true});
  listen(frame, 'lostpointercapture', event => {
    if (event.target === frame) endDrag(event, true);
  });
  listen(frame, 'dragstart', event => event.preventDefault());
  listen(frame, 'keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      nudge(event.key === 'ArrowLeft' ? 1 : -1);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      goTo(event.key === 'Home' ? 0 : count - 1);
    }
  });
  listen(previous, 'click', () => nudge(-1));
  listen(next, 'click', () => nudge(1));
  dots.forEach(dot => listen(dot, 'click', () => goTo(Number(dot.dataset.awardIndex))));
  if (previous) previous.disabled = count < 2;
  if (next) next.disabled = count < 2;
  if (totalCount) totalCount.textContent = String(count).padStart(2, '0');

  function measure() {
    const measured = cards[0].offsetWidth;
    if (measured !== width && drag) {
      drag.x = drag.lastX;
      drag.pos = position;
      drag.v = 0;
    }
    width = measured;
    paint();
  }

  carousel.classList.add('is-enhanced');
  updateCaption(0);
  measure();
  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
  if (resizeObserver) resizeObserver.observe(frame);
  else listen(window, 'resize', measure, {passive: true});
  const motionObserver = new MutationObserver(() => {
    if (isReduced()) {
      if (drag) {
        const id = drag.id;
        drag = null;
        frame.classList.remove('is-dragging');
        releasePointer(id);
      }
      settle(target);
    }
  });
  motionObserver.observe(document.body, {attributes: true, attributeFilter: ['class']});
  function destroy() {
    stopAnimation();
    resizeObserver?.disconnect();
    motionObserver.disconnect();
    events.abort();
  }
  listen(window, 'pagehide', event => { if (!event.persisted) destroy(); });
  return {destroy};
}
