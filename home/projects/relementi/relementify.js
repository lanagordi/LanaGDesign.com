// Scale the site's desktop viewport to the bezel without intercepting wheel or touch input.
const site = document.querySelector('.hero__site');
new ResizeObserver(([{ contentRect }]) => {
  site.style.transform = `scale(${contentRect.width / site.width}, ${contentRect.height / site.height})`;
}).observe(site.parentElement);

if (window.gsap && window.ScrollTrigger) {
  const motion = gsap.matchMedia();
  const scene = document.querySelector('#plugin-visualization');
  const layers = scene.querySelector('.workspace__layers');

  // Match the original editor's 1–1.2 zoom independently of the shared opening mask.
  motion.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    const travel = () => window.innerHeight + scene.offsetHeight;
    gsap.to('.workspace', {
      scale: 1.2, ease: 'none',
      scrollTrigger: {
        trigger: scene, scrub: .45,
        start: () => 'top bottom-=' + travel() * .19,
        end: () => 'top bottom-=' + travel() * .76
      }
    });
  });

  // The source measures the pointer against the viewport, with ±20° at its edges.
  motion.add('(any-pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const reset = () => layers.style.removeProperty('--tilt');
    function tilt(event) {
      if (event.pointerType === 'touch') return;
      const x = 40 * (event.clientX / window.innerWidth - .5);
      const y = 40 * (.5 - event.clientY / window.innerHeight);
      layers.style.setProperty('--tilt', `rotateX(${y}deg) rotateY(${x}deg)`);
    }
    function stop() {
      window.removeEventListener('pointermove', tilt);
      window.removeEventListener('blur', reset);
      document.documentElement.removeEventListener('pointerleave', reset);
      reset();
    }
    ScrollTrigger.create({
      trigger: scene, start: 'top bottom', end: 'bottom top',
      onToggle({ isActive }) {
        if (!isActive) return stop();
        window.addEventListener('pointermove', tilt, { passive: true });
        window.addEventListener('blur', reset);
        document.documentElement.addEventListener('pointerleave', reset);
      }
    });
    return stop;
  });

  motion.add('(prefers-reduced-motion: no-preference)', () => {
    // Scale the heading with the shared 12% inset so the opening mask never cuts off the text.
    gsap.from('.showcase__scene header', {
      scale: .76, ease: 'none',
      scrollTrigger: { trigger: scene, start: 'top 96%', end: 'center 46%', scrub: .5 }
    });
    gsap.from('.palette li', {
      scaleY: 0, transformOrigin: 'bottom', duration: .74, stagger: .065, clearProps: 'transform,transformOrigin',
      ease: 'power3.out', scrollTrigger: { trigger: '.palette', start: 'top 92%', once: true }
    });
  });
}

const cinema = document.querySelector('.cinema');
const screen = cinema.querySelector('.cinema__screen');
const demo = document.querySelector('.demo video');
let resumeDemo = false;

for (const film of document.querySelectorAll('.film')) {
  if (cinema.showModal) film.setAttribute('aria-haspopup', 'dialog');
  film.addEventListener('click', event => {
    if (!cinema.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const id = new URL(film.href).searchParams.get('v');
    const frame = document.createElement('iframe');
    frame.title = film.querySelector('h3').textContent;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0';
    cinema.querySelector('a').href = film.href;
    cinema.querySelector('h2').textContent = frame.title;
    resumeDemo = !demo.paused;
    demo.pause();
    cinema.showModal();
    screen.replaceChildren(frame);
  });
}

cinema.querySelector('button').addEventListener('click', () => cinema.close());
cinema.addEventListener('click', event => {
  if (event.target === cinema) cinema.close();
});
cinema.addEventListener('close', () => {
  screen.replaceChildren();
  if (resumeDemo && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    demo.play().catch(() => {});
  }
});
