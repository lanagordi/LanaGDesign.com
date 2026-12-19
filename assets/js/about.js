import { createPortrait } from './portrait.js?v=27';

gsap.registerPlugin(ScrollTrigger, SplitText);

const art = document.querySelector('.bio__art');
const photo = art.querySelector('.bio__portrait');
const image = photo.querySelector('img');
const motion = gsap.matchMedia();

// The service list is the source of both the links and their printed covers.
const services = [...document.querySelectorAll('.disciplines a')];
const samples = document.querySelector('.samples');
const deck = samples.querySelector('.samples__deck');
const label = samples.querySelector('.samples__label');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wrap = gsap.utils.wrap(0, services.length);
let current = 0;

const prints = services.map((link, index) => {
  const print = document.createElement('span');
  print.className = 'samples__print';
  if (link.hash === '#launch') print.classList.add('samples__print--film');
  const cover = new Image();
  cover.alt = '';
  cover.draggable = false;
  cover.loading = 'lazy';
  cover.decoding = 'async';
  cover.src = link.dataset.art;
  print.append(cover);
  deck.append(print);
  // Scrolling the list past a stationary pointer should not select a service.
  link.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') showService(index);
  });
  link.addEventListener('focus', () => showService(index));
  return print;
});

// Position each neighbour relative to the current cover. Distant prints
// tuck behind the centre so the loop can wrap without crossing the frame.
function fanOut(animate) {
  const half = Math.floor(prints.length / 2);
  prints.forEach((print, index) => {
    const offset = wrap(index - current + half) - half;
    const depth = Math.abs(offset);
    const side = Math.sign(offset);
    print.style.zIndex = prints.length - depth;
    print.classList.toggle('is-front', depth === 0);
    gsap.to(print, {
      xPercent: side * [0, 30, 49, 0][depth],
      yPercent: [0, 5, 15, 12][depth],
      rotation: side * [0, 12, 23, 0][depth],
      scale: [1, 0.92, 0.835, 0.68][depth],
      opacity: depth > 2 ? 0 : 1,
      duration: animate && !reduced.matches ? 0.68 : 0,
      ease: 'power3.out', overwrite: true,
    });
  });
}

function showService(index, animate = true) {
  const next = services[wrap(index)];
  if (next.classList.contains('is-active')) return;
  services[current].classList.remove('is-active');
  current = wrap(index);
  next.classList.add('is-active');
  const name = next.querySelector('.discipline__name').textContent;
  label.textContent = next.dataset.project;
  deck.href = next.href;
  deck.setAttribute('aria-label', name + ' · ' + next.dataset.project);
  fanOut(animate);
}

samples.hidden = false;
showService(0, false);
samples.querySelector('[data-prev]').addEventListener('click', () => showService(current - 1));
samples.querySelector('[data-next]').addEventListener('click', () => showService(current + 1));
samples.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showService(current + (event.key === 'ArrowLeft' ? -1 : 1));
});

// A tap follows the project link. A horizontal swipe changes the cover
// without stealing vertical scrolling or pinch zoom from the browser.
let drag = null;
let pressed = -1;
let swiped = false;
deck.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  drag = { x: event.clientX, y: event.clientY };
  pressed = prints.indexOf(event.target.closest('.samples__print'));
  swiped = false;
  deck.setPointerCapture(event.pointerId);
});
deck.addEventListener('pointermove', event => {
  if (!drag || !event.isPrimary || swiped) return;
  const dx = event.clientX - drag.x;
  if (Math.abs(dx) < 32 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
  swiped = true;
  showService(current + (dx < 0 ? 1 : -1));
});
// Cancel only horizontal momentum so the next tap reaches the controls.
deck.addEventListener('touchmove', event => {
  if (!drag || event.touches.length !== 1 || !event.cancelable) return;
  const { clientX, clientY } = event.touches[0];
  if (Math.abs(clientX - drag.x) > Math.abs(clientY - drag.y)) event.preventDefault();
}, { passive: false });
deck.addEventListener('lostpointercapture', () => { drag = null; });
deck.addEventListener('click', event => {
  // Selecting a print at the side brings it forward. Only the front opens.
  if (event.detail && (swiped || (pressed >= 0 && pressed !== current))) {
    event.preventDefault();
    if (!swiped) showService(pressed);
  }
  pressed = -1;
  swiped = false;
});

motion.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
  const tilt = { duration: 0.52, ease: 'power3.out' };
  const rotateX = gsap.quickTo(deck, 'rotationX', tilt);
  const rotateY = gsap.quickTo(deck, 'rotationY', tilt);
  function follow(event) {
    const bounds = deck.getBoundingClientRect();
    rotateX((0.5 - (event.clientY - bounds.top) / bounds.height) * 9);
    rotateY(((event.clientX - bounds.left) / bounds.width - 0.5) * 14);
  }
  function reset() { rotateX(0); rotateY(0); }
  deck.addEventListener('pointermove', follow);
  deck.addEventListener('pointerleave', reset);
  return () => {
    deck.removeEventListener('pointermove', follow);
    deck.removeEventListener('pointerleave', reset);
  };
});

