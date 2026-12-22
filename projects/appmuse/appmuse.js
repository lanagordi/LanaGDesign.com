// Keep the original YouTube links available without loading a player until requested.
const cinema = document.querySelector('.cinema');
const screen = cinema.querySelector('.cinema__screen');
if (cinema.showModal) {
  for (const link of document.querySelectorAll('[data-video]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      const frame = document.createElement('iframe');
      frame.title = cinema.querySelector('h2').textContent;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.src = 'https://www.youtube-nocookie.com/embed/' + new URL(link.href).searchParams.get('v') + '?autoplay=1&playsinline=1&rel=0';
      cinema.showModal();
      screen.replaceChildren(frame);
    });
  }
  cinema.querySelector('button').addEventListener('click', () => cinema.close());
  cinema.addEventListener('click', event => {
    if (event.target === cinema) cinema.close();
  });
  cinema.addEventListener('close', () => screen.replaceChildren());
}

const panel = document.querySelector('.brand__art');
for (const swatch of document.querySelectorAll('.palette button')) {
  const preview = () => {
    panel.style.setProperty('--preview', swatch.dataset.color);
    panel.style.setProperty('--preview-ink', getComputedStyle(swatch).color);
  };
  swatch.addEventListener('pointerenter', preview);
  swatch.addEventListener('focus', preview);
}

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    if (window.scrollY < 10) {
      gsap.from('.hero__display img', {
        clipPath: 'inset(0 100% 0 0)', duration: 1.25, delay: .16,
        ease: 'power3.inOut', clearProps: 'clipPath'
      });
    }
    gsap.to('.hero__mark', {
      yPercent: -22, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 }
    });

    // The orbit lines echo the concentric circles around the phone in the site design.
    const replay = panel.querySelector('.replay');
    const logo = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      .set('.signature__orbits', { opacity: .7 }, .15)
      .fromTo('.signature__orbits circle', { strokeDasharray: '1 1', strokeDashoffset: 1, rotation: -140, svgOrigin: '175 175' },
        { strokeDashoffset: -1, autoRound: false, rotation: 50, duration: 1.28, stagger: .08, ease: 'power2.inOut' }, .15)
      .to('.signature__orbits', { opacity: 0, duration: .5 }, .93)
      .from('.signature__ball', { x: -260, scale: .26, rotation: -210, svgOrigin: '175 175', duration: 1.1 }, 0)
      .from('.signature__ball circle', { opacity: 0, duration: .4 }, 0)
      .from('.signature__ball path', {
        rotation: i => i === 2 ? 155 : -135, scale: .06, svgOrigin: '175 175',
        stagger: .11, duration: .95, ease: 'power3.inOut'
      }, .08)
      .fromTo('.signature__name', { clipPath: 'inset(-20% 100% -20% -10%)', x: -35 },
        { clipPath: 'inset(-20% -10% -20% -10%)', x: 0, duration: .88, ease: 'power3.inOut' }, .62);

    const play = () => logo.restart();
    gsap.timeline({ scrollTrigger: { trigger: panel, start: 'top 80%', once: true } })
      .from(panel, { xPercent: -28, clipPath: 'inset(0 100% 0 0)', duration: 1, ease: 'power3.inOut' }, 0)
      .call(play, [], .46)
      .from(replay, { autoAlpha: 0, duration: .35 }, 1.75);
    gsap.from('.palette li', {
      xPercent: 101, stagger: .09, duration: 1, ease: 'power3.inOut',
      scrollTrigger: { trigger: '.palette', start: 'top 80%', once: true }
    });
    replay.hidden = false;
    replay.addEventListener('click', play);
    return () => {
      replay.removeEventListener('click', play);
      replay.hidden = true;
    };
  });

  motion.add({
    wide: '(min-width: 961px) and (min-height: 560px)',
    animate: '(prefers-reduced-motion: no-preference)'
  }, context => {
    if (!context.conditions.animate) return;
    const section = document.querySelector('.comparison');
    const pages = gsap.utils.toArray('.comparison__page');
    const pan = page => page.parentElement.clientHeight - page.offsetHeight;
    for (const column of section.querySelectorAll('.comparison__column')) {
      gsap.from(column, {
        opacity: 0, y: 28, duration: .85, ease: 'power3.out', clearProps: 'transform,opacity',
        scrollTrigger: { trigger: column, start: 'top 96%', once: true }
      });
    }
    if (context.conditions.wide) {
      section.classList.add('has-tour');
      gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: section, start: 'top top', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true
        }
      })
        .to(pages, { y: (_, page) => pan(page) }, 0)
        .from('.comparison .responsive__meter i', { scaleX: 0 }, 0);
    } else {
      for (const page of pages) {
        gsap.to(page, {
          y: () => pan(page) * .4, ease: 'none',
          scrollTrigger: {
            trigger: page.parentElement, start: 'top 12%', end: 'bottom top', scrub: .5, invalidateOnRefresh: true
          }
        });
      }
    }
    return () => section.classList.remove('has-tour');
  });

  motion.add({
    compact: '(max-width: 740px)',
    animate: '(prefers-reduced-motion: no-preference)'
  }, context => {
    if (!context.conditions.animate) return;
    // Split at the original gutters so every post and slide stays intact.
    const copies = [];
    const boards = document.querySelectorAll('.board');
    for (const board of boards) {
      board.classList.add('has-rows');
      const img = board.querySelector('img');
      const cuts = board.classList.contains('board--posts') ? [0, 294, 561, 790] : [0, 248, 508, 757];
      const rows = [img, img.cloneNode(), img.cloneNode()];
      rows.slice(1).forEach(copy => {
        copy.alt = '';
        board.append(copy);
        copies.push(copy);
      });
      gsap.set(rows, {
        clipPath: i => 'inset(' + cuts[i] / cuts[3] * 100 + '% 0 ' + (1 - cuts[i + 1] / cuts[3]) * 100 + '% 0)'
      });
      if (context.conditions.compact) {
        // Enlarge the small-format artwork and scroll across the full board on phones.
        const edge = () => board.clientWidth - img.offsetWidth;
        gsap.fromTo(rows, { x: i => i === 1 ? edge() : 0 }, {
          x: i => i === 1 ? 0 : edge(), ease: 'none',
          scrollTrigger: { trigger: board, start: 'top 88%', end: 'bottom 12%', scrub: .45, invalidateOnRefresh: true }
        });
      } else {
        gsap.from(rows, {
          xPercent: i => i === 1 ? 18 : -18, opacity: 0, stagger: .12, duration: 1.2,
          ease: 'power3.out', scrollTrigger: { trigger: board, start: 'top 93%', once: true }
        });
      }
    }
    const art = document.querySelector('.walkthrough__art img');
    gsap.to(art, {
      y: () => art.parentElement.clientHeight - art.offsetHeight, ease: 'none',
      scrollTrigger: { trigger: '.walkthrough', start: 'top bottom', end: 'bottom top', scrub: .7, invalidateOnRefresh: true }
    });
    return () => {
      copies.forEach(copy => copy.remove());
      boards.forEach(board => board.classList.remove('has-rows'));
    };
  });
  ScrollTrigger.refresh();
}
