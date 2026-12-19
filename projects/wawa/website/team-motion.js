/** Team-page enhancement; content remains visible in normal flow without GSAP. */
export function createTeamMotion(root) {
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
      const hero = root.querySelector('.team-hero');
      const cover = root.querySelector('.team-cover');
      const heroCopy = root.querySelector('.team-hero-copy');
      const heroImage = root.querySelector('.team-hero-image');

      // The photograph covers the held hero with the same timing as Our Story.
      if (context.conditions.desktop && hero && cover) {
        ScrollTrigger.create({
          id: 'team-hero-overlap', trigger: hero, pin: true, pinSpacing: false,
          start: () => `top top+=${headerHeight()}`, endTrigger: cover,
          end: () => `top top+=${headerHeight()}`, invalidateOnRefresh: true,
        });
        if (heroImage) gsap.to(heroImage, {
          scale: 1.035, ease: 'none',
          scrollTrigger: {trigger: hero, start: () => `top top+=${headerHeight()}`,
            endTrigger: cover, end: () => `top top+=${headerHeight()}`, scrub: .6},
        });
      }

      const reveal = (targets, trigger, {stagger = .09, delay = 0} = {}) => {
        const elements = targets.filter(Boolean);
        if (!elements.length || !trigger) return;
        // Restored scroll and anchor loads must not hide content already passed.
        if (trigger.getBoundingClientRect().bottom < headerHeight()) return;
        gsap.fromTo(elements, {autoAlpha: 0, y: 26}, {
          autoAlpha: 1, y: 0, duration: .85, stagger, delay,
          ease: 'power2.out', clearProps: 'opacity,visibility,transform',
          scrollTrigger: {trigger, start: 'top 91%', once: true},
        });
      };

      if (heroCopy) reveal([...heroCopy.children], hero, {stagger: .13});
      // Keep the opaque cover section itself transform-free above the pinned hero.
      reveal([root.querySelector('.team-cover-reveal')], cover);
      const heading = root.querySelector('.team-heading');
      if (heading) reveal([...heading.children], heading);

      const grid = root.querySelector('.team-grid');
      if (grid) {
        const columns = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length);
        grid.querySelectorAll('.team-member').forEach((member, index) => {
          // Animate the wrapper so portrait hover transforms remain independent.
          reveal([member.querySelector('.team-member-content')], member, {delay: (index % columns) * .09});
        });
      }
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
