// Keep the original YouTube links usable until a visitor chooses a film.
const cinema = document.querySelector('.cinema');
const screen = cinema.querySelector('.cinema__screen');
const close = cinema.querySelector('button');

document.querySelectorAll('[data-video]').forEach(link => {
  if (cinema.showModal) link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (!cinema.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const frame = document.createElement('iframe');
    frame.title = link.dataset.title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + link.dataset.video + '?autoplay=1&playsinline=1&rel=0';
    cinema.classList.toggle('is-short', link.pathname.startsWith('/shorts/'));
    cinema.querySelector('h2').textContent = frame.title;
    cinema.querySelector('a').href = link.href;
    cinema.showModal();
    screen.replaceChildren(frame);
  });
});
close.addEventListener('click', () => cinema.close());
cinema.addEventListener('click', event => {
  if (event.target === cinema) cinema.close();
});
cinema.addEventListener('close', () => screen.replaceChildren());

if (window.gsap && window.ScrollTrigger) {
  const motion = gsap.matchMedia();
  const slides = document.querySelector('.hero__slides');
  const toggle = document.querySelector('.hero .player');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const reel = gsap.timeline({ repeat: -1, paused: true, defaults: { duration: 1.15, ease: 'sine.inOut' } });
  const [first, second, third] = slides.children;
  reel.fromTo(first, {scale: 1.02}, {scale: 1.1, duration: 5.5, ease: 'none'}, 0)
    .to(second, {opacity: 1}, 4.3)
    .fromTo(second, {scale: 1.1}, {scale: 1, duration: 6, ease: 'none'}, 4.3)
    .to(third, {opacity: 1}, 9.1)
    .set(second, {opacity: 0}, 10.3)
    .fromTo(third, {scale: 1}, {scale: 1.08, duration: 6, ease: 'none'}, 9.1)
    .set(first, {scale: 1.02}, 10.3)
    .to(third, {opacity: 0}, 13.9);

  let playing = !reduced.matches;
  let visible = false;
  function sync() {
    reel.paused(!playing || !visible || document.hidden);
    toggle.classList.toggle('is-playing', playing);
    toggle.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' jewellery slideshow');
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => { playing = !playing; sync(); });
  reduced.addEventListener('change', () => { if (reduced.matches) { playing = false; sync(); } });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(slides);

  motion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.to('.hero__mark', {
      yPercent: -35, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 }
    });

    const columns = gsap.utils.toArray('.comparison__column');
    for (const el of [...columns, ...document.querySelectorAll('.audit h2, .audit li')]) {
      gsap.from(el, {
        opacity: 0, y: 24, duration: .85, ease: 'power3.out', clearProps: 'transform,opacity',
        scrollTrigger: { trigger: el, start: 'top 96%', once: true }
      });
    }
    const art = document.querySelector('.walkthrough__art img');
    gsap.to(art, {
      y: () => art.parentElement.clientHeight - art.offsetHeight, ease: 'none',
      scrollTrigger: { trigger: '.walkthrough', start: 'top bottom', end: 'bottom top', scrub: .7, invalidateOnRefresh: true }
    });
    gsap.from('.watch', {
      scale: .92, opacity: 0, duration: .8, ease: 'power3.out',
      scrollTrigger: { trigger: '.walkthrough', start: 'top 70%', once: true }
    });
  });

  // Sticky on larger screens. Stacked previews on phones scroll with the page.
  motion.add({
    wide: '(min-width: 961px) and (min-height: 560px)',
    animate: '(prefers-reduced-motion: no-preference)'
  }, context => {
    if (!context.conditions.animate) return;
    const section = document.querySelector('.comparison');
    const pages = gsap.utils.toArray('.comparison__page');
    const pan = page => page.parentElement.clientHeight - page.offsetHeight;
    if (context.conditions.wide) {
      section.classList.add('has-tour');
      const tour = gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: section, start: 'top top', end: 'bottom bottom',
          scrub: .6, invalidateOnRefresh: true
        }
      });
      tour.to(pages, { y: (_, page) => pan(page) }, 0)
        .from('.comparison .responsive__meter i', { scaleX: 0 }, 0);
    } else {
      for (const page of pages) {
        gsap.to(page, {
          y: () => pan(page) * .35, ease: 'none',
          scrollTrigger: {
            trigger: page.parentElement, start: 'top 12%', end: 'bottom top',
            scrub: .5, invalidateOnRefresh: true
          }
        });
      }
    }
    return () => section.classList.remove('has-tour');
  });
  ScrollTrigger.refresh();
}
