/** Articles entrance and overlap motion; the page works without GSAP. */
export function createArticlesMotion(root) {
  const {gsap, ScrollTrigger} = window;
  if (!root || !gsap || !ScrollTrigger) return {setEnabled() {}};
  gsap.registerPlugin(ScrollTrigger);

  const hero = root.querySelector('.articles-hero');
  const section = root.querySelector('.articles-grid-section');
  const cards = [...root.querySelectorAll('.article-card')];
  if (!hero || !section || !cards.length) return {setEnabled() {}};

  let enabled = false;
  let media;
  const headerHeight = () => document.querySelector('.site-header')?.offsetHeight ||
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header')) || 96;

  function reveal(targets, trigger, stagger = .09) {
    if (!targets.length || trigger.getBoundingClientRect().bottom < headerHeight()) return;
    gsap.fromTo(targets, {autoAlpha: 0, y: 26}, {
      autoAlpha: 1, y: 0, duration: .85, stagger,
      ease: 'power2.out', clearProps: 'opacity,visibility,transform',
      scrollTrigger: {trigger, start: 'top 91%', once: true},
    });
  }

  function mount() {
    media = gsap.matchMedia();
    media.add({desktop: '(min-width: 1000px) and (min-height: 700px)'}, context => {
      if (context.conditions.desktop) {
        ScrollTrigger.create({
          id: 'articles-hero-overlap', trigger: hero, pin: true, pinSpacing: false,
          start: () => `top top+=${headerHeight()}`, endTrigger: section,
          end: () => `top top+=${headerHeight()}`, invalidateOnRefresh: true,
        });
        gsap.to(hero.querySelector('.articles-hero-media img'), {
          scale: 1.035, ease: 'none',
          scrollTrigger: {trigger: hero, start: () => `top top+=${headerHeight()}`,
            endTrigger: section, end: () => `top top+=${headerHeight()}`, scrub: .6},
        });
      }
      reveal([...hero.querySelector('.articles-hero-copy-inner').children], hero, .13);
      // Group by rendered rows so each new row appears as it enters the viewport.
      const rows = [];
      cards.forEach(card => {
        const top = card.getBoundingClientRect().top;
        const row = rows.find(item => Math.abs(item.top - top) < 8);
        if (row) row.cards.push(card);
        else rows.push({top, cards: [card]});
      });
      rows.forEach(row => reveal(row.cards, row.cards[0], .12));
    }, root);
    ScrollTrigger.refresh();
  }

  function setEnabled(value) {
    if (enabled === value) return;
    enabled = value;
    media?.revert();
    media = undefined;
    if (enabled) mount();
  }
  document.fonts.ready.then(() => { if (enabled) ScrollTrigger.refresh(); });
  addEventListener('load', () => { if (enabled) ScrollTrigger.refresh(); }, {once: true});
  return {setEnabled};
}
