import { createPortrait } from './portrait.js?v=27';

gsap.registerPlugin(ScrollTrigger, SplitText);

const hero = document.querySelector('.hero-a');
const last = hero.querySelector('.a-last');
const photo = hero.querySelector('.a-portrait');
const img = photo.querySelector('img');
const canvas = hero.querySelector('.a-particles');
const motion = { entrance: 1, scroll: 0 };
const mm = gsap.matchMedia();

await Promise.allSettled([img.decode(), document.fonts.ready]);

let field = createPortrait(canvas, photo);
function layout() {
  const available = hero.clientWidth - parseFloat(getComputedStyle(last).left) * 2;
  last.style.fontSize = '100px';
  last.style.fontSize = (100 * available / last.scrollWidth) + 'px';
  hero.style.setProperty('--last-h', last.offsetHeight + 'px');
  if (!field) return;
  try {
    field.resize();
  } catch (error) {
    // Keep the original, feathered portrait if canvas sampling is unavailable.
    console.warn('Portrait sampling unavailable', error);
    img.style.maskImage = 'none';
    field = null;
  }
}

// Both tweens run on GSAP's frame clock. Combine their updates before paint
// without waiting for another animation frame, and stop drawing when still.
let pending = false;
function render() {
  pending = false;
  if (field) field.draw(motion.entrance, motion.scroll);
  else photo.style.opacity = motion.entrance * (1 - motion.scroll);
}
function invalidate() {
  if (pending) return;
  pending = true;
  queueMicrotask(render);
}

layout();
let timer;
window.addEventListener('resize', () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    layout();
    ScrollTrigger.refresh();
    invalidate();
  }, 150);
});

mm.add('(prefers-reduced-motion: reduce)', () => {
  motion.entrance = 1;
  motion.scroll = 0;
  render();
});

mm.add('(prefers-reduced-motion: no-preference)', () => {
  // The heading already has its full name. Preserve real paragraph text and emphasis.
  const firstName = SplitText.create('.a-first', { type: 'chars', mask: 'chars', aria: 'hidden' });
  const surname = SplitText.create(last, { type: 'chars', mask: 'chars', aria: 'hidden' });
  const intro = SplitText.create('.a-intro p', { type: 'lines', mask: 'lines', aria: 'none' });

  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .fromTo(motion, { entrance: 0 }, { entrance: 1, duration: 1.85, ease: 'none', onUpdate: invalidate }, 0)
    .from(firstName.chars, { yPercent: 115, duration: 1.25, stagger: 0.06 }, 0.3)
    .from(surname.chars, { yPercent: 115, duration: 1.25, stagger: 0.035 }, 0.45)
    .from('.nav > *', { y: -16, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.62)
    .from(intro.lines, { yPercent: 100, duration: 1.05, stagger: 0.08 }, 0.82)
    .from('.a-cta > *', { y: 20, opacity: 0, duration: 0.9, stagger: 0.1 }, 1.05);

  gsap.timeline({ scrollTrigger: {
    trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.32, toggleClass: 'is-scrolling',
  } })
    .fromTo(motion, { scroll: 0 }, { scroll: 1, duration: 1, ease: 'none', onUpdate: invalidate }, 0)
    .to('.a-first', { xPercent: 16, duration: 1, ease: 'none' }, 0)
    .to('.a-last', { xPercent: -19, duration: 1, ease: 'none' }, 0)
    .to('.a-name', { autoAlpha: 0, duration: 0.48, ease: 'power1.in' }, 0.48)
    .to('.a-intro, .a-cta', { y: -65, autoAlpha: 0, duration: 0.7, ease: 'power1.in' }, 0.12);

  // A press still opens the original portrait, including on touch screens.
  function press(event) {
    if (event.button !== 0) return;
    if (event.pointerType === 'mouse') {
      const bounds = photo.getBoundingClientRect();
      img.style.setProperty('--x', event.clientX - bounds.left + 'px');
      img.style.setProperty('--y', event.clientY - bounds.top + 'px');
    }
    photo.setPointerCapture(event.pointerId);
    gsap.to(img, { '--radius': photo.offsetHeight * 2 + 'px', delay: event.pointerType === 'touch' ? 0.15 : 0,
      duration: 1.1, ease: 'expo.out', overwrite: true });
  }
  function release() {
    gsap.to(img, { '--radius': '0px', duration: 0.9, ease: 'expo.out', overwrite: true });
  }
  photo.addEventListener('pointerdown', press);
  photo.addEventListener('lostpointercapture', release);
  return () => {
    photo.removeEventListener('pointerdown', press);
    photo.removeEventListener('lostpointercapture', release);
    gsap.killTweensOf(img);
    img.style.removeProperty('--radius');
  };
});

mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
  // Keep the glass independent of the particle canvas and below all the type.
  const glass = document.createElement('div');
  glass.className = 'a-loupe';
  glass.setAttribute('aria-hidden', 'true');
  const detail = img.cloneNode(false);
  detail.alt = '';
  glass.append(detail);
  photo.after(glass);

  const zoom = 1.16;
  const center = { x: 0, y: 0 };
  let stage, bounds;
  function position() {
    if (!stage) return;
    // Counter-translate the photo around the moving optical center.
    const x = center.x - stage.left;
    const y = center.y - stage.top;
    const u = (bounds.left - center.x) * zoom;
    const v = (bounds.top - center.y) * zoom;
    glass.style.translate = `${x}px ${y}px`;
    detail.style.transform = `translate3d(${u}px, ${v}px, 0) scale(${zoom})`;
  }

  const follow = { duration: 0.32, ease: 'power3.out', onUpdate: position };
  const moveX = gsap.quickTo(center, 'x', follow);
  const moveY = gsap.quickTo(center, 'y', follow);
  function explore(event) {
    if (event.pointerType === 'touch' || event.buttons || motion.entrance < 1 || motion.scroll || scrollY) return;
    const { clientX, clientY } = event;
    if (!stage) {
      stage = hero.getBoundingClientRect();
      bounds = photo.getBoundingClientRect();
      detail.style.width = bounds.width + 'px';
      detail.style.height = bounds.height + 'px';
      center.x = clientX;
      center.y = clientY;
      position();
      glass.classList.add('is-visible');
    }
    moveX(clientX, center.x);
    moveY(clientY, center.y);
  }

  function hide() {
    if (!stage) return;
    moveX.tween.pause();
    moveY.tween.pause();
    stage = null;
    glass.classList.remove('is-visible');
  }

  const events = new AbortController();
  const options = { signal: events.signal, passive: true };
  hero.addEventListener('pointermove', explore, options);
  hero.addEventListener('pointerleave', hide, options);
  hero.addEventListener('pointerdown', hide, options);
  window.addEventListener('blur', hide, options);
  window.addEventListener('scroll', hide, options);
  window.addEventListener('resize', hide, options);
  return () => {
    events.abort();
    glass.remove();
  };
});
