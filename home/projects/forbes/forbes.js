import '../../../assets/js/case-reel.js';

const comparison = document.querySelector('.compare');
const slider = comparison.querySelector('input');

function compare() {
  comparison.style.setProperty('--split', slider.value + '%');
  slider.setAttribute('aria-valuetext', slider.value + '% original ad, ' + (100 - slider.value) + '% heatmap');
}
slider.addEventListener('input', compare);
compare();

const billboard = document.querySelector('.billboard');
const photos = billboard.querySelectorAll('img');
const play = billboard.querySelector('.player');
const next = billboard.querySelector('.billboard__next');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let autoplay = !reduced.matches;
let visible = false;
let timer;

function changeBillboard() {
  for (const photo of photos) {
    photo.setAttribute('aria-hidden', String(photo.getAttribute('aria-hidden') !== 'true'));
  }
}

function syncBillboard() {
  clearInterval(timer);
  play.classList.toggle('is-playing', autoplay);
  play.setAttribute('aria-label', (autoplay ? 'Pause' : 'Play') + ' billboard slideshow');
  if (autoplay && visible && !document.hidden) timer = setInterval(changeBillboard, 2500);
}

play.hidden = next.hidden = false;
play.addEventListener('click', () => {
  autoplay = !autoplay;
  syncBillboard();
});
next.addEventListener('click', () => {
  changeBillboard();
  syncBillboard();
});
reduced.addEventListener('change', () => {
  autoplay = !reduced.matches;
  syncBillboard();
});
document.addEventListener('visibilitychange', syncBillboard);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncBillboard();
}).observe(billboard);

// Keep the reel quiet until the visitor opens the video in the shared viewer.
const viewer = document.querySelector('.viewer');
const video = viewer.querySelector('video');
const artwork = viewer.querySelector('.viewer__art');
document.addEventListener('viewerselect', event => {
  const card = event.target;
  const film = card.hasAttribute('data-reel-video');
  const panel = card.style.getPropertyValue('--panel');
  artwork.classList.toggle('social-panel', Boolean(panel));
  artwork.style.setProperty('--panel', panel);
  artwork.querySelector('img').hidden = film;
  viewer.querySelector('[data-zoom]').hidden = film;
  video.hidden = !film;
  if (film) {
    video.currentTime = 0;
    video.play().catch(() => {}); // Playback controls remain available.
  } else video.pause();
});
// Leave seeking and keyboard playback controls to the native player.
for (const eventName of ['click', 'keydown', 'touchstart']) {
  video.addEventListener(eventName, event => event.stopPropagation());
}
viewer.addEventListener('close', () => video.pause());

const gallery = document.querySelector('.pages__band');
gallery.addEventListener('focusin', event => {
  if (event.target.matches('.snapshot:focus-visible')) {
    event.target.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  }
});

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  const animate = '(prefers-reduced-motion: no-preference)';

  const wide = '(min-width: 961px) and (min-height: 560px)';
  motion.add({ animate, wide }, ({ conditions }) => {
    if (!conditions.animate) return;
    const track = document.querySelector('.events-tour');
    const pinned = conditions.wide;
    track.classList.toggle('is-pinned', pinned);
    // Each capture has its own height. The user scrolls only the outer page.
    const tour = gsap.timeline({
      defaults: { duration: 1, ease: 'none' },
      scrollTrigger: {
        trigger: track, start: pinned ? 'top top' : 'top 68%', end: pinned ? 'bottom bottom' : 'bottom 26%',
        scrub: .55, invalidateOnRefresh: true
      }
    });
    tour.to(track.querySelectorAll('.events-screen img'), {
      y: (_, img) => img.parentElement.clientHeight - img.offsetHeight
    }, 0).from(track.querySelector('.responsive__meter i'), { scaleX: 0 }, 0);
    return () => track.classList.remove('is-pinned');
  });

  motion.add(animate, () => {
    gsap.from('.doctors .desktop, .doctors__mobile', {
      yPercent: 12, scale: .96, stagger: .12, ease: 'none',
      scrollTrigger: { trigger: '.doctors', start: 'top 95%', end: 'center 60%', scrub: .5 }
    });
    gsap.fromTo('.billboard__slides', { scale: 1.09, yPercent: -3 }, {
      scale: 1, yPercent: 0, ease: 'none',
      scrollTrigger: { trigger: billboard, start: 'top bottom', end: 'bottom 70%', scrub: .6 }
    });
  });

  // Move each strip by its overflow so both end screens come fully into view.
  motion.add(animate, () => {
    gallery.classList.add('is-scrolling');
    gallery.querySelectorAll('.pages__rail').forEach((rail, index) => {
      const row = rail.querySelector('.pages__row');
      const end = () => rail.clientWidth - row.offsetWidth;
      gsap.fromTo(row, { x: index ? end : 0 }, {
        x: index ? 0 : end, ease: 'none',
        scrollTrigger: {
          trigger: rail, start: 'center 87%', end: 'center 13%',
          scrub: .85, invalidateOnRefresh: true
        }
      });
    });
    return () => gallery.classList.remove('is-scrolling');
  });

  // Keep the two different page lengths aligned at the cover and the footer.
  motion.add(animate + ' and ' + wide, () => {
    const edition = document.querySelector('.edition');
    edition.classList.add('is-touring');
    const tour = gsap.timeline({
      defaults: { ease: 'none', duration: 1 },
      scrollTrigger: {
        trigger: edition, start: 'top top', end: 'bottom bottom',
        scrub: .45, invalidateOnRefresh: true
      }
    });
    tour.to('.edition__page img', { y: (_, image) => image.parentElement.clientHeight - image.offsetHeight }, 0)
        .from('.edition__progress i', { scaleX: 0 }, 0);
    return () => edition.classList.remove('is-touring');
  });

  motion.add(animate + ' and (hover: hover) and (pointer: fine)', () => {
    const hero = document.querySelector('.hero');
    const follow = (selector, axis) => gsap.quickTo(selector, axis, { duration: .92, ease: 'power3.out' });
    const foreground = follow('.hero__still', 'x');
    const masthead = follow('.hero__mark', 'x');
    const light = follow('.hero__lighting', 'x');
    const lift = follow('.hero__lighting', 'y');
    function shift(amount, height) {
      foreground(amount * 10);
      masthead(amount * -14);
      light(amount * 28);
      lift(height * 24);
    }
    const move = event => shift(event.clientX / hero.clientWidth * 2 - 1, event.clientY / hero.clientHeight * 2 - 1);
    const reset = () => shift(0, 0);
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerleave', reset);
    return () => {
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', reset);
    };
  });
  ScrollTrigger.refresh();
}
