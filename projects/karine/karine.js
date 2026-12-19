import '../../assets/js/case-reel.js';

const logo = document.querySelector('.brand__wordmark');
document.querySelectorAll('.palette button').forEach(button => {
  button.addEventListener('click', () => {
    logo.style.backgroundColor = button.dataset.color;
    logo.classList.toggle('reverse', !button.classList.contains('light'));
  });
});

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    gsap.to('.hero__display img', {
      yPercent: -15, ease: 'power2.inOut',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 18%', scrub: .5 }
    });

    const tour = document.querySelector('.tour');
    tour.classList.add('is-scrolling');
    const scroll = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: tour, start: 'top top', end: 'bottom bottom', scrub: .35, invalidateOnRefresh: true
      }
    });
    // Section tops in the original 1440px and 390px layouts. The gallery
    // takes more space on mobile, so each chapter needs its own travel distance.
    const stops = [
      [0, 0, 0], [.12, 865, 844], [.22, 1540, 1494], [.49, 3045, 3768],
      [.57, 3595, 4318], [.71, 4543, 5489], [.87, 5718, 6435], [1, 6269, 7398]
    ];
    const screens = tour.querySelectorAll('.tour__screen img');
    const captureHeights = [7134, 8242];
    stops.slice(1).forEach(([time, desktop, mobile], index) => {
      const start = stops[index][0];
      scroll.to(screens, {
        duration: time - start,
        y: (i, img) => time === 1
          ? img.parentElement.clientHeight - img.clientHeight
          : -img.clientHeight * [desktop, mobile][i] / captureHeights[i]
      }, start);
    });
    scroll.from('.tour__progress i', { scaleX: 0, duration: 1 }, 0);

    gsap.from('.studio img', {
      scale: 1.12, ease: 'none',
      scrollTrigger: { trigger: '.studio', start: 'top bottom', end: 'center center', scrub: .5 }
    });
    ScrollTrigger.refresh();
    return () => tour.classList.remove('is-scrolling');
  });
}
