const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Keep offscreen video paused and remember an explicit pause or a finished logo reveal.
document.querySelectorAll('[data-film]').forEach(button => {
  const video = button.parentElement.querySelector('video');
  let inView = false;
  let playWhenVisible = !reducedMotion.matches;
  const update = () => {
    if (!inView || document.hidden || !playWhenVisible) {
      video.pause();
    } else if (video.paused) {
      video.play().catch(() => {}); // Autoplay may be disabled. Leave manual play available.
    }
  };
  const syncButton = () => {
    button.classList.toggle('is-playing', !video.paused);
    button.setAttribute('aria-label', (video.paused ? 'Play ' : 'Pause ') + button.dataset.film);
  };
  video.addEventListener('play', syncButton);
  video.addEventListener('pause', syncButton);
  video.addEventListener('ended', () => { playWhenVisible = false; });
  syncButton(); // Native autoplay can start before the script attaches its listeners.
  button.hidden = false;
  button.addEventListener('click', () => {
    playWhenVisible = video.paused;
    if (playWhenVisible) video.play().catch(syncButton);
    else video.pause();
  });
  const threshold = Number(button.dataset.playAt ?? .25);
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= threshold;
    update();
  }, { threshold });
  observer.observe(video);
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      playWhenVisible = false;
      update();
    }
  });
});

const status = document.querySelector('.swatch-status');
let statusTimer;
document.querySelectorAll('[data-color]').forEach(button => {
  button.addEventListener('click', async () => {
    const color = button.dataset.color;
    try {
      await navigator.clipboard.writeText(color);
      status.textContent = color + ' copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(button.querySelector('span'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = color + ' selected';
    }
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { status.textContent = ''; }, 2400);
  });
});

// The links still open the actual images if native dialogs aren't available.
const viewer = document.querySelector('.viewer');
const canvas = viewer.querySelector('.viewer__canvas');
const image = canvas.querySelector('img');
const zoom = viewer.querySelector('[data-zoom]');
let items = [];
let current = 0;

function setZoom(enlarged) {
  viewer.classList.toggle('is-zoomed', enlarged);
  zoom.setAttribute('aria-label', enlarged ? 'Zoom out' : 'Zoom in');
  canvas.scrollTop = 0;
  const extraWidth = canvas.scrollWidth - canvas.clientWidth;
  const alignRight = viewer.dataset.view === 'website' && viewer.dataset.zoomAlign !== 'center';
  canvas.scrollLeft = alignRight ? extraWidth : extraWidth / 2;
}

function displayItem(index) {
  current = (index + items.length) % items.length;
  const item = items[current];
  const source = item.querySelector('img');
  viewer.dataset.view = item.dataset.view;
  viewer.querySelector('#viewer-title').textContent = item.dataset.title;
  viewer.querySelector('[data-count]').textContent = (current + 1) + ' / ' + items.length;
  image.alt = source.alt;
  image.src = item.href;
  image.width = source.getAttribute('width');
  image.height = source.getAttribute('height');
  if (viewer.open) setZoom(false);
  item.dispatchEvent(new Event('viewerselect', { bubbles: true }));
}

document.querySelectorAll('a[data-view]').forEach(link => {
  if (viewer.showModal) link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    items = [...document.querySelectorAll('a[data-view="' + link.dataset.view + '"]')];
    displayItem(items.indexOf(link));
    viewer.showModal();
    setZoom(false);
  });
});
viewer.querySelectorAll('[data-step]').forEach(button => {
  button.addEventListener('click', () => displayItem(current + Number(button.dataset.step)));
});
viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
viewer.addEventListener('close', () => {
  // After browsing, return keyboard users to the slide now centered in the reel.
  if (items[current]?.hasAttribute('aria-current')) items[current].focus({ preventScroll: true });
});
zoom.addEventListener('click', () => setZoom(!viewer.classList.contains('is-zoomed')));
canvas.addEventListener('click', event => {
  if (event.target === canvas) viewer.close();
  else if (viewer.dataset.view !== 'website') zoom.click();
});
viewer.addEventListener('keydown', event => {
  // Let the browser pan a magnified image when the scroll region has focus.
  if (event.target === canvas && canvas.scrollWidth > canvas.clientWidth) return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    displayItem(current + (event.key === 'ArrowRight' ? 1 : -1));
  }
});

