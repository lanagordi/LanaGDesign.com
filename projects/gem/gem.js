const field = document.querySelector('.duet');
const stage = field.querySelector('.duet__stage');
const still = field.querySelector('.duet__still');
const canvas = field.querySelector('canvas');
const button = field.querySelector('button');
const [arms, mark] = still.querySelectorAll('img');

// The first pin measurement can reset a direct section link to the page top.
const initialSection = document.getElementById(location.hash.slice(1));
if (initialSection?.matches('main > [id], #street-poster')) {
  window.addEventListener('pageshow', async event => {
    if (event.persisted) return;
    await document.fonts.ready;
    requestAnimationFrame(() => {
      if (scrollY === 0 && location.hash === '#' + initialSection.id) {
        initialSection.scrollIntoView({ behavior: 'instant' });
      }
    });
  }, { once: true });
}

const cinema = document.querySelector('.cinema');
const viewer = document.querySelector('.viewer');
const walkthrough = document.querySelector('.walkthrough');
const poster = document.querySelector('.street__art');

// Keep the full-resolution still available behind the film for gallery zoom.
viewer.querySelector('.viewer__canvas').append(document.querySelector('.street .film-slot').cloneNode(true));
document.addEventListener('viewerselect', event => {
  viewer.classList.toggle('has-street-film', event.target === poster);
});

if (cinema.showModal) {
  cinema.querySelector('.film-slot').append(walkthrough.querySelector('video').cloneNode());
  walkthrough.setAttribute('aria-haspopup', 'dialog');
  walkthrough.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    cinema.showModal();
  });
  cinema.querySelector('button').addEventListener('click', () => cinema.close());
  cinema.addEventListener('click', event => {
    if (event.target === cinema) cinema.close();
  });
}

// The two silent previews play independently, even when both are in the viewport.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clips = new Map();
const syncClips = () => {
  const dialog = document.querySelector('dialog[open]');
  const blocked = document.hidden || document.querySelector('.menu.is-open');
  clips.forEach((clip, video) => {
    const play = !blocked && clip.inView && clip.dialog === dialog && !clip.paused;
    video.autoplay = play;
    if (play && video.paused) video.play().catch(clip.updateButton);
    else if (!play && !video.paused) video.pause();
  });
};
const visibility = new IntersectionObserver(entries => {
  for (const entry of entries) {
    clips.get(entry.target).inView = entry.intersectionRatio >= .25;
  }
  syncClips();
}, { threshold: .25 });

