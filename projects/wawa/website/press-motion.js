/** Press-page motion uses the same rhythm and hero overlap as Our Story. */
export function createPressMotion(root) {
  const {gsap, ScrollTrigger} = window;
  if (!root || !gsap || !ScrollTrigger) return {setEnabled() {}};
  gsap.registerPlugin(ScrollTrigger);

  const hero = root.querySelector('.press-hero');
  const publications = root.querySelector('.press-publications');
  const videos = root.querySelector('.press-videos');
  if (!hero || !publications || !videos) return {setEnabled() {}};

  let enabled = false;
  let media;
  const headerHeight = () => document.querySelector('.site-header')?.offsetHeight ||
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header')) || 96;

  function reveal(targets, trigger, stagger = .09) {
    const elements = targets.filter(Boolean);
    if (!elements.length || !trigger || trigger.getBoundingClientRect().bottom < headerHeight()) return;
    gsap.fromTo(elements, {autoAlpha: 0, y: 26}, {
      autoAlpha: 1, y: 0, duration: .85, stagger,
      ease: 'power2.out', clearProps: 'opacity,visibility,transform',
      scrollTrigger: {trigger, start: 'top 91%', once: true},
    });
  }

  function revealRows(section) {
    const cards = [...section.querySelectorAll('.press-card')];
    const rows = [];
    cards.forEach(card => {
      const top = card.getBoundingClientRect().top;
      const row = rows.find(item => Math.abs(item.top - top) < 8);
      if (row) row.cards.push(card);
      else rows.push({top, cards: [card]});
    });
    rows.forEach(row => reveal(row.cards, row.cards[0], .12));
  }

  function mount() {
    media = gsap.matchMedia();
    media.add({desktop: '(min-width: 1000px) and (min-height: 700px)'}, context => {
      if (context.conditions.desktop) {
        ScrollTrigger.create({
          id: 'press-hero-overlap', trigger: hero, pin: true, pinSpacing: false,
          start: () => `top top+=${headerHeight()}`, endTrigger: publications,
          end: () => `top top+=${headerHeight()}`, invalidateOnRefresh: true,
        });
        gsap.to(hero.querySelector('.press-hero-image'), {
          scale: 1.035, ease: 'none',
          scrollTrigger: {trigger: hero, start: () => `top top+=${headerHeight()}`,
            endTrigger: publications, end: () => `top top+=${headerHeight()}`, scrub: .6},
        });
      }
      reveal([...hero.querySelector('.press-hero-copy').children], hero, .13);
      revealRows(publications);
      reveal([...videos.querySelector('.press-section-heading').children], videos);
      revealRows(videos);
    }, root);
    ScrollTrigger.refresh();
  }

  function setEnabled(value) {
    if (value === enabled) return;
    enabled = value;
    media?.revert();
    media = undefined;
    if (enabled) mount();
  }

  document.fonts.ready.then(() => { if (enabled) ScrollTrigger.refresh(); });
  addEventListener('load', () => { if (enabled) ScrollTrigger.refresh(); }, {once: true});
  return {setEnabled};
}
