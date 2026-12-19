const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const gallery = document.querySelector('.prints');
const density = document.querySelector('.density');
const carousel = document.querySelector('.carousel');
const stage = carousel.querySelector('.carousel__stage');
const cards = [...stage.querySelectorAll('.short')];
const controls = carousel.querySelector('.carousel__controls');
const playback = carousel.querySelector('.playback');
const sound = playback.querySelector('[data-sound]');
const pause = playback.querySelector('[data-pause]');
const full = playback.querySelector('[data-full]');
const source = carousel.querySelector('.source');
source.target = '_blank';
source.rel = 'noopener';

// One video serves all local reels. Only the settled, visible card requests its file.
const video = document.createElement('video');
video.muted = true;
video.playsInline = true;
video.preload = 'none';
video.tabIndex = -1;
let inView = false;
let wantsPlay = !reduce.matches && !navigator.connection?.saveData;
let current = cards[0];
let turning = false;
let embed;

function updateControls() {
  const playing = !video.paused && !video.ended;
  current.classList.toggle('playing', playing);
  playback.classList.toggle('is-paused', !playing);
  playback.classList.toggle('is-muted', video.muted);
  pause.setAttribute('aria-label', playing ? 'Pause reel' : 'Play reel');
  sound.setAttribute('aria-label', video.muted ? 'Unmute reel' : 'Mute reel');
  current.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + current.dataset.title);
}

function stopEmbed() {
  embed?.remove();
  embed = null;
  current.removeAttribute('inert');
}

function syncPlayback() {
  if (turning || !inView || document.hidden || document.documentElement.classList.contains('menu-open')) {
    video.pause();
    stopEmbed();
    return;
  }
  if (current.host !== location.host) return;
  if (!wantsPlay) {
    video.pause();
    return;
  }
  if (video.src !== current.href) {
    video.poster = current.querySelector('img').src;
    video.src = current.href;
    current.append(video);
  }
  if (video.paused) video.play().catch(updateControls);
}

function togglePlayback() {
  if (current.host !== location.host) {
    // Load YouTube only after a request to play. The external link stays available.
    if (embed) return;
    embed = document.createElement('iframe');
    embed.className = 'carousel__player';
    embed.title = current.dataset.title;
    embed.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    embed.allowFullscreen = true;
    embed.referrerPolicy = 'strict-origin-when-cross-origin';
    embed.src = 'https://www.youtube-nocookie.com/embed/' + current.pathname.split('/').pop() + '?autoplay=1&playsinline=1&rel=0';
    stage.append(embed);
    current.inert = true;
    embed.focus({ preventScroll: true });
    return;
  }
  wantsPlay = video.paused;
  syncPlayback();
}

video.addEventListener('play', updateControls);
video.addEventListener('pause', updateControls);
video.addEventListener('ended', () => {
  if (inView && !reduce.matches && !document.fullscreenElement) turn(target + 1);
  else wantsPlay = false;
});
video.addEventListener('timeupdate', () => {
  playback.style.setProperty('--played', video.currentTime / video.duration || 0);
});
video.addEventListener('error', () => {
  playback.hidden = true;
  source.firstChild.textContent = 'Open video ';
  source.href = current.href;
  source.hidden = false;
});
pause.addEventListener('click', togglePlayback);
sound.addEventListener('click', () => {
  video.muted = !video.muted;
  if (!video.muted && video.paused) togglePlayback();
  updateControls();
});
full.hidden = !(document.fullscreenEnabled || video.webkitEnterFullscreen);
full.addEventListener('click', async () => {
  if (video.paused) togglePlayback();
  if (document.fullscreenEnabled) {
    video.controls = true;
    try { await video.requestFullscreen(); }
    catch { video.controls = false; }
  } else video.webkitEnterFullscreen();
});
document.addEventListener('fullscreenchange', () => {
  video.controls = document.fullscreenElement === video;
  if (!video.controls && video.paused) wantsPlay = false;
});
new IntersectionObserver(([entry]) => {
  inView = entry.intersectionRatio >= .4;
  syncPlayback();
}, { threshold: .4 }).observe(stage);
document.addEventListener('visibilitychange', syncPlayback);
new MutationObserver(syncPlayback).observe(document.documentElement, { attributeFilter: ['class'] });
reduce.addEventListener('change', () => {
  if (reduce.matches) { wantsPlay = false; syncPlayback(); }
});

