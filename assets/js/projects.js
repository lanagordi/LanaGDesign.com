// Projects page. Needs gsap, ScrollTrigger, SplitText, ScrambleTextPlugin.
gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
await document.fonts.ready;

if (!reduced) {
  // heading: kicker decodes, title rises letter by letter
  const kicker = document.querySelector('.pj-kicker span');
  const title = SplitText.create('.pj-title', { type: 'words,chars', mask: 'chars' });
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from('.nav > *', { y: -16, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0)
    .to(kicker, { duration: 1.1, scrambleText: { text: kicker.textContent, chars: '01<>/_', revealDelay: 0.25, speed: 0.6 } }, 0.1)
    .from(title.chars, { yPercent: 115, duration: 1.3, stagger: 0.022 }, 0.15)
    .from('.pj-count', { autoAlpha: 0, y: 10, duration: 0.8 }, 0.6);

  // The archive opens on demand and has no layout to measure on page load.
  gsap.utils.toArray('.pj > .pj-grid > .pj-card').forEach(card => {
    gsap.from(card, {
      scrollTrigger: { trigger: card, start: 'top 94%' },
      y: 20, opacity: 0, duration: 0.7, ease: 'power2.out',
    });
  });
}
