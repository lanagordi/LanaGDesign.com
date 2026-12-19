gsap.registerPlugin(ScrollTrigger, SplitText);

const hero = document.querySelector('.contact');
const form = hero.querySelector('.inquiry');
const film = hero.querySelector('.contact__film');
const video = film.querySelector('video');
const button = hero.querySelector('.contact__play');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = gsap.matchMedia();

// Preserve a manual pause when the visitor scrolls away and back.
let play = !reduced.matches;
let onScreen = false;
function playback() {
  if (play && onScreen && !document.hidden) video.play().catch(() => {});
  else video.pause();
}
function updateButton() {
  button.classList.toggle('is-playing', !video.paused);
  button.setAttribute('aria-label', video.paused ? 'Play portrait video' : 'Pause portrait video');
}
video.addEventListener('play', updateButton);
video.addEventListener('pause', updateButton);
video.addEventListener('error', () => { button.hidden = true; });
button.hidden = !!video.error;
button.addEventListener('click', () => {
  play = video.paused;
  playback();
});
new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  playback();
}).observe(video);
document.addEventListener('visibilitychange', playback);
reduced.addEventListener('change', () => {
  play = !reduced.matches;
  playback();
});

// A sheet of dots in perspective, like the field behind the original homepage.
// Project only when the pointer, the viewport or the scroll position changes.
const dots = hero.querySelector('.contact__dots');
const ctx = dots.getContext('2d');
const field = { x: 0, y: 0, scroll: 0 };
let width, height, points = [], queued = false;
function draw() {
  queued = false;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'white';
  const { x, y, scroll } = field;
  const pointerX = (.5 + x) * width;
  const pointerY = (.5 + y) * height;
  for (const dot of points) {
    const depth = dot.depth;
    const u = dot.u + depth * x * .12 + scroll * (depth - .5) * .18;
    const px = u * width;
    if (px < -3 || px > width + 3) continue;
    const wave = Math.sin(u * 7 + depth * 4 + x * 1.6 + scroll * 3);
    const py = height * (.04 + depth * .96 + wave * .075 + y * (.19 * depth - .05) + scroll * .22);
    const distance = ((px - pointerX) ** 2 + (py - pointerY) ** 2) / 28000;
    const near = (x || y) ? Math.max(0, 1 - distance) ** 2 : 0;
    const fade = Math.min(1, py / (height * .22), (1 - py / height) * 5);
    if (fade <= 0) continue;
    ctx.globalAlpha = fade * (dot.alpha + near * .45);
    ctx.beginPath();
    ctx.arc(px + (px - pointerX) * near * .48, py + (py - pointerY) * near * .48,
      dot.size * (1 + near * .85), 0, Math.PI * 2);
    ctx.fill();
  }
}
function repaint() {
  if (!queued) requestAnimationFrame(draw);
  queued = true;
}
new ResizeObserver(() => {
  width = dots.clientWidth;
  height = dots.clientHeight;
  const scale = Math.min(devicePixelRatio, 2, Math.sqrt(2800000 / (width * height)));
  dots.width = Math.round(width * scale);
  dots.height = Math.round(height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const gap = Math.max(20, Math.sqrt(width * height / 1800));
  points = [];
  for (let row = 0; row < height / gap; row++) {
    const depth = (row * gap / height) ** 1.35;
    const step = gap * (.64 + depth * 1.34) / width;
    for (let u = .55 - Math.ceil(.7 / step) * step; u < 1.2; u += step) {
      const glint = Math.sin(row * 61 + points.length * 1.5) ** 10;
      points.push({ u, depth, size: .65 + depth * .65, alpha: .15 + glint * .26 });
    }
  }
  repaint();
}).observe(dots);

await document.fonts.ready;
motion.add('(prefers-reduced-motion: no-preference)', () => {
  const chars = SplitText.create('.contact__type', {type: 'chars', mask: 'chars', aria: 'hidden'});
  gsap.timeline({ defaults: { ease: 'expo.out', duration: 1.05 } })
    .from(chars.chars, { yPercent: 110, stagger: .04 }, 0)
    .from('.contact__film', { scale: .94, opacity: 0, duration: 1.35 }, 0)
    .from(dots, { opacity: 0, duration: 1.3 }, .04)
    .from(form, { y: 24, opacity: 0, clearProps: 'transform,opacity' }, .13)
    .from('.inquiry h2, .inquiry__field, .inquiry__actions', { y: 15, opacity: 0, stagger: .06 }, .22)
    .fromTo('.contact__script path', { strokeDasharray: 1, strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: .72, stagger: .49, ease: 'power2.inOut' }, .43)
    .from(button, { opacity: 0 }, .48);

  // Keep the inputs in normal flow throughout scrolling, including keyboard focus.
  gsap.timeline({
    defaults: { duration: 1, ease: 'none' },
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .4 },
  })
    .to(field, { scroll: 1, onUpdate: repaint }, 0)
    .to('.contact__title', { xPercent: -18, yPercent: -55 }, 0)
    .to('.contact__art', { yPercent: 14, scale: .87 }, 0)
    .to(dots, { yPercent: -8 }, 0);
  gsap.from('.site-footer__invite', {
    y: 36, opacity: .25, ease: 'power1.out',
    scrollTrigger: { trigger: '.site-footer', start: 'top bottom', end: 'top 65%', scrub: .35 },
  });
  const reveal = gsap.to(video, { filter: 'grayscale(0) contrast(1)', duration: .5, paused: true });
  const events = new AbortController();
  const options = { signal: events.signal, passive: true };
  film.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    film.setPointerCapture(event.pointerId);
    reveal.play();
  }, options);
  film.addEventListener('lostpointercapture', () => reveal.reverse(), options);
  return () => {
    events.abort();
    field.scroll = 0;
    repaint();
  };
});