motion.add('(prefers-reduced-motion: no-preference)', () => {
  const letters = SplitText.create('.bio__type', { type: 'chars', aria: 'hidden' });
  const [word, underline] = document.querySelectorAll('.bio__script path');
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from(letters.chars, { yPercent: 112, duration: 1, stagger: 0.055 })
    .fromTo([word, underline], { strokeDasharray: 1, strokeDashoffset: 1 },
      { strokeDashoffset: 0, ease: 'power2.inOut', duration: i => i === 0 ? 0.75 : 0.34, stagger: 0.64 }, 0.32)
    .from('.bio__copy > *', { y: 21, opacity: 0, duration: 0.9, stagger: 0.09 }, 0.48);

  gsap.timeline({
    scrollTrigger: { trigger: '.expertise', start: 'top 85%', once: true },
    defaults: { ease: 'power3.out' },
  })
    .from('#expertise-title', { y: 24, opacity: 0, duration: 0.75 })
    .from('.disciplines li', { y: 18, opacity: 0, duration: 0.65, stagger: 0.065 }, 0.12)
    .from(samples, { y: 40, opacity: 0, scale: 0.94, duration: 0.85 }, 0.15)
    .from(prints, { xPercent: 0, yPercent: 0, rotation: 0, duration: 1.05 }, 0.15);
  return () => letters.revert();
});

// Paint only while arriving, scrolling or resizing. A static photo remains
// available without scripting or if the browser cannot sample the image.
async function setUpPortrait() {
  await image.decode();
  const field = createPortrait(art.querySelector('canvas'), photo);
  const progress = { arrival: 1, exit: 0 };
  let ready = false;
  function render() {
    if (ready) field.draw(progress.arrival, progress.exit);
  }

  // The observer also runs at first layout. Sample the photo just once there.
  const observer = new ResizeObserver(() => {
    try {
      field.resize();
      ready = true;
      render();
      art.classList.add('has-dots');
    } catch (error) {
      observer.disconnect();
      ready = false;
      photo.style.removeProperty('opacity');
      art.classList.remove('has-dots');
      console.warn('Using the static portrait', error);
    }
  });
  observer.observe(art);
  observer.observe(photo);

  motion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo(progress, { arrival: 0 }, {
      arrival: 1, duration: 1.55, ease: 'none', onUpdate: render,
    });
    gsap.to(progress, {
      exit: 1, ease: 'none', onUpdate: render,
      scrollTrigger: { trigger: art, start: '18% top', end: 'bottom top', scrub: 0.3 },
    });
    return () => {
      progress.arrival = 1;
      progress.exit = 0;
      render();
    };
  });
}
setUpPortrait().catch(error => console.warn('Using the static portrait', error));

// A soft pass of colour under the pointer reveals the original photograph.
motion.add('(prefers-reduced-motion: no-preference)', () => {
  const colour = image.cloneNode(false);
  colour.alt = '';
  colour.className = 'bio__colour';
  photo.append(colour);
  const events = new AbortController();
  const options = { signal: events.signal, passive: true };
  const reveal = gsap.to(colour, { opacity: 1, duration: 0.45, paused: true, ease: 'power2.out' });
  function move(event) {
    const rect = photo.getBoundingClientRect();
    colour.style.setProperty('--x', event.clientX - rect.left + 'px');
    colour.style.setProperty('--y', event.clientY - rect.top + 'px');
    reveal.play();
  }
  function hide() { reveal.reverse(); }
  photo.addEventListener('pointermove', move, options);
  photo.addEventListener('pointerdown', move, options);
  photo.addEventListener('pointerleave', hide, options);
  photo.addEventListener('pointercancel', hide, options);
  photo.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') hide(); }, options);
  return () => {
    events.abort();
    colour.remove();
  };
});
