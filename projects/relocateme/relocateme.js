// Leave the original links and both test iterations available without JavaScript.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const controls = document.querySelector('.switch');
const choices = [...controls.querySelectorAll('button')];

function showVersion(id, animate = false) {
  for (const button of choices) {
    const artwork = document.getElementById(button.getAttribute('aria-controls'));
    const selected = artwork.id === id;
    button.setAttribute('aria-pressed', String(selected));
    artwork.hidden = !selected;
    if (selected && animate && !reduce.matches && window.gsap) {
      gsap.fromTo(artwork, { opacity: .35, y: 10 }, {
        opacity: 1, y: 0, duration: .45, ease: 'power3.out', overwrite: true,
        clearProps: 'transform,opacity'
      });
    }
  }
}

controls.hidden = false;
showVersion('after');
for (const button of choices) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'false') showVersion(button.getAttribute('aria-controls'), true);
  });
}

// Match the inline comparison to the last screen selected in the shared image viewer.
const comparison = document.querySelector('.compare__art');
comparison.addEventListener('viewerselect', event => showVersion(event.target.id));
document.querySelector('.all-screens').addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  document.querySelector('.pair').click();
});

const poster = document.querySelector('.film__poster');
poster.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  const player = document.createElement('iframe');
  player.title = 'Relocate.me app walkthrough by Lana Gordiievska';
  player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  const host = 'https://www.youtube-nocookie.com';
  player.src = host + '/embed/j3hStP2iHuM?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
  poster.hidden = true;
  poster.after(player);
  player.focus({ preventScroll: true });
  const pause = () => player.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":[]}', host);
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) pause();
  }).observe(player);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
});

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  const scene = document.querySelector('.cover__scene');

  motion.add('(prefers-reduced-motion: no-preference)', () => {
    if (window.scrollY < 10 && !location.hash) {
      gsap.timeline({ defaults: { duration: 1.18, ease: 'power3.out', clearProps: 'opacity,transform' } })
        .from('.architecture img', { scale: 1.14, duration: 1.8 }, 0)
        .from('.stage__base', { yPercent: 22, duration: .9 }, 0)
        .from('.map a', { yPercent: -16, rotation: 8, opacity: 0 }, .08)
        .from('.listing a', { xPercent: -7, yPercent: -10, rotation: -6, opacity: 0 }, .19)
        .from('.stage__name', { opacity: 0, yPercent: 12 }, .28)
        .from('.cover__line > *', { yPercent: 48, opacity: 0, stagger: .08, duration: .93 }, .26)
        .from('.cover__meta, .hero__cue', { opacity: 0, duration: .8 }, .5);
    }

    // Move the set with the page. The camera inside it is reserved for the pointer.
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: scene, start: 'top top', end: 'bottom top', scrub: .5 }
    })
      .to('.architecture', { scale: 1.18, yPercent: 9 }, 0)
      .to('.stage', { scale: 1.16, yPercent: 23 }, 0)
      .to('.listing', { xPercent: -6, yPercent: -14, rotation: -6 }, 0)
      .to('.map', { xPercent: 3, yPercent: -22, rotation: 5 }, 0)
      .to(scene, { opacity: .27, ease: 'power2.in' }, 0);

    // Text reveals, viewer controls and color samples are handled by case-study.js.
    const reveal = (targets, trigger, options = {}) => gsap.from(targets, {
      y: 38, opacity: 0, duration: .92, ease: 'power3.out', clearProps: 'opacity,transform',
      scrollTrigger: { trigger, start: 'top 92%', once: true }, ...options
    });
    const drift = (target, trigger, from, to) => gsap.fromTo(target, from, {
      ...to, ease: 'none',
      scrollTrigger: { trigger, start: 'top bottom', end: 'bottom top', scrub: .55 }
    });
    reveal('.overview__art', '.overview__art', { y: 65, rotation: 3 });
    reveal('.stages li', '.stages', { stagger: .09, y: 24 });
    drift('.film__poster img', '.film', { scale: 1.16, yPercent: -6 }, { scale: 1.16, yPercent: 6 });
    drift('.search__art img', '.search__art', { yPercent: 6, rotation: -4 }, { yPercent: -6, rotation: 3 });

    // Drop the lowest note first. The nested pill keeps its resting angle at each breakpoint.
    const pile = document.querySelector('.insights__pile');
    const drop = gsap.timeline({
      scrollTrigger: { trigger: pile, start: 'center 82%', once: true }
    });
    Array.from(pile.children).forEach((note, index) => {
      const side = index % 2 ? -1 : 1;
      const start = index * .145;
      drop.from(note, {
        y: () => -note.offsetTop - note.offsetHeight * 1.4,
        xPercent: side * 7, rotation: side * 14, duration: .48, ease: 'power2.in'
      }, start)
        .from(note, { opacity: 0, duration: .2 }, start)
        .to(note, { yPercent: -19, rotation: -side * 3, duration: .13, ease: 'power2.out' }, start + .48)
        .to(note, { yPercent: 0, rotation: 0, duration: .22, ease: 'bounce.out', clearProps: 'opacity,transform' });
    });

    reveal('.charts li', '.charts', { stagger: .11 });
    drift('.portrait img', '.portrait', { scale: 1.13, yPercent: -5 }, { scale: 1.13, yPercent: 5 });
    reveal('.flow', '.flow', { scale: .95 });
    drift('.drafts img', '.drafts', { scale: 1.09, xPercent: -4 }, { scale: 1.09, xPercent: 4 });

    // The pin lands as the route reaches the center of the identity board.
    gsap.timeline({
      scrollTrigger: { trigger: '.locator', start: 'top 85%', end: 'center 55%', scrub: .4 }
    })
      .from('.route', { strokeDashoffset: 1, duration: 1, ease: 'none' })
      .from('.signal', { scale: .1, opacity: 0, transformOrigin: 'center', duration: .56 }, .85)
      .from('.pin', { y: -15, opacity: 0, duration: .55, ease: 'power2.out' }, .85);

    drift('.tour__backdrop img', '.tour__layout', { scale: 1.14, xPercent: -5 }, { scale: 1.14, xPercent: 5 });

    for (const step of document.querySelectorAll('.tour figure')) {
      const caption = step.querySelector('figcaption');
      const art = step.querySelector('.art');
      reveal(caption.children, caption, { stagger: .09, y: 24 });
      if (art.classList.contains('pair')) {
        drift(art.firstElementChild, art, { yPercent: 16 }, { yPercent: -12 });
        drift(art.lastElementChild, art, { yPercent: -10 }, { yPercent: 15 });
      } else {
        drift(art, step, { yPercent: 10, rotation: -3 }, { yPercent: -9, rotation: 3 });
      }
    }

    // A tap opens the survey board. A short drag stretches a single pill away from the stack.
    const events = new AbortController();
    const options = { signal: events.signal };
    let drag;
    let moved = false;
    pile.addEventListener('pointerdown', event => {
      moved = false;
      if (!event.isPrimary || event.button !== 0 || !event.target.matches('.pill') || drop.progress() < 1) return;
      const note = event.target.parentElement;
      drag = { note, id: event.pointerId, x: event.clientX, y: event.clientY };
      event.target.setPointerCapture(event.pointerId);
    }, options);
    pile.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true;
      drag.note.classList.add('is-dragging');
      gsap.set(drag.note, {
        x: 36 * Math.tanh(dx / 42), y: 28 * Math.tanh(dy / 34),
        rotation: 6 * Math.tanh(dx / 55), overwrite: true
      });
    }, options);
    pile.addEventListener('lostpointercapture', event => {
      if (drag?.id !== event.pointerId) return;
      if (moved) {
        drag.note.classList.remove('is-dragging');
        gsap.to(drag.note, {
          x: 0, y: 0, rotation: 0, duration: .72, ease: 'elastic.out(1, .48)', clearProps: 'transform'
        });
      }
      drag = null;
    }, options);
    pile.addEventListener('click', event => {
      if (!moved || !event.detail) return;
      event.preventDefault();
      event.stopPropagation();
    }, options);
    return () => {
      events.abort();
      drag?.note.classList.remove('is-dragging');
    };
  });

  motion.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const follow = (target, property) => gsap.quickTo(target, property, { duration: .86, ease: 'power3.out' });
    const tilt = follow('.stage__camera', 'rotationY');
    const pitch = follow('.stage__camera', 'rotationX');
    const pan = follow('.stage__camera', 'xPercent');
    const glowX = follow('.light', 'xPercent');
    const glowY = follow('.light', 'yPercent');
    const playX = follow('.play', 'x');
    const playY = follow('.play', 'y');
    function track(surface, move) {
      function pointer(event) {
        const frame = surface.getBoundingClientRect();
        move(2 * (event.clientX - frame.left) / frame.width - 1, 2 * (event.clientY - frame.top) / frame.height - 1);
      }
      const reset = () => move(0, 0);
      surface.addEventListener('pointermove', pointer);
      surface.addEventListener('pointerleave', reset);
      return () => {
        surface.removeEventListener('pointermove', pointer);
        surface.removeEventListener('pointerleave', reset);
      };
    }
    const resetStage = track(scene, (x, y) => {
      tilt(x * 11);
      pitch(-y * 4);
      pan(x * 3);
      glowX(x * 29);
      glowY(y * 20);
    });
    const resetPlay = track(poster, (x, y) => {
      playX(x * 30);
      playY(y * 14);
    });
    return () => { resetStage(); resetPlay(); };
  });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