// Swipes change slides at fit-to-screen size. Zoomed artwork pans natively.
let touchStart;
canvas.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 && !viewer.classList.contains('is-zoomed') ? event.touches[0] : null;
}, { passive: true });
canvas.addEventListener('touchmove', event => {
  if (!touchStart || !event.cancelable) return;
  // A native fling can consume the next toolbar tap. Keep vertical scrolling and pinch zoom.
  const { clientX, clientY } = event.touches[0];
  if (Math.abs(clientX - touchStart.clientX) > Math.abs(clientY - touchStart.clientY)) event.preventDefault();
}, { passive: false });
canvas.addEventListener('touchcancel', () => { touchStart = null; });
canvas.addEventListener('touchend', event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) {
    if (event.cancelable) event.preventDefault();
    displayItem(current + (dx < 0 ? 1 : -1));
  }
}, { passive: false });

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);

  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    const hero = document.querySelector('.hero');
    if (hero && window.scrollY < 10) {
      gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'all' } })
        .from('.hero__mark', { opacity: 0, duration: 1.15 }, 0)
        .from('.hero__stage', { y: 48, opacity: 0, duration: 1.15 }, .06)
        .from('.hero h1 span span', { yPercent: 105, duration: .95, stagger: .09 }, .18)
        .from('.hero .eyebrow, .hero__cue', { opacity: 0, y: 12, duration: .7, stagger: .08 }, .38);
    }
    if (hero) gsap.to(hero, {
      opacity: 0, ease: 'power2.in',
      scrollTrigger: { trigger: hero, start: 'top -8%', end: 'bottom top', scrub: true }
    });

    function rise(selector) {
      gsap.utils.toArray(selector).forEach(el => {
        gsap.from(el, {
          opacity: 0, y: 32, duration: .86, ease: 'power3.out', clearProps: 'opacity,transform',
          scrollTrigger: { trigger: el, start: 'top 96%', once: true }
        });
      });
    }
    rise('.overview [data-rise]');
    gsap.utils.toArray('.showcase').forEach(showcase => {
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: showcase, start: 'top 96%', end: 'center 46%', scrub: .5 }
      })
        .from(showcase.querySelector('.showcase__scene'), { clipPath: 'inset(8% 12% 8% 12%)' }, 0)
        .from(showcase.querySelector('.showcase__devices'), { yPercent: 18, scale: .91 }, 0)
        .from(showcase.querySelector('.showcase__backdrop'), { scale: 1.12 }, 0);
    });

    rise('.brand [data-rise], .pages [data-rise]');
    gsap.utils.toArray('.pages__band > .pages__row').forEach((row, index) => {
      gsap.fromTo(row, { xPercent: index ? -1.75 : 1.75 }, {
        xPercent: index ? 1.75 : -1.75, ease: 'none',
        scrollTrigger: { trigger: '.pages__band', start: 'top bottom', end: 'bottom top', scrub: .65 }
      });
    });
    rise('.mobile [data-rise]');
    if (!document.querySelector('.mobile__pair')) return;
    gsap.from('.mobile__pair .phone', {
      yPercent: index => index ? 20 : 9, opacity: 0, stagger: .12,
      duration: 1.15, ease: 'power3.out', clearProps: 'opacity,transform',
      scrollTrigger: { trigger: '.mobile__pair', start: 'top 88%', once: true }
    });
  });

  motion.add({
    wide: '(min-width: 961px) and (min-height: 560px)',
    animate: '(prefers-reduced-motion: no-preference)'
  }, context => {
    const stage = document.querySelector('.responsive__stage');
    if (!context.conditions.animate || !stage) return;
    const pinned = context.conditions.wide;
    const tour = gsap.timeline({
      defaults: { duration: 1, ease: 'none' },
      scrollTrigger: {
        trigger: stage, pin: pinned, scrub: .55,
        start: pinned ? 'top top' : 'top 72%',
        end: pinned ? '+=115%' : 'bottom 24%'
      }
    });
    // Each project aligns the same section across its two screen captures.
    const { desktopPan, phonePan } = stage.dataset;
    const phoneScreen = stage.querySelector('[data-phone-screen]') || stage.querySelector('.phone img');
    tour.fromTo('.desktop__view img', { yPercent: 0 }, { yPercent: -desktopPan }, 0)
      .fromTo(phoneScreen, { yPercent: 0 }, { yPercent: -phonePan }, 0)
      .set('.responsive__meter', { visibility: 'visible' }, 0)
      .from('.responsive__meter i', { scaleX: 0 }, 0);
  });

  motion.add('(prefers-reduced-motion: no-preference)', context => {
    const tiles = gsap.utils.toArray('.campaign [data-rise], .masonry .post, .related [data-rise]');
    gsap.set(tiles, { opacity: 0, y: 42 });
    context.add('reveal', batch => {
      gsap.to(batch, {
        opacity: 1, y: 0, duration: .95, stagger: .08, ease: 'power3.out',
        overwrite: 'auto', clearProps: 'opacity,transform'
      });
    });
    ScrollTrigger.batch(tiles, {
      start: 'top 98%', once: true, interval: .07, batchMax: 3,
      onEnter: batch => context.reveal(batch)
    });
  });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
