/** Entrance rhythm mirrors Our Story; content remains visible if GSAP is unavailable. */
export function createProjectSingleMotion(root) {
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
      const hero = root.querySelector('.project-case-hero');
      const body = root.querySelector('.project-case-body');
      if (context.conditions.desktop) {
        ScrollTrigger.create({
          id: 'project-case-hero-overlap', trigger: hero, pin: true, pinSpacing: false,
          start: () => `top top+=${headerHeight()}`, endTrigger: body,
          end: () => `top top+=${headerHeight()}`, invalidateOnRefresh: true,
        });
        gsap.to(hero.querySelector('.project-case-hero-image'), {
          scale: 1.035, ease: 'none',
          scrollTrigger: {trigger: hero, start: () => `top top+=${headerHeight()}`,
            endTrigger: body, end: () => `top top+=${headerHeight()}`, scrub: .6},
        });
      }

      function reveal(targets, trigger, {stagger = .09, y = 26} = {}) {
        const elements = targets.filter(Boolean);
        if (!elements.length || !trigger || trigger.getBoundingClientRect().bottom < headerHeight()) return;
        gsap.fromTo(elements, {autoAlpha: 0, y}, {
          autoAlpha: 1, y: 0, duration: .85, stagger,
          ease: 'power2.out', clearProps: 'opacity,visibility,transform',
          scrollTrigger: {trigger, start: 'top 91%', once: true},
        });
      }

      const panel = hero.querySelector('.project-case-hero-panel');
      reveal([...panel.children], hero, {stagger: .13});
      const summary = body.querySelector('.project-case-summary');
      reveal([...summary.children], summary);
      const intro = body.querySelector('.project-case-introduction');
      reveal([...intro.children], intro);
      body.querySelectorAll('.project-case-article-section').forEach(section => {
        reveal([...section.children], section, {stagger: .08, y: 22});
      });
      const actions = body.querySelector('.project-case-actions');
      reveal([...actions.children], actions);
      const gallery = root.querySelector('.project-case-gallery');
      if (gallery) {
        const heading = gallery.querySelector('.project-case-gallery-heading');
        reveal([...heading.children], heading);
        gallery.querySelectorAll('.project-case-gallery-row').forEach(row =>
          reveal([...row.children], row, {stagger: .12}));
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

  document.fonts.ready.then(() => { if (enabled) ScrollTrigger.refresh(); });
  addEventListener('load', () => { if (enabled) ScrollTrigger.refresh(); }, {once: true});
  return {setEnabled};
}
