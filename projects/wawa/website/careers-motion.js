/** Careers-page enhancement; all content remains visible without GSAP. */
export function createCareersMotion(root) {
  const {gsap, ScrollTrigger} = window;
  if (!root || !gsap || !ScrollTrigger) return {setEnabled() {}};
  gsap.registerPlugin(ScrollTrigger);
  let media;
  let enabled = false;
  const headerHeight = () => document.querySelector('.site-header')?.offsetHeight ||
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header')) || 96;

  function mount() {
    media = gsap.matchMedia();
    media.add({desktop: '(min-width: 1000px) and (min-height: 700px)', mobile: '(max-width: 999px)', short: '(max-height: 699px)'}, context => {
      const hero = root.querySelector('.careers-hero');
      const content = root.querySelector('.careers-content');
      const heroCopy = root.querySelector('.careers-hero-copy');
      const heroImage = root.querySelector('.careers-hero-image');

      // The opaque second section covers the held hero exactly as on Our Story.
      if (context.conditions.desktop && hero && content) {
        ScrollTrigger.create({
          id: 'careers-hero-overlap', trigger: hero, pin: true, pinSpacing: false,
          start: () => `top top+=${headerHeight()}`, endTrigger: content,
          end: () => `top top+=${headerHeight()}`, invalidateOnRefresh: true,
        });
        if (heroImage) gsap.to(heroImage, {
          scale: 1.035, ease: 'none',
          scrollTrigger: {trigger: hero, start: () => `top top+=${headerHeight()}`,
            endTrigger: content, end: () => `top top+=${headerHeight()}`, scrub: .6},
        });
      }

      const reveal = (targets, trigger, {stagger = .09} = {}) => {
        const elements = targets.filter(Boolean);
        if (!elements.length || !trigger) return;
        // Restored scroll and anchor loads must not hide content already passed.
        if (trigger.getBoundingClientRect().bottom < headerHeight()) return;
        // Opacity preserves offscreen links in keyboard and screen-reader navigation.
        gsap.fromTo(elements, {opacity: 0, y: 26}, {
          opacity: 1, y: 0, duration: .85, stagger,
          ease: 'power2.out', clearProps: 'opacity,visibility,transform',
          scrollTrigger: {trigger, start: 'top 91%', once: true},
        });
      };

      if (heroCopy) reveal([...heroCopy.children], hero, {stagger: .13});
      // Keep the covering surface itself opaque and transform-free.
      root.querySelectorAll('.careers-role').forEach(role => {
        // The wrapper entrance stays independent from the link's hover motion.
        reveal([role], role);
      });
      const apply = root.querySelector('.careers-apply');
      if (apply) reveal([...apply.children], apply);
      const visual = root.querySelector('.careers-visual');
      reveal([root.querySelector('.careers-visual-reveal')], visual);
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

  const refresh = () => { if (enabled) ScrollTrigger.refresh(); };
  document.fonts.ready.then(refresh);
  addEventListener('load', refresh, {once: true});
  return {setEnabled};
}
