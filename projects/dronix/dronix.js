// The project and its jump links work without motion or scripting.
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  const scene = document.querySelector('.cover__scene');
  const steps = gsap.utils.toArray('.steps a');

  // Use the same order for anchor navigation, keyboard navigation and scrolling.
  function markStep(index) {
    steps.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
  }
  markStep(0);
  steps.forEach((link, i) => {
    if (i === 0) return;
    ScrollTrigger.create({
      trigger: link.hash, start: 'top 48%',
      onEnter: () => markStep(i),
      onLeaveBack: () => markStep(i - 1)
    });
  });

  motion.add('(prefers-reduced-motion: no-preference)', () => {
    if (window.scrollY < 10 && !location.hash) {
      gsap.timeline({ defaults: { duration: 1.2, ease: 'power3.out', clearProps: 'transform,opacity,clipPath' } })
        .from('.cover__light img', { scale: 1.13, duration: 1.85 }, 0)
        .from('.product__plinth', { yPercent: 24, duration: .92 }, 0)
        .from('.product__device--map', { yPercent: -17, rotation: 7, opacity: 0 }, .09)
        .from('.product__device--home', { xPercent: -8, yPercent: -10, rotation: -6, opacity: 0 }, .23)
        .from('.product__type', { clipPath: 'inset(100% 0 0 85%)', duration: 1.05 }, .36)
        .from('.cover__line > *', { yPercent: 55, opacity: 0, stagger: .095, duration: .88 }, .29)
        .from('.hero__cue, .cover__meta', { opacity: 0, duration: .75 }, .6);
    }

    // Scroll moves the whole set. Pointer tilt is applied to an independent inner layer.
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: scene, start: 'top top', end: 'bottom top', scrub: .55 }
    })
      .to('.product', { yPercent: 19, scale: 1.14 }, 0)
      .to('.product__type', { yPercent: -30 }, 0)
      .to('.cover__light', { scale: 1.14, yPercent: 8 }, 0)
      .to('.cover__scene', { opacity: .35, ease: 'power2.in' }, 0);

    // The shared case study script animates headings, body copy and Visual identity.
    const enter = (target, from, trigger = target) => gsap.from(target, {
      opacity: 0, y: 32, duration: .95, ease: 'power3.out', clearProps: 'transform,opacity,clipPath',
      scrollTrigger: { trigger, start: 'top 92%', once: true },
      ...from
    });

    enter('.overview__art', { y: 68, rotation: -7 });
    enter('.stages li', { stagger: .095 }, '.stages');
    enter('.persona__portrait', { y: 0, clipPath: 'inset(100% 0 0 0)', duration: 1.2 });
    enter('.pain__grid > div', { stagger: .12 }, '.pain__grid');
    enter('.flow__board', { y: 0, clipPath: 'inset(0 47% 0 47%)', duration: 1.25 });
    enter('.drafts .study', { rotation: i => i ? 3 : -3, stagger: .17 }, '.drafts');
    enter('.drafts__arrow', { y: 0, scale: .5, delay: .28 });
    enter('.testing__art', { rotation: 3, y: 55 });
    enter('.findings li', { stagger: .09, y: 18 }, '.findings');
    enter('.screens__art', { y: 65, scale: .95, duration: 1.35 });
    enter('.steps a', { y: 14, stagger: .075 }, '.steps');

    function drift(target, trigger, from, to) {
      gsap.fromTo(target, from, {
        ...to, ease: 'none',
        scrollTrigger: { trigger, start: 'top bottom', end: 'bottom top', scrub: .55 }
      });
    }
    drift('.overview__art img', '.overview__art', { yPercent: 4 }, { yPercent: -5 });
    drift('.persona__portrait img', '.persona', { scale: 1.16, yPercent: -6 }, { scale: 1.16, yPercent: 6 });
    drift('.screens__light', '.screens', { yPercent: -9 }, { yPercent: 9 });
    drift('.mountains img', '.mountains', { yPercent: -6, scale: 1.15 }, { yPercent: 6, scale: 1.15 });

    gsap.utils.toArray('.journey__story figure').forEach((figure, index) => {
      const art = figure.querySelector('a');
      enter(art, { y: 60, rotation: index % 2 ? 4 : -4, duration: 1.2 }, figure);
      drift(art.querySelector('img'), figure, { yPercent: 5 }, { yPercent: -6 });
    });
  });

  motion.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const follow = (target, prop) => gsap.quickTo(target, prop, { duration: .85, ease: 'power3.out' });
    const tilt = follow('.product__camera', 'rotationY');
    const pitch = follow('.product__camera', 'rotationX');
    const pan = follow('.product__camera', 'xPercent');
    const lightX = follow('.cover__glow', 'xPercent');
    const lightY = follow('.cover__glow', 'yPercent');
    const backdrop = follow('.cover__light img', 'xPercent');

    function pose(x, y) {
      tilt(x * 10);
      pitch(-y * 4);
      pan(x * 3);
      backdrop(-x * 2.5);
      lightX(x * 40);
      lightY(y * 32);
    }
    function point(event) {
      const rect = scene.getBoundingClientRect();
      pose((event.clientX - rect.left) / rect.width * 2 - 1, (event.clientY - rect.top) / rect.height * 2 - 1);
    }
    const center = () => pose(0, 0);
    scene.addEventListener('pointermove', point);
    scene.addEventListener('pointerleave', center);
    return () => {
      scene.removeEventListener('pointermove', point);
      scene.removeEventListener('pointerleave', center);
    };
  });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
