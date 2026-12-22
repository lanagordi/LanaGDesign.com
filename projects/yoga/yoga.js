const { gsap, ScrollTrigger } = window;

if (gsap && ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    if (window.scrollY < 10) {
      gsap.from('.hero__display img', {
        clipPath: 'inset(0 100% 0 0)', duration: 1.25, delay: .22,
        ease: 'power3.inOut', clearProps: 'clipPath'
      });
    }
    gsap.to('#vida-letters', {
      yPercent: 38, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

    const panel = document.querySelector('.brand__art');
    const replay = panel.querySelector('.replay');
    const logo = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      // Draw the standalone figure first, then land it on the D and A.
      .from('.vida__strokes path', {
        strokeDashoffset: 1, duration: .82, stagger: .16, ease: 'power2.inOut'
      }, 0)
      .from('.vida__head', { scale: 0, transformOrigin: 'center', duration: .4 }, .65)
      .from('.vida__pose', {
        x: -243, y: 198, scale: 1.3, transformOrigin: 'center',
        duration: 1.05, ease: 'power3.inOut'
      }, 1)
      .from('.vida__name use', {
        opacity: 0, y: 64, duration: .75, stagger: .07
      }, 1.36)
      .from('.vida__studio > *', {
        opacity: 0, y: 16, duration: .48, stagger: .035
      }, 1.78);

    // Play independently so the control can restart the drawing after the entrance ends.
    const play = () => logo.restart();
    // On phones the swatches sit below the mark and enter the viewport later.
    const entrance = (trigger, start = 'top 76%') => gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      scrollTrigger: { trigger, start, once: true }
    });
    entrance(panel)
      .from(panel, { clipPath: 'inset(0 100% 0 0)', xPercent: -6, duration: .97 }, 0)
      .call(play, [], .53)
      .from(replay, { autoAlpha: 0, duration: .38 }, 2.6);
    entrance('.palette', () => matchMedia('(max-width: 740px)').matches ? 'top 92%' : 'top 76%')
      .from('.palette li', { xPercent: 101, stagger: .09, duration: 1.04 }, .06)
      .from('.palette span', { opacity: 0, stagger: .09, duration: .55, clearProps: 'opacity' }, .62);

    replay.hidden = false;
    replay.addEventListener('click', play);

    gsap.utils.toArray('.applications .post').forEach((tile, i) => {
      gsap.from(tile, {
        clipPath: 'inset(0 0 100% 0)', duration: 1.02, delay: (i % 4) * .055,
        ease: 'power3.out', clearProps: 'clipPath',
        scrollTrigger: { trigger: tile, start: 'top 96%', once: true }
      });
    });

    return () => {
      replay.removeEventListener('click', play);
      replay.hidden = true;
    };
  });

  motion.add('(min-width: 741px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo('.layouts__pair a', { yPercent: i => i ? -6 : 6 }, {
      yPercent: i => i ? 6 : -6, ease: 'none',
      scrollTrigger: { trigger: '.layouts', start: 'top bottom', end: 'bottom top', scrub: .6 }
    });
  });
  motion.add('(max-width: 740px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.utils.toArray('.layouts__pair a').forEach((sheet, i) => {
      gsap.from(sheet, {
        xPercent: i ? 8 : -8, opacity: 0, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: sheet, start: 'top 94%', once: true }
      });
    });
  });
}
