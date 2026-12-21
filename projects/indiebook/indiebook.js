const hero = document.querySelector('.hero');
const stories = document.querySelector('.stories');
const strip = stories.querySelector('.stories__strip');
const meter = stories.querySelector('.stories__meter i');
const prev = stories.querySelector('[data-prev]');
const next = stories.querySelector('[data-next]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const maxScroll = () => strip.scrollWidth - strip.clientWidth;
const pitch = () => strip.children[1].offsetLeft - strip.children[0].offsetLeft;
let guide;

function updateProgress() {
  meter.style.transform = `scaleX(${(strip.scrollLeft + strip.clientWidth) / strip.scrollWidth})`;
  prev.disabled = strip.scrollLeft < 1;
  next.disabled = strip.scrollLeft >= maxScroll() - 1;
}

// The same strip follows page scroll on desktop and native swipe on small screens.
function showStory(left, instant = false) {
  const target = Math.max(0, Math.min(left, maxScroll()));
  const behavior = instant || reduced.matches ? 'instant' : 'smooth';
  if (guide) {
    const top = guide.start + (guide.end - guide.start) * target / maxScroll();
    window.scrollTo({ top, behavior });
  } else {
    strip.scrollTo({ left: target, behavior });
  }
}
function advance(direction) {
  const step = pitch();
  const visible = Math.max(1, Math.floor((strip.clientWidth - 2 * strip.firstElementChild.offsetLeft) / step));
  showStory((Math.round(strip.scrollLeft / step) + direction * visible) * step);
}
prev.addEventListener('click', () => advance(-1));
next.addEventListener('click', () => advance(1));
strip.addEventListener('scroll', updateProgress, { passive: true });
strip.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const item = event.key === 'ArrowRight' ? event.target.nextElementSibling : event.target.previousElementSibling;
  if (!item) return;
  event.preventDefault();
  item.focus({ preventScroll: true });
});
strip.addEventListener('focusin', event => {
  if (!event.target.matches(':focus-visible')) return;
  const item = event.target.getBoundingClientRect();
  if (item.left < 0 || item.right > strip.clientWidth) {
    showStory(event.target.offsetLeft - strip.firstElementChild.offsetLeft, true);
  }
});
stories.classList.add('is-ready');
stories.querySelector('.stories__controls').hidden = false;
new ResizeObserver(updateProgress).observe(strip);
updateProgress();

// Hover and focus preview each campaign in context. Tapping opens the full banner.
const slot = document.querySelector('.monitor__slot');
const banners = document.querySelectorAll('.banner');
function preview(banner) {
  if (banner.classList.contains('is-active')) return;
  for (const link of banners) link.classList.toggle('is-active', link === banner);
  const image = banner.querySelector('img').cloneNode();
  image.loading = 'eager';
  slot.replaceChildren(image);
  if (window.gsap && !reduced.matches) {
    gsap.from(image, { clipPath: 'inset(0 0 100% 0)', duration: .46, ease: 'power3.out', clearProps: 'clipPath' });
  }
}
for (const banner of banners) {
  for (const event of ['pointerenter', 'focus', 'viewerselect']) {
    banner.addEventListener(event, () => preview(banner));
  }
}
banners[0].classList.add('is-active');

// The original six banners dissolve every two seconds. A copy of the first
// frame finishes the loop without an empty flash underneath the artwork.
function setupSlideshow() {
  const rail = hero.querySelector('.hero__banners');
  const button = hero.querySelector('.player');
  const first = rail.firstElementChild;
  rail.append(first.cloneNode());
  const slides = gsap.timeline({ paused: true, repeat: -1 });
  [...rail.children].slice(1).forEach((image, i) => {
    slides.to(image, { opacity: 1, duration: .5, ease: 'power1.inOut' }, (i + 1) * 2);
  });

  let inView = false;
  let playing = !reduced.matches;
  function sync() {
    slides.paused(!playing || !inView || document.hidden);
    button.classList.toggle('is-playing', playing);
    button.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' banner slideshow');
  }
  button.hidden = false;
  button.addEventListener('click', () => {
    playing = !playing;
    sync();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      playing = false;
      sync();
    }
  });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .2;
    sync();
  }, { threshold: .2 }).observe(rail);
  sync();
}