motion.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
  const events = new AbortController();
  const options = { signal: events.signal, passive: true };
  const drift = { duration: .85, ease: 'power3.out', onUpdate: repaint };
  const pan = gsap.quickTo(field, 'x', drift);
  const tilt = gsap.quickTo(field, 'y', drift);
  const glint = form.querySelector('.inquiry__light');
  const lightX = gsap.quickTo(glint, 'x', { duration: .64, ease: 'power3.out' });
  const lightY = gsap.quickTo(glint, 'y', { duration: .64, ease: 'power3.out' });
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const bounds = hero.getBoundingClientRect();
    pan((event.clientX - bounds.left) / bounds.width - .5);
    tilt((event.clientY - bounds.top) / bounds.height - .5);
    const box = form.getBoundingClientRect();
    lightX((event.clientX - box.left) * .86);
    lightY((event.clientY - box.top) * .86);
  }, options);
  function rest() {
    pan(0);
    tilt(0);
    lightX(0);
    lightY(0);
  }
  hero.addEventListener('pointerleave', rest, options);
  window.addEventListener('blur', rest, options);

  // Sample a small area of the playing frame. There is only one video decoder.
  const lens = film.querySelector('.contact__lens');
  const detail = lens.querySelector('canvas');
  const context = detail.getContext('2d');
  const show = gsap.fromTo(lens, { opacity: 0, scale: .84, xPercent: -50, yPercent: -50 }, {
    opacity: 1, scale: 1, duration: .36, ease: 'power3.out', paused: true,
  });
  const setX = gsap.quickSetter(lens, 'x', 'px');
  const setY = gsap.quickSetter(lens, 'y', 'px');
  let box, size, frame, ratio;
  const center = { x: 0, y: 0 };
  function renderLens() {
    if (!box || video.readyState < 2) return;
    const crop = size * ratio / 1.18;
    const x = center.x * ratio - crop / 2;
    const y = center.y * ratio - crop / 2;
    setX(center.x);
    setY(center.y);
    context.clearRect(0, 0, detail.width, detail.height);
    context.drawImage(video, x, y, crop, crop, 0, 0, detail.width, detail.height);
  }
  function nextFrame() {
    renderLens();
    frame = video.requestVideoFrameCallback(nextFrame);
  }
  const follow = { duration: .32, ease: 'power3.out', onUpdate: renderLens };
  const moveX = gsap.quickTo(center, 'x', follow);
  const moveY = gsap.quickTo(center, 'y', follow);
  film.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || event.buttons || video.readyState < 2) return;
    const bounds = film.getBoundingClientRect();
    const scale = film.offsetWidth / bounds.width;
    const x = (event.clientX - bounds.left) * scale;
    const y = (event.clientY - bounds.top) * scale;
    if (!box) {
      box = bounds;
      ratio = video.videoWidth / film.offsetWidth;
      size = lens.offsetWidth;
      detail.width = detail.height = Math.round(size * Math.min(2, devicePixelRatio));
      center.x = x;
      center.y = y;
      renderLens();
      if (video.requestVideoFrameCallback) frame = video.requestVideoFrameCallback(nextFrame);
      else gsap.ticker.add(renderLens);
      show.play();
    }
    moveX(x, center.x);
    moveY(y, center.y);
  }, options);
  function hide() {
    if (!box) return;
    box = null;
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame);
    else gsap.ticker.remove(renderLens);
    show.reverse();
  }
  film.addEventListener('pointerleave', hide, options);
  film.addEventListener('pointerdown', hide, options);
  window.addEventListener('scroll', hide, options);
  window.addEventListener('resize', hide, options);
  window.addEventListener('blur', hide, options);
  return () => {
    events.abort();
    hide();
    field.x = field.y = 0;
    repaint();
  };
});
