import '../../../assets/js/case-reel.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const guide = document.querySelector('.guide');
const chapters = [...guide.querySelectorAll('.guide__item')].map(item => ({
  button: item.querySelector('button'),
  text: item.querySelector('p'),
  art: item.querySelector('a')
}));

// Keep the diagram and its corresponding text together, including after lightbox navigation.
function showChapter(selected, expand = true, animate = false) {
  for (const { button, text, art } of chapters) {
    const current = selected.art === art;
    art.hidden = !current;
    text.hidden = !(expand && current);
    button.setAttribute('aria-expanded', String(!text.hidden));
    if (current) art.setAttribute('aria-current', 'true');
    else art.removeAttribute('aria-current');
  }
  if (animate && window.gsap && !reduced.matches && expand) {
    gsap.fromTo([selected.art, selected.text], { opacity: .25, y: 12 }, {
      opacity: 1, y: 0, duration: .5, ease: 'power3.out', overwrite: true,
      clearProps: 'opacity,transform'
    });
  }
  window.ScrollTrigger?.refresh();
}

guide.classList.add('is-ready');
showChapter(chapters[0]);
chapters.forEach(chapter => {
  chapter.button.addEventListener('click', () => showChapter(chapter, chapter.text.hidden, true));
  chapter.art.addEventListener('viewerselect', () => showChapter(chapter));
});

// The shared case-study player handles in-view playback and remembers manual pauses.
const player = document.querySelector('.launch__player');
// The brand guide above collapses during setup. Recheck incoming links to
// the film after the browser and ScrollTrigger have both measured the page.
if (location.hash === '#launch') {
  window.addEventListener('pageshow', async () => {
    await document.fonts.ready;
    requestAnimationFrame(() => {
      if (location.hash === '#launch' && player.getBoundingClientRect().top >= innerHeight) {
        document.getElementById('launch').scrollIntoView({ behavior: 'instant' });
      }
    });
  }, { once: true });
}
const film = player.querySelector('video');
const play = player.querySelector('[data-film]');
const sound = player.querySelector('.launch__sound');
const expand = player.querySelector('.launch__expand');
const seek = player.querySelector('.launch__seek');
const elapsed = player.querySelector('.launch__time');
let preparingSeek = false;

function syncTime() {
  if (preparingSeek) return;
  const time = film.currentTime;
  seek.value = time;
  seek.style.setProperty('--played', 100 * time / seek.max + '%');
  seek.setAttribute('aria-valuetext', Math.floor(time) + ' of ' + seek.max + ' seconds');
  elapsed.textContent = '00:' + String(Math.floor(time)).padStart(2, '0');
}

film.addEventListener('timeupdate', syncTime);
seek.addEventListener('input', async () => {
  if (preparingSeek) return;
  // Static preview servers without byte ranges report a seekable duration of zero.
  // Only load a local blob if someone actually scrubs an unseekable stream.
  if (!film.src && (!film.seekable.length || !film.seekable.end(0))) {
    preparingSeek = true;
    try {
      const response = await fetch(film.querySelector('source').src);
      if (!response.ok) throw new Error('Film unavailable');
      const blob = await response.blob();
      const resume = !film.paused;
      film.src = URL.createObjectURL(blob);
      film.preload = 'auto';
      if (resume) film.play().catch(() => {});
    } catch {
      seek.disabled = true;
    } finally {
      preparingSeek = false;
    }
  }
  film.currentTime = seek.valueAsNumber;
  syncTime();
});
film.addEventListener('click', () => play.click());
sound.addEventListener('click', () => { film.muted = !film.muted; });
film.addEventListener('volumechange', () => {
  sound.classList.toggle('audible', !film.muted);
  sound.setAttribute('aria-label', film.muted ? 'Unmute film' : 'Mute film');
});

if (document.fullscreenEnabled) {
  expand.addEventListener('click', async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await player.requestFullscreen();
  });
  document.addEventListener('fullscreenchange', () => {
    expand.setAttribute('aria-label', document.fullscreenElement === player ? 'Exit fullscreen' : 'Enter fullscreen');
  });
} else if (film.webkitEnterFullscreen) {
  expand.addEventListener('click', () => film.webkitEnterFullscreen());
} else {
  expand.hidden = true;
}
if (!play.hidden) {
  film.controls = false;
  player.classList.add('is-ready');
  syncTime();
}

if (window.gsap && window.ScrollTrigger) {
  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.to('.portrait img', {
      scale: 1.085, ease: 'none', transformOrigin: '12% 66%',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .4 }
    });
    gsap.from('.phone-banner img', {
      scale: 1.13, ease: 'none',
      scrollTrigger: { trigger: '.phone-banner', start: 'top bottom', end: 'center center', scrub: .55 }
    });
    // Open the frame with the scroll, then let the film run at its own speed.
    gsap.timeline({
      defaults: { ease: 'none', duration: 1 },
      scrollTrigger: { trigger: '.launch__frame', start: 'top bottom', end: 'center 98%', scrub: .32 }
    })
      .fromTo('.launch__frame', { clipPath: 'inset(33% 16% 33% 16%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }, 0)
      .from(film, { scale: 1.13 }, 0);
    gsap.from('.launch .section-head', {
      y: 24, opacity: 0, duration: .75, ease: 'power3.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '.launch', start: 'top 94%', once: true }
    });
  });

  motion.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const hero = document.querySelector('.hero');
    const wave = hero.querySelector('.hero__mark img');
    const moveX = gsap.quickTo(wave, 'xPercent', { duration: 1.2, ease: 'power3.out' });
    const moveY = gsap.quickTo(wave, 'yPercent', { duration: .85, ease: 'power3.out' });
    const steer = event => {
      const rect = hero.getBoundingClientRect();
      moveX(((event.clientX - rect.left) / rect.width - .5) * 8);
      moveY(((event.clientY - rect.top) / rect.height - .5) * 11);
    };
    const reset = () => { moveX(0); moveY(0); };
    hero.addEventListener('pointermove', steer);
    hero.addEventListener('pointerleave', reset);

    const board = document.querySelector('.social-board');
    const lens = board.querySelector('.lens');
    const reveal = gsap.fromTo(lens, { scale: .55, autoAlpha: 0 }, {
      scale: 1, autoAlpha: 1, ease: 'power3.out', duration: .32, paused: true
    });
    // Offset the enlarged copy around the pointer so each feature stays under the lens.
    const magnify = event => {
      const bounds = board.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const radius = lens.offsetWidth / 2;
      const zoom = 2;
      gsap.set(lens, {
        x: x - radius, y: y - radius,
        backgroundSize: bounds.width * zoom + 'px auto',
        backgroundPosition: (radius - x * zoom) + 'px ' + (radius - y * zoom) + 'px'
      });
    };
    const enter = event => { magnify(event); reveal.play(); };
    const leave = () => reveal.reverse();
    board.addEventListener('pointerenter', enter);
    board.addEventListener('pointermove', magnify);
    board.addEventListener('pointerleave', leave);
    return () => {
      hero.removeEventListener('pointermove', steer);
      hero.removeEventListener('pointerleave', reset);
      board.removeEventListener('pointerenter', enter);
      board.removeEventListener('pointermove', magnify);
      board.removeEventListener('pointerleave', leave);
    };
  });
}
