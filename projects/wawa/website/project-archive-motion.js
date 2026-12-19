/** Archive-only motion. The page remains readable and usable without GSAP. */
export function createArchiveMotion(root) {
  const {gsap, ScrollTrigger} = window;
  if (!root || !gsap || !ScrollTrigger) return {setEnabled() {}, refresh() {}};
  gsap.registerPlugin(ScrollTrigger);

  const hero = root.querySelector('.archive-hero');
  const section = root.querySelector('.archive-section');
  const grid = root.querySelector('.archive-grid');
  const cards = [...root.querySelectorAll('.archive-card')];
  if (!hero || !section || !grid) return {setEnabled() {}, refresh() {}};

  let enabled = false;
  let media;
  let observer;
  let frame = 0;
  let cardTweens = [];
  let rebuildCards = () => {};
  const headerHeight = () => document.querySelector('.site-header')?.offsetHeight ||
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header')) || 96;

  function clearCardTweens() {
    cardTweens.forEach(tween => {
      tween.scrollTrigger?.kill();
      tween.kill();
    });
    cardTweens = [];
    gsap.set(cards, {clearProps: 'opacity,visibility,transform'});
  }

  function scheduleRefresh() {
    if (!enabled || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      rebuildCards();
      ScrollTrigger.refresh();
    });
  }

  function mount() {
    root.classList.add('archive-scroll-enabled');
    media = gsap.matchMedia();
    media.add({desktop: '(min-width: 1000px) and (min-height: 700px)', mobile: '(max-width: 999px)', short: '(max-height: 699px)'}, context => {
      if (context.conditions.desktop) {
        // The archive surface passes over the held hero without adding scroll space.
        ScrollTrigger.create({
          id: 'archive-hero-overlap', trigger: hero, pin: true, pinSpacing: false,
          start: () => `top top+=${headerHeight()}`, endTrigger: section,
          end: () => `top top+=${headerHeight()}`, invalidateOnRefresh: true,
        });
        const heroImage = hero.querySelector('.archive-hero-image');
        if (heroImage) gsap.to(heroImage, {
          scale: 1.035, ease: 'none',
          scrollTrigger: {trigger: hero, start: () => `top top+=${headerHeight()}`,
            endTrigger: section, end: () => `top top+=${headerHeight()}`, scrub: .6},
        });
      }

      function reveal(targets, trigger, {stagger = .09, y = 26} = {}) {
        const elements = targets.filter(Boolean);
        if (!elements.length || !trigger) return null;
        // A restored scroll position must not leave content above the viewport hidden.
        if (trigger.getBoundingClientRect().bottom < headerHeight()) return null;
        return gsap.fromTo(elements, {opacity: 0, y}, {
          opacity: 1, y: 0, duration: .85, stagger,
          ease: 'power2.out', clearProps: 'opacity,visibility,transform',
          scrollTrigger: {trigger, start: 'top 91%', once: true},
        });
      }

      const heroCopy = root.querySelector('.archive-hero-copy');
      if (heroCopy) reveal([...heroCopy.children], hero, {stagger: .13});
      const sidebar = root.querySelector('.archive-sidebar');
      if (sidebar) reveal([...sidebar.children].filter(child => !child.matches('dialog, [hidden]')), sidebar);
      const toolbar = root.querySelector('.archive-results-toolbar');
      if (toolbar) reveal([toolbar], toolbar);

      rebuildCards = () => {
        clearCardTweens();
        const visible = cards.filter(card => !card.hidden);
        const rows = [];
        visible.forEach(card => {
          const top = card.getBoundingClientRect().top;
          const row = rows.find(item => Math.abs(item.top - top) < 8);
          if (row) row.cards.push(card);
          else rows.push({top, cards: [card]});
        });
        rows.forEach(row => {
          const tween = reveal(row.cards, row.cards[0]);
          if (tween) cardTweens.push(tween);
        });
      };
      rebuildCards();
      return () => {
        rebuildCards = () => {};
        clearCardTweens();
      };
    }, root);
    observer = new MutationObserver(mutations => {
      if (mutations.some(mutation => mutation.attributeName === 'hidden')) scheduleRefresh();
    });
    observer.observe(grid, {subtree: true, attributes: true, attributeFilter: ['hidden']});
    root.addEventListener('archive:filterchange', scheduleRefresh);
    ScrollTrigger.refresh();
  }

  function setEnabled(value) {
    if (value === enabled) return;
    enabled = value;
    if (enabled) {
      mount();
      return;
    }
    cancelAnimationFrame(frame);
    frame = 0;
    observer?.disconnect();
    observer = undefined;
    root.removeEventListener('archive:filterchange', scheduleRefresh);
    media?.revert();
    media = undefined;
    clearCardTweens();
    root.classList.remove('archive-scroll-enabled');
  }

  document.fonts.ready.then(scheduleRefresh);
  addEventListener('load', scheduleRefresh, {once: true});
  return {setEnabled, refresh: scheduleRefresh};
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('.projects-page');
  if (root) {
    const motion = createArchiveMotion(root);
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => motion.setEnabled(!preference.matches && !document.body.classList.contains('reduced-motion'));
    preference.addEventListener('change', sync);
    const bodyObserver = new MutationObserver(sync);
    bodyObserver.observe(document.body, {attributes: true, attributeFilter: ['class']});
    sync();
  }
}