document.querySelectorAll('video[data-loop]').forEach(video => {
  const control = document.createElement('button');
  control.type = 'button';
  control.className = 'player';
  video.closest('.film-slot').append(control);
  const clip = {
    dialog: video.closest('dialog'),
    inView: false,
    paused: reducedMotion.matches,
    updateButton() {
      control.classList.toggle('is-playing', !video.paused);
      control.setAttribute('aria-label', (video.paused ? 'Play ' : 'Pause ') + video.dataset.loop);
    }
  };
  video.muted = true;
  clips.set(video, clip);
  clip.updateButton();
  video.addEventListener('play', clip.updateButton);
  video.addEventListener('pause', clip.updateButton);
  control.addEventListener('click', event => {
    event.stopPropagation();
    clip.paused = !video.paused;
    syncClips();
  });
  visibility.observe(video);
});
document.addEventListener('visibilitychange', syncClips);
reducedMotion.addEventListener('change', () => {
  clips.forEach(clip => { clip.paused = reducedMotion.matches; });
  syncClips();
});
const overlays = new MutationObserver(syncClips);
document.querySelectorAll('dialog, .menu').forEach(el => {
  overlays.observe(el, { attributeFilter: ['open', 'class'] });
});

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    // The source contact sheet has nine portraits separated by black gutters.
    const sheet = document.querySelector('.hero__mark img');
    const cuts = [0, 142, 270, 398, 526, 653, 780, 907, 1036, 1189];
    const portraits = cuts.slice(1).map((end, i) => {
      const strip = i ? sheet.cloneNode() : sheet;
      if (i) {
        strip.className = 'portrait';
        sheet.after(strip);
      }
      strip.style.clipPath = `inset(0 ${100 - end / 1189 * 100}% 0 ${cuts[i] / 1189 * 100}%)`;
      return strip;
    });
    if (scrollY < 10) {
      gsap.from(portraits, {
        yPercent: i => i % 2 ? 25 : -25, opacity: 0, duration: 1.25,
        ease: 'power3.out', stagger: { each: .07, from: 'center' }
      });
    }
    // Scrub the Hebrew homepage to its footer, using the laptop's rendered size.
    const hero = document.querySelector('.hero');
    const display = hero.querySelector('.hero__display');
    const site = display.querySelector('.hero__site');
    const travel = () => site.offsetHeight - display.clientHeight;
    gsap.to(site, {
      y: () => -travel(), ease: 'none',
      scrollTrigger: {
        trigger: hero, pin: true, start: () => Math.max(0, hero.offsetHeight - innerHeight),
        end: () => '+=' + gsap.utils.clamp(innerHeight * 1.25, innerHeight * 2.4, travel() * .8),
        scrub: .45, invalidateOnRefresh: true, refreshPriority: 2
      }
    });
    gsap.to('.hero__mark', {
      yPercent: -14, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .5 }
    });

    // Keep the same scroll length if the WebGL scene loads late or loses its context.
    field.classList.add('has-motion');
    const motion = { left: 0, right: 0, reveal: 0, dissolve: 0 };
    const score = gsap.timeline({
      scrollTrigger: { trigger: field, start: 'top 85%', end: 'bottom 14%', scrub: .3, refreshPriority: 1 }
    });
    score.to(motion, { left: 1, duration: .29, ease: 'power2.out' }, 0)
      .to(motion, { right: 1, duration: .27, ease: 'power2.out' }, .045)
      .to(motion, { reveal: 1, duration: .165, ease: 'power2.inOut' }, .16)
      .to(motion, { dissolve: 1, duration: .26, ease: 'power1.inOut' }, .607)
      .to(button, { autoAlpha: 0, duration: .07 }, .65)
      .set(motion, { dissolve: 1 }, 1);

    // Also animate the two halves in browsers without WebGL.
    const lower = arms.cloneNode();
    lower.alt = '';
    lower.className = 'duet__lower';
    arms.after(lower);
    score.from(arms, { xPercent: -52, duration: .29, ease: 'power2.out' }, 0)
      .from(lower, { xPercent: 54, duration: .27, ease: 'power2.out' }, .045)
      .from(mark, { opacity: 0, scale: .25, duration: .165, ease: 'power2.out' }, .16)
      .to(still, { opacity: 0, duration: .26 }, .607);

    let disposed = false;
    let scene;
    const showScene = () => {
      field.classList.add('is-live');
      button.hidden = false;
    };
    const showStill = () => {
      field.classList.remove('is-live');
      button.hidden = true;
    };
    const context = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (context) {
      canvas.addEventListener('webglcontextlost', showStill);
      canvas.addEventListener('webglcontextrestored', showScene);
      Promise.all([import('./duet.js?v=2'), arms.decode(), mark.decode()]).then(([module]) => {
        if (disposed) return;
        scene = module.createDuet({ stage, context, motion, arms, mark });
        showScene();
      }).catch(error => console.warn('Using the flat GEM artwork.', error));
    }
    return () => {
      disposed = true;
      sheet.style.removeProperty('clip-path');
      portraits.slice(1).forEach(strip => strip.remove());
      scene?.dispose();
      canvas.removeEventListener('webglcontextlost', showStill);
      canvas.removeEventListener('webglcontextrestored', showScene);
      lower.remove();
      field.classList.remove('has-motion');
      showStill();
    };
  });
}