if (window.gsap) setupSlideshow();

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.to('.hero__mark img', {
      yPercent: 22, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .5 }
    });
  });

  motion.add('(min-width: 961px) and (min-height: 600px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    // Sticky layout reserves the range even when navigating to a later chapter.
    const measure = () => stories.style.setProperty('--travel', Math.round(maxScroll() * .72) + 'px');
    measure();
    stories.classList.add('is-guided');
    const tween = gsap.fromTo(strip, { scrollLeft: 0 }, {
      scrollLeft: maxScroll, ease: 'none',
      scrollTrigger: {
        trigger: stories, start: 'top top', end: 'bottom bottom', scrub: .35,
        invalidateOnRefresh: true, onRefreshInit: measure, refreshPriority: 1
      }
    });
    guide = tween.scrollTrigger;
    return () => {
      stories.classList.remove('is-guided');
      stories.style.removeProperty('--travel');
      guide = null;
    };
  });

  motion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.utils.toArray('.spread').forEach(header => {
      gsap.from(header, {
        opacity: 0, y: 22, duration: .8, ease: 'power3.out', clearProps: 'opacity,transform',
        scrollTrigger: { trigger: header, start: 'top 96%', once: true }
      });
    });
    gsap.from('.story', {
      yPercent: i => i % 2 ? 9 : 4, scale: .92, ease: 'none',
      scrollTrigger: { trigger: stories, start: 'top 88%', end: 'top 12%', scrub: .4 }
    });
    gsap.from('.feed__phone', {
      scale: .86, yPercent: 8, ease: 'none',
      scrollTrigger: { trigger: '.feed__phone', start: 'top bottom', end: 'center center', scrub: .55 }
    });
    gsap.utils.toArray('.feed__post').forEach((post, i) => {
      gsap.from(post, {
        yPercent: i % 2 ? 16 : 8, opacity: 0, duration: .9, ease: 'power3.out', clearProps: 'opacity,transform',
        scrollTrigger: { trigger: post, start: 'top 99%', once: true }
      });
    });
    gsap.from('.monitor', {
      yPercent: 9, scale: .92, ease: 'none',
      scrollTrigger: { trigger: '.storefront', start: 'top bottom', end: 'center 48%', scrub: .55 }
    });
    gsap.from('.banner img', {
      clipPath: 'inset(0 100% 0 0)', duration: .9, stagger: .07, ease: 'power3.out', clearProps: 'clipPath',
      scrollTrigger: { trigger: '.banners__list', start: 'top 93%', once: true }
    });
    for (const selector of ['.stickers__sheet', '.closing__art']) {
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: selector, start: 'top 97%', end: 'center 52%', scrub: .55 }
      })
        .from(selector, { clipPath: 'inset(5% 12%)' }, 0)
        .from(selector + ' img', { scale: 1.14 }, 0);
    }
  });

  motion.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const shift = gsap.quickTo('.hero__mark img', 'x', { duration: .9, ease: 'power3.out' });
    const follow = event => shift((event.clientX / hero.clientWidth - .5) * 30);
    const reset = () => shift(0);
    hero.addEventListener('pointermove', follow);
    hero.addEventListener('pointerleave', reset);

    // Track the visible image bounds so the lens also aligns during the scroll reveal.
    const events = new AbortController();
    const lenses = [];
    for (const board of document.querySelectorAll('.stickers__sheet, .closing__art')) {
      const image = board.querySelector('img');
      const lens = document.createElement('span');
      lens.className = 'lens';
      lens.style.backgroundImage = `url("${image.src}")`;
      board.append(lens);
      lenses.push(lens);
      const reveal = gsap.fromTo(lens, { scale: .6, autoAlpha: 0 }, {
        scale: 1, autoAlpha: 1, duration: .32, ease: 'power3.out', paused: true
      });
      board.addEventListener('pointermove', event => {
        const rect = board.getBoundingClientRect();
        const source = image.getBoundingClientRect();
        const radius = lens.offsetWidth / 2;
        gsap.set(lens, {
          x: event.clientX - rect.left - radius,
          y: event.clientY - rect.top - radius,
          backgroundSize: source.width * 2 + 'px auto',
          backgroundPosition: `${radius - 2 * (event.clientX - source.left)}px ${radius - 2 * (event.clientY - source.top)}px`
        });
        reveal.play();
      }, { signal: events.signal });
      board.addEventListener('pointerleave', () => reveal.reverse(), { signal: events.signal });
    }
    return () => {
      events.abort();
      lenses.forEach(lens => lens.remove());
      hero.removeEventListener('pointermove', follow);
      hero.removeEventListener('pointerleave', reset);
    };
  });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