// A continuous position in slide units allows wraparound without clones or a seam.
const rotation = { position: 0 };
const step = Math.PI * 2 / cards.length;
const wrap = gsap.utils.wrap(0, cards.length);
let target = 0;
let spacing;
let width;
function draw() {
  const radius = spacing / (2 * Math.sin(step / 2));
  cards.forEach((card, i) => {
    const angle = (i - rotation.position) * step;
    const depth = Math.cos(angle);
    const x = Math.sin(angle) * radius;
    const z = (depth - 1) * radius;
    const scale = .87 + .13 * Math.max(0, 1 - Math.acos(depth) / step);
    const tilt = Math.atan(Math.tan(angle));
    card.style.transform = `perspective(${width * 6}px) translate3d(${x}px,0,${z}px) rotateY(${tilt}rad) scale(${scale})`;
    card.style.zIndex = Math.round(100 * depth);
    card.style.setProperty('--shade', .8 * (1 - Math.pow((1 + depth) / 2, 2.5)));
  });
}
function measure() {
  width = cards[0].offsetWidth;
  spacing = width * (stage.clientWidth < 900 ? 1.12 : 1.42);
  draw();
}
function settle() {
  const next = cards[wrap(target)];
  if (current !== next) {
    video.remove();
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    playback.style.setProperty('--played', 0);
    wantsPlay = !reduce.matches && !navigator.connection?.saveData;
  }
  const keyboard = cards.includes(document.activeElement);
  current = next;
  turning = false;
  cards.forEach(card => {
    card.tabIndex = card === current ? 0 : -1;
    if (card === current) card.setAttribute('aria-current', 'true');
    else card.removeAttribute('aria-current');
  });
  if (keyboard) current.focus({ preventScroll: true });
  controls.querySelector('p').textContent = current.dataset.title;
  const number = String(wrap(target) + 1).padStart(2, '0');
  controls.querySelector('.mono').textContent = number + ' / ' + cards.length;
  const local = current.host === location.host;
  playback.hidden = !local;
  source.firstChild.textContent = 'Watch on YouTube ';
  source.hidden = local;
  source.href = current.href;
  if (local) updateControls();
  syncPlayback();
}
function startTurn() {
  turning = true;
  gsap.killTweensOf(rotation);
  playback.hidden = source.hidden = true;
  current.removeAttribute('aria-current');
  syncPlayback();
}
function turn(index) {
  startTurn();
  target = Math.round(index);
  gsap.to(rotation, {
    position: target, duration: reduce.matches ? 0 : .72, ease: 'power3.out',
    onUpdate: draw, onComplete: settle
  });
}
controls.querySelector('[data-prev]').addEventListener('click', () => turn(target - 1));
controls.querySelector('[data-next]').addEventListener('click', () => turn(target + 1));
carousel.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    turn(target + (event.key === 'ArrowRight' ? 1 : -1));
  } else if (event.key === ' ' && event.target === current) {
    event.preventDefault();
    togglePlayback();
  }
});

let drag;
let dragged = false;
stage.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  dragged = false;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: rotation.position, time: event.timeStamp };
});
stage.addEventListener('pointermove', event => {
  if (event.pointerId !== drag?.id) return;
  const dx = drag.x - event.clientX;
  if (!dragged) {
    if (Math.abs(dx) < 7) return;
    if (Math.abs(event.clientY - drag.y) > Math.abs(dx)) { drag = null; return; }
    startTurn();
    dragged = true;
    stage.setPointerCapture(event.pointerId);
    carousel.classList.add('is-dragging');
  }
  rotation.position = drag.from + dx / spacing;
  draw();
});
function release(event) {
  if (event.pointerId !== drag?.id) return;
  if (dragged) {
    carousel.classList.remove('is-dragging');
    const velocity = (rotation.position - drag.from) / Math.max(50, event.timeStamp - drag.time);
    turn(rotation.position + gsap.utils.clamp(-1, 1, velocity * 155));
  }
  drag = null;
}
stage.addEventListener('pointerup', release);
stage.addEventListener('pointercancel', release);
stage.addEventListener('click', event => {
  const card = event.target.closest('.short');
  if (!card || event.metaKey || event.ctrlKey || event.shiftKey || video.controls) return;
  event.preventDefault();
  if (dragged && event.detail) return;
  if (card === current && !turning) return togglePlayback();
  const index = cards.indexOf(card);
  const loops = Math.round((rotation.position - index) / cards.length);
  turn(loops * cards.length + index);
});
carousel.classList.add('is-ready');
controls.hidden = false;
measure();
settle();
new ResizeObserver(measure).observe(stage);

// Native columns keep every ad at its own aspect ratio, including before JS loads.
density.hidden = false;
const layouts = [...density.querySelectorAll('button')];
layouts.forEach((button, i) => button.addEventListener('click', () => {
  gallery.classList.toggle('is-large', i === 0);
  layouts.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  ScrollTrigger.refresh();
}));

gsap.registerPlugin(ScrollTrigger);
const motion = gsap.matchMedia();
motion.add('(prefers-reduced-motion: no-preference)', () => {
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .4 }
  })
    .to('.landscape', { scale: 1.23, yPercent: 9 }, 0)
    .to('.hero__copy', { y: () => innerHeight * .29 }, 0)
    .to('.hero__foot', { opacity: 0, duration: .16 }, 0);
  gsap.from(carousel, {
    scale: .82, yPercent: 10, ease: 'none',
    scrollTrigger: { trigger: '.cinema', start: 'top bottom', end: 'center 58%', scrub: .55 }
  });
  gsap.fromTo('.print', { y: (_, el) => offset(el) }, {
    y: (_, el) => -offset(el), ease: 'none',
    scrollTrigger: { trigger: gallery, start: 'top bottom', end: 'bottom top', invalidateOnRefresh: true, scrub: .5 }
  });
  function offset(el) {
    const column = Math.round((el.offsetLeft - gallery.offsetLeft) / el.offsetWidth);
    return column % 2 ? Math.min(78, innerWidth * .047) : 0;
  }
});
motion.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
  const hero = document.querySelector('.hero');
  const follow = (selector, property) => gsap.quickTo(selector, property, { duration: 1.1, ease: 'power3.out' });
  const pan = follow('.landscape', 'x');
  const light = follow('.hero__mark', 'x');
  const rise = follow('.hero__mark', 'y');
  const reflection = follow('.glass ellipse', 'x');
  const aim = (x, y) => {
    pan(x * -12);
    light(x * 46);
    rise(y * 28);
    reflection(x * 850);
  };
  const move = e => aim(2 * e.clientX / innerWidth - 1, 2 * e.clientY / innerHeight - 1);
  const reset = () => aim(0, 0);
  hero.addEventListener('pointermove', move);
  hero.addEventListener('pointerleave', reset);
  return () => {
    hero.removeEventListener('pointermove', move);
    hero.removeEventListener('pointerleave', reset);
  };
});
document.fonts.ready.then(() => ScrollTrigger.refresh());
