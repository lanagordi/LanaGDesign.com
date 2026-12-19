import {clamp} from './motion.js';

export function createProjectGallery(section) {
  const stage = section.querySelector('.projects-stage');
  const viewport = section.querySelector('.project-window');
  const cards = [...viewport.querySelectorAll('.project')];
  const previous = section.querySelector('#project-prev');
  const next = section.querySelector('#project-next');
  const number = section.querySelector('.project-count b');
  const progress = section.querySelector('.project-progress i');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  let stops = [];
  let maximum = 0;
  let start = 0;
  let distance = 0;
  let lastOffset = -1;
  let selected = -1;
  let requested = null;
  let frame = 0;

  const currentOffset = () => clamp(-viewport.scrollLeft, 0, maximum);
  const offsetAt = y => Math.round(maximum * clamp((y - start) / distance));

  function paint(offset) {
    if (!stops.length) return;
    if (requested !== null && Math.abs(stops[requested] - offset) < 1) requested = null;
    if (offset === lastOffset) return;
    lastOffset = offset;

    const closest = stops.reduce((best, stop, index) =>
      Math.abs(stop - offset) < Math.abs(stops[best] - offset) ? index : best, 0);
    if (closest !== selected) {
      selected = closest;
      number.textContent = String(selected + 1).padStart(2, '0');
    }
    previous.disabled = offset < 1;
    next.disabled = offset >= maximum - 1;
    const fraction = maximum ? offset / maximum : 0;
    progress.style.transform = `scaleX(${(1 + fraction * (cards.length - 1)) / cards.length})`;
  }

  function update(y) {
    if (!distance) return;
    const offset = offsetAt(y);
    if (offset !== lastOffset) viewport.scrollLeft = -offset;
    paint(offset);
  }

  function measure(staticLayout) {
    maximum = viewport.scrollWidth - viewport.clientWidth;
    const pin = !staticLayout && pointer.matches && maximum > 0;
    section.classList.toggle('is-scroll-driven', pin);
    const top = pin ? parseFloat(getComputedStyle(stage).top) : 0;
    const fits = pin && stage.offsetHeight + top <= innerHeight + 1;
    distance = fits ? Math.round(Math.min(maximum * .64, innerHeight * 1.65)) : 0;
    section.classList.toggle('is-scroll-driven', distance > 0);
    section.style.setProperty('--project-scroll-distance', distance + 'px');
    start = Math.round(section.getBoundingClientRect().top + scrollY - top);

    const room = viewport.getBoundingClientRect();
    const center = room.left + room.width / 2;
    const offset = currentOffset();
    stops = cards.map(card => {
      const {left, width} = card.getBoundingClientRect();
      return clamp(offset + center - left - width / 2, 0, maximum);
    });
    stops[0] = 0;
    stops[stops.length - 1] = maximum;
    lastOffset = -1;
    if (distance) update(scrollY);
    else paint(offset);
  }

  function go(index, instant = false) {
    if (!stops.length) return;
    requested = clamp(index, 0, cards.length - 1);
    const offset = stops[requested];
    const behavior = instant || document.body.classList.contains('reduced-motion') ? 'instant' : 'smooth';
    if (distance) {
      window.scrollTo({top: Math.round(start + distance * offset / maximum), behavior});
    } else {
      viewport.scrollTo({left: -offset, behavior});
    }
  }

  function clearRequest() { requested = null; }

  previous.addEventListener('click', () => go((requested ?? selected) - 1));
  next.addEventListener('click', () => go((requested ?? selected) + 1));
  viewport.addEventListener('scroll', () => {
    if (distance || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!distance) paint(currentOffset());
    });
  }, {passive: true});
  viewport.addEventListener('pointerdown', clearRequest, {passive: true});
  viewport.addEventListener('scrollend', () => { if (!distance) clearRequest(); }, {passive: true});
  window.addEventListener('wheel', clearRequest, {passive: true});
  window.addEventListener('scrollend', () => { if (distance) clearRequest(); }, {passive: true});

  viewport.addEventListener('keydown', event => {
    const keys = {ArrowLeft: (requested ?? selected) + 1, ArrowRight: (requested ?? selected) - 1,
      Home: 0, End: cards.length - 1};
    if (!(event.key in keys)) return;
    event.preventDefault();
    go(keys[event.key]);
  });

  viewport.addEventListener('focusin', event => {
    if (!distance || !event.target.matches('.project:focus-visible')) return;
    const card = event.target;
    const room = viewport.getBoundingClientRect();
    const {left, right} = card.getBoundingClientRect();
    // The browser may already have moved the clipped gallery to show the focused card.
    const shift = offsetAt(scrollY) - currentOffset();
    if (left + shift < room.left || right + shift > room.right) go(cards.indexOf(card), true);
  });

  return {measure, update};
}
