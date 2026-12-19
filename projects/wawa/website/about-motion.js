/** Progressive enhancement: all content is visible and flows normally without GSAP. */
export function createAboutMotion(root) {
  const {gsap, ScrollTrigger} = window;
  if (!root || !gsap || !ScrollTrigger) return {setEnabled() {}};
  gsap.registerPlugin(ScrollTrigger);
  let media;
  let enabled = false;
  const headerHeight = () => document.querySelector('.site-header')?.offsetHeight ||
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header')) || 96;

  function mount() {
    root.classList.add('story-scroll-enabled');
    media = gsap.matchMedia();
    media.add({desktop: '(min-width: 1000px) and (min-height: 700px)', mobile: '(max-width: 999px)', short: '(max-height: 699px)'}, context => {
      const {desktop} = context.conditions;
      const hero = root.querySelector('.story-hero');
      const origin = root.querySelector('.story-origin');
      // The next section moves over the held hero. No extra scroll space is added.
      if (desktop) {
        ScrollTrigger.create({
          id: 'about-hero-overlap', trigger: hero, pin: true, pinSpacing: false,
          start: () => `top top+=${headerHeight()}`, endTrigger: origin,
          end: () => `top top+=${headerHeight()}`, invalidateOnRefresh: true,
        });
        gsap.to(hero.querySelector('.story-hero-image'), {
          scale: 1.035, ease: 'none',
          scrollTrigger: {trigger: hero, start: () => `top top+=${headerHeight()}`,
            endTrigger: origin, end: () => `top top+=${headerHeight()}`, scrub: .6},
        });
      }

      const reveal = (targets, trigger, {stagger = .09, y = 26, opacityOnly = false} = {}) => {
        if (!targets.length) return;
        // Don't hide content already passed when loading an anchor or restoring scroll.
        if (trigger.getBoundingClientRect().bottom < headerHeight()) return;
        gsap.fromTo(targets, {autoAlpha: 0, ...(opacityOnly ? {} : {y})}, {
          autoAlpha: 1, ...(opacityOnly ? {} : {y: 0}), duration: .85, stagger,
          ease: 'power2.out', clearProps: 'opacity,visibility,transform',
          scrollTrigger: {trigger, start: 'top 91%', once: true},
        });
      };

      reveal([...hero.querySelector('.story-hero-copy').children], hero, {stagger: .13});
      reveal([origin.querySelector('.section-label')], origin);
      // Keep the sticky text's layout element transform-free: animate its children.
      const originCopy = origin.querySelector('.story-copy');
      reveal([...originCopy.children], originCopy);
      origin.querySelectorAll('.story-milestones li').forEach(item => reveal([...item.children], item, {stagger: .08, y: 22}));

      const approach = root.querySelector('.story-approach');
      reveal([approach.querySelector('.section-label')], approach);
      reveal([approach.querySelector('#approach-title')], approach.querySelector('.story-approach-intro'));
      reveal([...approach.querySelector('.story-copy').children], approach.querySelector('.story-copy'));
      reveal([approach.querySelector('.story-motion')], approach.querySelector('.story-motion'), {y: 30});
      reveal([approach.querySelector('#disciplines-title')], approach.querySelector('.story-disciplines'));
      approach.querySelectorAll('.story-disciplines dl > div').forEach(term => reveal([term], term, {y: 20}));

      const parallax = (section, image, distance) => gsap.fromTo(image, {y: -distance}, {
        y: distance, ease: 'none',
        scrollTrigger: {trigger: section, start: 'clamp(top bottom)', end: 'clamp(bottom top)',
          scrub: .8, invalidateOnRefresh: true},
      });
      const service = root.querySelector('.story-service-image');
      parallax(service, service.querySelector('img'), desktop ? 36 : 16);

      ['.story-agenda', '.story-value', '.story-future', '.story-change'].forEach(selector => {
        const section = root.querySelector(selector);
        const container = section.querySelector('.story-container');
        [...container.children].forEach(child => {
          if (child.matches('.story-outcomes')) {
            reveal([...child.children], child, {stagger: .12, opacityOnly: true});
          } else if (child.matches('.story-directions, .story-advantage, .story-change-copy')) {
            [...child.children].forEach(item => reveal([item], item, {y: 22}));
          } else reveal([child], child);
        });
        if (selector === '.story-change') parallax(section, section.querySelector('.story-change-image'), desktop ? 40 : 16);
      });
    }, root);
    ScrollTrigger.refresh();
  }

  function setEnabled(value) {
    if (value === enabled) return;
    enabled = value;
    media?.revert();
    media = undefined;
    root.classList.remove('story-scroll-enabled');
    if (enabled) mount();
  }
  // Font metrics affect sticky release and scroll start positions.
  document.fonts.ready.then(() => { if (enabled) ScrollTrigger.refresh(); });
  addEventListener('load', () => { if (enabled) ScrollTrigger.refresh(); }, {once: true});
  return {setEnabled};
}
